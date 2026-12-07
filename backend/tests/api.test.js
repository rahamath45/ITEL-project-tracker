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
  'PostgreSQL end-to-end API flow, auth protection, automations, and permanent activity_logs',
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
      const unauthAct = await requestJson(baseUrl, '/api/activity');
      assert.equal(unauthAct.status, 401);
      const unauthAuto = await requestJson(baseUrl, '/api/automations');
      assert.equal(unauthAuto.status, 401);

      // Auth: Weak password rejected -> Strong Register -> Login -> Me
      const testEmail = `ci_user_${Date.now()}@hashtic.test`;
      const weakReg = await requestJson(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'CI Test User',
          email: testEmail,
          role: 'Battery Lead',
          password: '123456',
        }),
      });
      assert.equal(weakReg.status, 400);

      const registered = await requestJson(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'CI Test User',
          email: testEmail,
          role: 'Battery Lead',
          password: 'StrongPass@2026',
        }),
      });
      assert.equal(registered.status, 201);
      assert.ok(registered.body.token);
      assert.equal(registered.body.user.password_hash, undefined);

      const loggedIn = await requestJson(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: testEmail, password: 'StrongPass@2026' }),
      });
      assert.equal(loggedIn.status, 200);
      const authHeaders = { Authorization: `Bearer ${loggedIn.body.token}` };

      const me = await requestJson(baseUrl, '/api/auth/me', { headers: authHeaders });
      assert.equal(me.status, 200);
      assert.equal(me.body.user.email, testEmail);

      const peopleRes = await requestJson(baseUrl, '/api/people', { headers: authHeaders });
      assert.equal(peopleRes.status, 200);
      const foundInPeople = peopleRes.body.find((p) => p.email === testEmail);
      assert.ok(foundInPeople, 'Registered user must appear in /api/people');
      assert.equal(foundInPeople.password_hash, undefined);

      const workspaces = await requestJson(baseUrl, '/api/workspaces', { headers: authHeaders });
      assert.equal(workspaces.status, 200);
      const hashtic = workspaces.body[0].projects.find((p) => p.name === 'HASHTIC');
      assert.ok(hashtic, 'HASHTIC seed project should exist');

      const board = await requestJson(baseUrl, `/api/projects/${hashtic.id}/board`, {
        headers: authHeaders,
      });
      assert.equal(board.status, 200);

      // Automation rule saved in PostgreSQL
      const createdAuto = await requestJson(baseUrl, '/api/automations', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          project_id: hashtic.id,
          trigger_text: 'When Status changes to Stuck',
          action_text: 'Alert team lead',
        }),
      });
      assert.equal(createdAuto.status, 201);

      const firstGroup = board.body.groups[0];
      const createdItem = await requestJson(baseUrl, `/api/groups/${firstGroup.id}/items`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ title: 'CI Permanent Item' }),
      });
      assert.equal(createdItem.status, 201);

      const statusChanged = await requestJson(baseUrl, `/api/items/${createdItem.body.id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ status: 'Working on it' }),
      });
      assert.equal(statusChanged.status, 200);

      const assigned = await requestJson(
        baseUrl,
        `/api/items/${createdItem.body.id}/assignees`,
        {
          method: 'PUT',
          headers: authHeaders,
          body: JSON.stringify({ personIds: [foundInPeople.id] }),
        }
      );
      assert.equal(assigned.status, 200);
      assert.equal(assigned.body[0].id, foundInPeople.id);

      const createdSub = await requestJson(
        baseUrl,
        `/api/items/${createdItem.body.id}/subitems`,
        {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ title: 'CI Permanent Subitem' }),
        }
      );
      assert.equal(createdSub.status, 201);

      const createdUpdate = await requestJson(
        baseUrl,
        `/api/items/${createdItem.body.id}/updates`,
        {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ body: 'CI update check' }),
        }
      );
      assert.equal(createdUpdate.status, 201);

      // Verify all activity logs were permanently recorded
      const itemActivity = await requestJson(
        baseUrl,
        `/api/items/${createdItem.body.id}/activity`,
        { headers: authHeaders }
      );
      assert.equal(itemActivity.status, 200);
      const actions = itemActivity.body.map((a) => a.action);
      assert.ok(actions.includes('Created'));
      assert.ok(actions.includes('Status changed'));
      assert.ok(actions.includes('Person assigned'));
      assert.ok(actions.includes('Added subitem'));
      assert.ok(actions.includes('Posted update'));

      // Verify dashboard DELETE works and records a permanent "Deleted" activity log
      const delItem = await requestJson(baseUrl, `/api/items/${createdItem.body.id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      assert.equal(delItem.status, 200);
      assert.equal(delItem.body.deleted, true);

      const afterDeleteLogs = await requestJson(
        baseUrl,
        `/api/activity?itemId=${createdItem.body.id}`,
        { headers: authHeaders }
      );
      assert.equal(afterDeleteLogs.status, 200);
      const afterActions = afterDeleteLogs.body.map((a) => a.action);
      assert.ok(afterActions.includes('Created'));
      assert.ok(afterActions.includes('Deleted'));

      const delPerson = await requestJson(baseUrl, `/api/people/${foundInPeople.id}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      assert.equal(delPerson.status, 200);

      // Verify activity_logs cannot be deleted via API or SQL
      const delActivity = await requestJson(baseUrl, '/api/activity', {
        method: 'DELETE',
        headers: authHeaders,
      });
      assert.equal(delActivity.status, 403);

      await assert.rejects(
        () => pool.query('DELETE FROM activity_logs WHERE item_id = $1', [createdItem.body.id]),
        /Permanent retention policy/
      );
    } finally {
      server.close();
      await pool.end();
    }
  }
);
