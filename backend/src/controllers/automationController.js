const db = require('../config/db');
const { recordActivity } = require('../utils/activityLogger');

async function getAutomations(req, res, next) {
  try {
    const { projectId } = req.query;
    const { rows } = projectId
      ? await db.query(
          'SELECT * FROM automation_rules WHERE project_id = $1 OR project_id IS NULL ORDER BY id ASC',
          [Number(projectId)]
        )
      : await db.query('SELECT * FROM automation_rules ORDER BY id ASC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function createAutomation(req, res, next) {
  try {
    const { project_id, trigger_text, action_text } = req.body;
    if (!trigger_text || !trigger_text.trim() || !action_text || !action_text.trim()) {
      return res.status(400).json({ error: 'Trigger and action text are required' });
    }

    const { rows } = await db.query(
      `INSERT INTO automation_rules (project_id, trigger_text, action_text, enabled, created_by)
       VALUES ($1, $2, $3, TRUE, $4) RETURNING *`,
      [project_id || null, trigger_text.trim(), action_text.trim(), req.user?.id || null]
    );

    let projectName = '';
    if (project_id) {
      const pRes = await db.query('SELECT name FROM projects WHERE id = $1', [project_id]);
      projectName = pRes.rows[0]?.name || '';
    }

    await recordActivity(db, {
      project_id: project_id ? Number(project_id) : null,
      project_name: projectName,
      actor_id: req.user?.id,
      entity_type: 'automation',
      action: 'Created automation',
      field_name: 'Automation',
      new_value: `${trigger_text.trim()} -> ${action_text.trim()}`,
      details: `Added automation rule: ${trigger_text.trim()} -> ${action_text.trim()}`,
    });

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function updateAutomation(req, res, next) {
  try {
    const { id } = req.params;
    const { enabled, trigger_text, action_text } = req.body;
    const fields = [];
    const values = [];
    let idx = 1;

    if (enabled !== undefined) {
      fields.push(`enabled = $${idx++}`);
      values.push(Boolean(enabled));
    }
    if (trigger_text !== undefined) {
      fields.push(`trigger_text = $${idx++}`);
      values.push(trigger_text.trim());
    }
    if (action_text !== undefined) {
      fields.push(`action_text = $${idx++}`);
      values.push(action_text.trim());
    }

    if (!fields.length) {
      return res.status(400).json({ error: 'No fields provided to update' });
    }

    values.push(id);
    const { rows } = await db.query(
      `UPDATE automation_rules SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Automation rule not found' });
    }

    if (enabled !== undefined) {
      await recordActivity(db, {
        project_id: rows[0].project_id,
        actor_id: req.user?.id,
        entity_type: 'automation',
        action: enabled ? 'Enabled automation' : 'Paused automation',
        field_name: 'Automation',
        new_value: rows[0].trigger_text,
        details: `${enabled ? 'Activated' : 'Paused'} rule: ${rows[0].trigger_text}`,
      });
    }

    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function deleteAutomation(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await db.query(
      'DELETE FROM automation_rules WHERE id = $1 RETURNING *',
      [id]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Automation rule not found' });
    }

    await recordActivity(db, {
      project_id: rows[0].project_id,
      actor_id: req.user?.id,
      entity_type: 'automation',
      action: 'Deleted automation',
      field_name: 'Automation',
      old_value: `${rows[0].trigger_text} -> ${rows[0].action_text}`,
      details: `Deleted automation rule: ${rows[0].trigger_text}`,
    });

    res.json({ deleted: true, id: Number(id) });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAutomations,
  createAutomation,
  updateAutomation,
  deleteAutomation,
};
