const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
require('dotenv').config();

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'ci_ephemeral_test_secret_only';
}

const app = require('../src/app');
const { initDatabase, pool } = require('../src/config/db');

function requestJson(baseUrl, path, options = {}) {
  const { headers = {}, ...rest } = options;
  return fetch(`${baseUrl}${path}`, {
    ...rest,
    headers: { 'Content-Type': 'application/json', ...headers },
  }).then(async (res) => ({
    status: res.status,
    body: await res.json().catch(() => null),
  }));
}

test('Express app mounts health & API routes cleanly', () => {
  assert.ok(app);
  assert.equal(typeof app.listen, 'function');
});

const runIntegration = Boolean(process.env.DATABASE_URL || process.env.RUN_DB_TESTS === 'true');

test(
  'PostgreSQL RBAC (Admin/User), Admin user creation, boards, and permanent activity_logs',
  { skip: !runIntegration },
  async () => {
    await initDatabase();

    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, resolve));
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      const health = await requestJson(baseUrl, '/api/health');
      assert.equal(health.status, 200);
      assert.equal(health.body.database, 'connected');

      // Verify protected endpoints reject unauthenticated requests (401)
      const unauthWs = await requestJson(baseUrl, '/api/workspaces');
      assert.equal(unauthWs.status, 401);

      // Fresh DB needs first admin setup
      const setupStatus = await requestJson(baseUrl, '/api/auth/setup-status');
      assert.equal(setupStatus.status, 200);
      assert.equal(setupStatus.body.needsAdminSetup, true);

      // Weak password rejected
      const adminEmail = `admin_${Date.now()}@hashtic.test`;
      const weakReg = await requestJson(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Admin One',
          email: adminEmail,
          password: '123456',
        }),
      });
      assert.equal(weakReg.status, 400);

      // First Admin registration succeeds
      const adminReg = await requestJson(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Admin One',
          email: adminEmail,
          role: 'Lead',
          password: 'StrongPass@2026',
        }),
      });
      assert.equal(adminReg.status, 201);
      assert.equal(adminReg.body.user.account_role, 'admin');
      const adminHeaders = { Authorization: `Bearer ${adminReg.body.token}` };

      // Public registration is now closed (403)
      const secondSetup = await requestJson(baseUrl, '/api/auth/setup-status');
      assert.equal(secondSetup.body.needsAdminSetup, false);
      const blockedReg = await requestJson(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Random User',
          email: `random_${Date.now()}@hashtic.test`,
          password: 'StrongPass@2026',
        }),
      });
      assert.equal(blockedReg.status, 403);

      // Admin creates a User account in PostgreSQL
      const userEmail = `user_${Date.now()}@hashtic.test`;
      const createdUser = await requestJson(baseUrl, '/api/admin/users', {
        method: 'POST',
        headers: adminHeaders,
        body: JSON.stringify({
          name: 'Team User',
          email: userEmail,
          role: 'Battery Engineer',
          account_role: 'user',
          can_sign_in: true,
          password: 'UserPass@2026',
        }),
      });
      assert.equal(createdUser.status, 201);
      assert.equal(createdUser.body.account_role, 'user');
      assert.equal(createdUser.body.password_hash, undefined);

      // User logs in with Admin-provided credentials
      const userLogin = await requestJson(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: userEmail, password: 'UserPass@2026' }),
      });
      assert.equal(userLogin.status, 200);
      assert.equal(userLogin.body.user.account_role, 'user');
      const userHeaders = { Authorization: `Bearer ${userLogin.body.token}` };

      // User CANNOT access /api/admin/users (403)
      const userAdminAttempt = await requestJson(baseUrl, '/api/admin/users', {
        headers: userHeaders,
      });
      assert.equal(userAdminAttempt.status, 403);

      // User CAN create projects and groups, CANNOT rename or delete projects (403)
      const userProject = await requestJson(baseUrl, '/api/projects', {
        method: 'POST',
        headers: userHeaders,
        body: JSON.stringify({ name: 'User Created Project' }),
      });
      assert.equal(userProject.status, 201);

      const userGroup = await requestJson(
        baseUrl,
        `/api/projects/${userProject.body.id}/groups`,
        {
          method: 'POST',
          headers: userHeaders,
          body: JSON.stringify({ title: 'User Group' }),
        }
      );
      assert.equal(userGroup.status, 201);

      const userRenameAttempt = await requestJson(
        baseUrl,
        `/api/projects/${userProject.body.id}`,
        {
          method: 'PATCH',
          headers: userHeaders,
          body: JSON.stringify({ name: 'Hijacked Name' }),
        }
      );
      assert.equal(userRenameAttempt.status, 403);

      const userDeleteProjAttempt = await requestJson(
        baseUrl,
        `/api/projects/${userProject.body.id}`,
        {
          method: 'DELETE',
          headers: userHeaders,
        }
      );
      assert.equal(userDeleteProjAttempt.status, 403);

      // User CAN access boards, create items, subitems, and updates
      const workspaces = await requestJson(baseUrl, '/api/workspaces', { headers: userHeaders });
      assert.equal(workspaces.status, 200);
      const hashtic = workspaces.body[0].projects.find((p) => p.name === 'HASHTIC');
      assert.ok(hashtic);

      const board = await requestJson(baseUrl, `/api/projects/${hashtic.id}/board`, {
        headers: userHeaders,
      });
      assert.equal(board.status, 200);

      const firstGroup = board.body.groups[0];
      const createdItem = await requestJson(baseUrl, `/api/groups/${firstGroup.id}/items`, {
        method: 'POST',
        headers: userHeaders,
        body: JSON.stringify({ title: 'User Task Item' }),
      });
      assert.equal(createdItem.status, 201);

      const assigned = await requestJson(
        baseUrl,
        `/api/items/${createdItem.body.id}/assignees`,
        {
          method: 'PUT',
          headers: userHeaders,
          body: JSON.stringify({ personIds: [createdUser.body.id] }),
        }
      );
      assert.equal(assigned.status, 200);

      // Admin pauses User's sign-in access -> User immediately blocked (403)
      const paused = await requestJson(baseUrl, `/api/admin/users/${createdUser.body.id}`, {
        method: 'PATCH',
        headers: adminHeaders,
        body: JSON.stringify({ can_sign_in: false }),
      });
      assert.equal(paused.status, 200);
      assert.equal(paused.body.can_sign_in, false);

      const blockedLogin = await requestJson(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: userEmail, password: 'UserPass@2026' }),
      });
      assert.equal(blockedLogin.status, 403);

      const blockedTokenCall = await requestJson(baseUrl, '/api/workspaces', {
        headers: userHeaders,
      });
      assert.equal(blockedTokenCall.status, 403);

      // Admin deletes test item & test user; activity_logs preserves history & stays immutable
      const delItem = await requestJson(baseUrl, `/api/items/${createdItem.body.id}`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      assert.equal(delItem.status, 200);

      const delUser = await requestJson(baseUrl, `/api/admin/users/${createdUser.body.id}`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      assert.equal(delUser.status, 200);

      const logs = await requestJson(baseUrl, '/api/activity', { headers: adminHeaders });
      assert.equal(logs.status, 200);
      const actions = logs.body.map((l) => l.action);
      assert.ok(actions.includes('Created user'));
      assert.ok(actions.includes('Paused sign-in'));
      assert.ok(actions.includes('Deleted user'));

      await assert.rejects(
        () => pool.query('DELETE FROM activity_logs'),
        /Permanent retention policy/
      );
    } finally {
      server.close();
      await pool.end();
    }
  }
);
