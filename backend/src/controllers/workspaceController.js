const db = require('../config/db');

async function getWorkspaces(req, res, next) {
  try {
    const wsRes = await db.query('SELECT * FROM workspaces ORDER BY id ASC');
    const projRes = await db.query(
      'SELECT * FROM projects ORDER BY position ASC, id ASC'
    );

    const workspaces = wsRes.rows.map((ws) => ({
      ...ws,
      projects: projRes.rows.filter((p) => p.workspace_id === ws.id),
    }));

    res.json(workspaces);
  } catch (err) {
    next(err);
  }
}

async function updateWorkspace(req, res, next) {
  try {
    const { id } = req.params;
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Workspace name is required' });
    }
    const iconLetter = name.trim().charAt(0).toUpperCase();
    const { rows } = await db.query(
      'UPDATE workspaces SET name = $1, icon_letter = $2 WHERE id = $3 RETURNING *',
      [name.trim(), iconLetter, id]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Workspace not found' });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = { getWorkspaces, updateWorkspace };
