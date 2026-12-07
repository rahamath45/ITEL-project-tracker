const db = require('../config/db');

async function getActivityLogs(req, res, next) {
  try {
    const { projectId, itemId, actorId, action, entityType, q, limit = 300 } = req.query;
    const conditions = [];
    const params = [];
    let idx = 1;

    if (projectId) {
      conditions.push(`project_id = $${idx++}`);
      params.push(Number(projectId));
    }
    if (itemId) {
      conditions.push(`item_id = $${idx++}`);
      params.push(Number(itemId));
    }
    if (actorId) {
      conditions.push(`actor_id = $${idx++}`);
      params.push(Number(actorId));
    }
    if (action) {
      conditions.push(`LOWER(action) = LOWER($${idx++})`);
      params.push(action.trim());
    }
    if (entityType) {
      conditions.push(`entity_type = $${idx++}`);
      params.push(entityType.trim());
    }
    if (q && q.trim()) {
      const pattern = `%${q.trim().toLowerCase()}%`;
      conditions.push(
        `(LOWER(item_title) LIKE $${idx} OR LOWER(subitem_title) LIKE $${idx} OR LOWER(group_name) LIKE $${idx} OR LOWER(project_name) LIKE $${idx} OR LOWER(actor_name) LIKE $${idx} OR LOWER(details) LIKE $${idx} OR LOWER(action) LIKE $${idx})`
      );
      params.push(pattern);
      idx += 1;
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const safeLimit = Math.min(Math.max(Number(limit) || 300, 1), 1000);
    params.push(safeLimit);

    const { rows } = await db.query(
      `SELECT * FROM activity_logs
       ${whereClause}
       ORDER BY created_at DESC, id DESC
       LIMIT $${idx}`,
      params
    );

    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function getInboxUpdates(req, res, next) {
  try {
    const { rows } = await db.query(
      `SELECT u.id, u.item_id, u.body, u.created_at,
              i.title AS item_title,
              p.id AS project_id, p.name AS project_name,
              g.title AS group_name,
              pe.name AS author_name, pe.initials AS author_initials, pe.avatar_color AS author_color
       FROM item_updates u
       JOIN items i ON i.id = u.item_id
       JOIN projects p ON p.id = i.project_id
       JOIN groups g ON g.id = i.group_id
       LEFT JOIN people pe ON pe.id = u.author_id
       ORDER BY u.created_at DESC
       LIMIT 30`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

module.exports = { getActivityLogs, getInboxUpdates };
