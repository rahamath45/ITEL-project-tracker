const db = require('../config/db');
const { recordActivity } = require('../utils/activityLogger');

async function createColumn(req, res, next) {
  try {
    const { projectId } = req.params;
    const { title, type = 'text', width = 140 } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Column title is required' });
    }

    const posRes = await db.query(
      'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM board_columns WHERE project_id = $1',
      [projectId]
    );

    const { rows } = await db.query(
      `INSERT INTO board_columns (project_id, title, type, width, position)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [projectId, title.trim(), type, Number(width), posRes.rows[0].next_pos]
    );

    const projRes = await db.query('SELECT workspace_id, name FROM projects WHERE id = $1', [projectId]);
    await recordActivity(db, {
      workspace_id: projRes.rows[0]?.workspace_id || null,
      project_id: Number(projectId),
      project_name: projRes.rows[0]?.name || '',
      actor_id: req.user?.id,
      entity_type: 'column',
      action: 'Added column',
      field_name: rows[0].type,
      new_value: rows[0].title,
      details: `Added ${rows[0].type} column "${rows[0].title}"`,
    });

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function updateColumn(req, res, next) {
  try {
    const { id } = req.params;
    const { title, is_hidden, width, position, settings } = req.body;
    const fields = [];
    const values = [];
    let idx = 1;

    if (title !== undefined) {
      fields.push(`title = $${idx++}`);
      values.push(title.trim() || 'Column');
    }
    if (is_hidden !== undefined) {
      fields.push(`is_hidden = $${idx++}`);
      values.push(Boolean(is_hidden));
    }
    if (width !== undefined) {
      fields.push(`width = $${idx++}`);
      values.push(Number(width));
    }
    if (position !== undefined) {
      fields.push(`position = $${idx++}`);
      values.push(Number(position));
    }
    if (settings !== undefined) {
      fields.push(`settings = $${idx++}`);
      values.push(JSON.stringify(settings));
    }

    if (!fields.length) {
      return res.status(400).json({ error: 'No fields provided to update' });
    }

    values.push(id);
    const { rows } = await db.query(
      `UPDATE board_columns SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );

    if (!rows.length) {
      return res.status(404).json({ error: 'Column not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function deleteColumn(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await db.query('DELETE FROM board_columns WHERE id = $1 RETURNING id', [id]);
    if (!rows.length) {
      return res.status(404).json({ error: 'Column not found' });
    }
    res.json({ deleted: true, id: Number(id) });
  } catch (err) {
    next(err);
  }
}

module.exports = { createColumn, updateColumn, deleteColumn };
