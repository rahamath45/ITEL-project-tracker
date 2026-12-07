const db = require('../config/db');
const { recordActivity } = require('../utils/activityLogger');

const GROUP_COLORS = ['#579bfc', '#a25ddc', '#e2445c', '#7f5347', '#00c875', '#fdab3d', '#0086c0', '#ff5ac4'];

async function createGroup(req, res, next) {
  try {
    const { projectId } = req.params;
    const { title = 'New Group', color } = req.body;

    const posRes = await db.query(
      'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos, COUNT(*)::int AS cnt FROM groups WHERE project_id = $1',
      [projectId]
    );
    const nextPos = posRes.rows[0].next_pos;
    const chosenColor = color || GROUP_COLORS[posRes.rows[0].cnt % GROUP_COLORS.length];

    const { rows } = await db.query(
      `INSERT INTO groups (project_id, title, color, position)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [projectId, title.trim() || 'New Group', chosenColor, nextPos]
    );

    const projRes = await db.query('SELECT workspace_id, name FROM projects WHERE id = $1', [projectId]);
    await recordActivity(db, {
      workspace_id: projRes.rows[0]?.workspace_id || null,
      project_id: Number(projectId),
      project_name: projRes.rows[0]?.name || '',
      group_id: rows[0].id,
      group_name: rows[0].title,
      actor_id: req.user?.id,
      entity_type: 'group',
      action: 'Created',
      field_name: 'Group',
      new_value: rows[0].title,
      details: `Created group "${rows[0].title}"`,
    });

    res.status(201).json({ ...rows[0], items: [] });
  } catch (err) {
    next(err);
  }
}

async function updateGroup(req, res, next) {
  try {
    const { id } = req.params;
    const { title, color, is_collapsed, position } = req.body;
    const fields = [];
    const values = [];
    let idx = 1;

    if (title !== undefined) {
      fields.push(`title = $${idx++}`);
      values.push(title.trim() || 'Untitled Group');
    }
    if (color !== undefined) {
      fields.push(`color = $${idx++}`);
      values.push(color);
    }
    if (is_collapsed !== undefined) {
      fields.push(`is_collapsed = $${idx++}`);
      values.push(Boolean(is_collapsed));
    }
    if (position !== undefined) {
      fields.push(`position = $${idx++}`);
      values.push(Number(position));
    }

    if (!fields.length) {
      return res.status(400).json({ error: 'No fields provided to update' });
    }

    values.push(id);
    const { rows } = await db.query(
      `UPDATE groups SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Group not found' });
    }
    if (title !== undefined || color !== undefined) {
      const projRes = await db.query('SELECT workspace_id, name FROM projects WHERE id = $1', [rows[0].project_id]);
      await recordActivity(db, {
        workspace_id: projRes.rows[0]?.workspace_id || null,
        project_id: rows[0].project_id,
        project_name: projRes.rows[0]?.name || '',
        group_id: rows[0].id,
        group_name: rows[0].title,
        actor_id: req.user?.id,
        entity_type: 'group',
        action: title !== undefined ? 'Renamed' : 'Updated color',
        field_name: title !== undefined ? 'Group' : 'Color',
        new_value: title !== undefined ? rows[0].title : rows[0].color,
        details: title !== undefined ? `Renamed group to "${rows[0].title}"` : `Changed group "${rows[0].title}" color`,
      });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function deleteGroup(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await db.query(
      'DELETE FROM groups WHERE id = $1 RETURNING id, project_id, title',
      [id]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Group not found' });
    }
    const projRes = await db.query('SELECT workspace_id, name FROM projects WHERE id = $1', [
      rows[0].project_id,
    ]);
    await recordActivity(db, {
      workspace_id: projRes.rows[0]?.workspace_id || null,
      project_id: rows[0].project_id,
      project_name: projRes.rows[0]?.name || '',
      group_id: rows[0].id,
      group_name: rows[0].title,
      actor_id: req.user?.id,
      entity_type: 'group',
      action: 'Deleted',
      field_name: 'Group',
      old_value: rows[0].title,
      details: `Deleted group "${rows[0].title}"`,
    });
    res.json({ deleted: true, id: Number(id) });
  } catch (err) {
    next(err);
  }
}

module.exports = { createGroup, updateGroup, deleteGroup };
