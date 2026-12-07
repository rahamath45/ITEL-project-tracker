const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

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
  'PostgreSQL end-to-end API flow, permanent activity_logs, and delete protection',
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

      // Auth: Weak password rejected -> Strong Register -> Login -> Me -> Verify in People list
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

      const me = await requestJson(baseUrl, '/api/auth/me', {
        headers: { Authorization: `Bearer ${loggedIn.body.token}` },
      });
      assert.equal(me.status, 200);
      assert.equal(me.body.user.email, testEmail);

      const peopleRes = await requestJson(baseUrl, '/api/people');
      const foundInPeople = peopleRes.body.find((p) => p.email === testEmail);
      assert.ok(foundInPeople, 'Registered user must appear in /api/people');
      assert.equal(foundInPeople.password_hash, undefined);

      const workspaces = await requestJson(baseUrl, '/api/workspaces');
      assert.equal(workspaces.status, 200);
      const hashtic = workspaces.body[0].projects.find((p) => p.name === 'HASHTIC');
      assert.ok(hashtic, 'HASHTIC seed project should exist');

      const board = await requestJson(baseUrl, `/api/projects/${hashtic.id}/board`);
      assert.equal(board.status, 200);

      const firstGroup = board.body.groups[0];
      const createdItem = await requestJson(baseUrl, `/api/groups/${firstGroup.id}/items`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${loggedIn.body.token}` },
        body: JSON.stringify({ title: 'CI Permanent Item' }),
      });
      assert.equal(createdItem.status, 201);

      const statusChanged = await requestJson(baseUrl, `/api/items/${createdItem.body.id}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${loggedIn.body.token}` },
        body: JSON.stringify({ status: 'Working on it' }),
      });
      assert.equal(statusChanged.status, 200);

      const assigned = await requestJson(
        baseUrl,
        `/api/items/${createdItem.body.id}/assignees`,
        {
          method: 'PUT',
          headers: { Authorization: `Bearer ${loggedIn.body.token}` },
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
          headers: { Authorization: `Bearer ${loggedIn.body.token}` },
          body: JSON.stringify({ title: 'CI Permanent Subitem' }),
        }
      );
      assert.equal(createdSub.status, 201);

      const createdUpdate = await requestJson(
        baseUrl,
        `/api/items/${createdItem.body.id}/updates`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${loggedIn.body.token}` },
          body: JSON.stringify({ body: 'CI update check' }),
        }
      );
      assert.equal(createdUpdate.status, 201);

      // Verify all activity logs were permanently recorded
      const itemActivity = await requestJson(
        baseUrl,
        `/api/items/${createdItem.body.id}/activity`
      );
      assert.equal(itemActivity.status, 200);
      const actions = itemActivity.body.map((a) => a.action);
      assert.ok(actions.includes('Created'));
      assert.ok(actions.includes('Status changed'));
      assert.ok(actions.includes('Person assigned'));
      assert.ok(actions.includes('Added subitem'));
      assert.ok(actions.includes('Posted update'));

      const globalActivity = await requestJson(
        baseUrl,
        `/api/activity?projectId=${hashtic.id}`
      );
      assert.equal(globalActivity.status, 200);
      assert.ok(globalActivity.body.length >= 5);

      // Verify dashboard DELETE works and records a permanent "Deleted" activity log
      const delItem = await requestJson(baseUrl, `/api/items/${createdItem.body.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${loggedIn.body.token}` },
      });
      assert.equal(delItem.status, 200);
      assert.equal(delItem.body.deleted, true);

      // Verify activity_logs STILL preserves all history + the new Deleted event!
      const afterDeleteLogs = await requestJson(
        baseUrl,
        `/api/activity?itemId=${createdItem.body.id}`
      );
      assert.equal(afterDeleteLogs.status, 200);
      const afterActions = afterDeleteLogs.body.map((a) => a.action);
      assert.ok(afterActions.includes('Created'));
      assert.ok(afterActions.includes('Deleted'));

      const delPerson = await requestJson(baseUrl, `/api/people/${foundInPeople.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${loggedIn.body.token}` },
      });
      assert.equal(delPerson.status, 200);

      // Verify activity_logs cannot be deleted via API or SQL
      const delActivity = await requestJson(baseUrl, '/api/activity', {
        method: 'DELETE',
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
