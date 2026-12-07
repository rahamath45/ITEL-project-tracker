const db = require('../config/db');

async function resolveActor(clientOrDb, actorId) {
  if (actorId) {
    const res = await clientOrDb.query(
      'SELECT id, name, initials, avatar_color FROM people WHERE id = $1',
      [actorId]
    );
    if (res.rows.length) return res.rows[0];
  }
  const fallback = await clientOrDb.query(
    'SELECT id, name, initials, avatar_color FROM people ORDER BY id ASC LIMIT 1'
  );
  return (
    fallback.rows[0] || {
      id: null,
      name: 'System',
      initials: 'S',
      avatar_color: '#40389c',
    }
  );
}

/**
 * Permanently appends an immutable audit/activity record to activity_logs.
 */
async function recordActivity(
  clientOrDb = db,
  {
    workspace_id = null,
    project_id = null,
    project_name = '',
    group_id = null,
    group_name = '',
    item_id = null,
    item_title = '',
    subitem_id = null,
    subitem_title = '',
    actor_id = null,
    entity_type = 'item',
    action,
    field_name = '',
    old_value = '',
    new_value = '',
    details = '',
  }
) {
  try {
    const actor = await resolveActor(clientOrDb, actor_id);
    await clientOrDb.query(
      `INSERT INTO activity_logs (
         workspace_id, project_id, project_name, group_id, group_name,
         item_id, item_title, subitem_id, subitem_title,
         actor_id, actor_name, actor_initials, actor_color,
         entity_type, action, field_name, old_value, new_value, details
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
      [
        workspace_id,
        project_id,
        project_name,
        group_id,
        group_name,
        item_id,
        item_title,
        subitem_id,
        subitem_title,
        actor.id,
        actor.name,
        actor.initials,
        actor.avatar_color,
        entity_type,
        action,
        field_name,
        String(old_value ?? ''),
        String(new_value ?? ''),
        details,
      ]
    );
  } catch (err) {
    console.error('Failed to record permanent activity log:', err.message);
  }
}

module.exports = { recordActivity };
