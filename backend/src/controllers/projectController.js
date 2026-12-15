const db = require('../config/db');
const { recordActivity } = require('../utils/activityLogger');

const DEFAULT_GROUP_COLORS = ['#579bfc', '#a25ddc', '#e2445c', '#7f5347', '#00c875', '#fdab3d'];

async function getProjects(req, res, next) {
  try {
    const { rows } = await db.query(
      'SELECT * FROM projects ORDER BY position ASC, id ASC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function getProjectBoard(req, res, next) {
  try {
    const { id } = req.params;
    const projRes = await db.query('SELECT * FROM projects WHERE id = $1', [id]);
    if (!projRes.rows.length) {
      return res.status(404).json({ error: 'Project not found' });
    }
    const project = projRes.rows[0];

    const [
      colRes,
      groupRes,
      itemRes,
      itemAssigneeRes,
      subitemRes,
      subitemOwnerRes,
      updateCountRes,
      latestCommentRes,
    ] =
      await Promise.all([
        db.query('SELECT * FROM board_columns WHERE project_id = $1 ORDER BY position ASC, id ASC', [id]),
        db.query('SELECT * FROM groups WHERE project_id = $1 ORDER BY position ASC, id ASC', [id]),
        db.query(
          `SELECT id, group_id, project_id, title, status,
                  TO_CHAR(due_date, 'YYYY-MM-DD') AS due_date,
                  position, is_expanded, custom_values, created_at, updated_at
           FROM items WHERE project_id = $1 ORDER BY position ASC, id ASC`,
          [id]
        ),
        db.query(
          `SELECT ia.item_id, p.id, p.name, p.email, p.role, p.account_role, p.avatar_color, p.initials, p.is_registered
           FROM item_assignees ia
           JOIN people p ON p.id = ia.person_id
           JOIN items i ON i.id = ia.item_id
           WHERE i.project_id = $1
           ORDER BY p.id ASC`,
          [id]
        ),
        db.query(
          `SELECT s.id, s.item_id, s.title, s.status,
                  TO_CHAR(s.due_date, 'YYYY-MM-DD') AS due_date,
                  s.position, s.custom_values, s.created_at, s.updated_at
           FROM subitems s
           JOIN items i ON i.id = s.item_id
           WHERE i.project_id = $1
           ORDER BY s.position ASC, s.id ASC`,
          [id]
        ),
        db.query(
          `SELECT so.subitem_id, p.id, p.name, p.email, p.role, p.account_role, p.avatar_color, p.initials, p.is_registered
           FROM subitem_owners so
           JOIN people p ON p.id = so.person_id
           JOIN subitems s ON s.id = so.subitem_id
           JOIN items i ON i.id = s.item_id
           WHERE i.project_id = $1
           ORDER BY p.id ASC`,
          [id]
        ),
        db.query(
          `SELECT u.item_id, COUNT(*)::int AS count
           FROM item_updates u
           JOIN items i ON i.id = u.item_id
           WHERE i.project_id = $1 AND u.parent_id IS NULL
           GROUP BY u.item_id`,
          [id]
        ),
        db.query(
          `SELECT DISTINCT ON (u.item_id)
                  u.item_id,
                  u.body AS latest_comment,
                  p.name AS latest_comment_author
           FROM item_updates u
           JOIN items i ON i.id = u.item_id
           LEFT JOIN people p ON p.id = u.author_id
           WHERE i.project_id = $1 AND u.parent_id IS NULL
           ORDER BY u.item_id, u.created_at DESC, u.id DESC`,
          [id]
        ),
      ]);

    const latestCommentByItem = new Map();
    for (const row of latestCommentRes.rows) {
      latestCommentByItem.set(row.item_id, {
        text: row.latest_comment,
        author: row.latest_comment_author || 'Member',
      });
    }

    const assigneesByItem = new Map();
    for (const row of itemAssigneeRes.rows) {
      const { item_id, ...person } = row;
      if (!assigneesByItem.has(item_id)) assigneesByItem.set(item_id, []);
      assigneesByItem.get(item_id).push(person);
    }

    const ownersBySubitem = new Map();
    for (const row of subitemOwnerRes.rows) {
      const { subitem_id, ...person } = row;
      if (!ownersBySubitem.has(subitem_id)) ownersBySubitem.set(subitem_id, []);
      ownersBySubitem.get(subitem_id).push(person);
    }

    const updatesCountByItem = new Map();
    for (const row of updateCountRes.rows) {
      updatesCountByItem.set(row.item_id, row.count);
    }

    const subitemsByItem = new Map();
    for (const sub of subitemRes.rows) {
      const enrichedSub = {
        ...sub,
        owners: ownersBySubitem.get(sub.id) || [],
      };
      if (!subitemsByItem.has(sub.item_id)) subitemsByItem.set(sub.item_id, []);
      subitemsByItem.get(sub.item_id).push(enrichedSub);
    }

    const itemsByGroup = new Map();
    for (const item of itemRes.rows) {
      const latestComment = latestCommentByItem.get(item.id) || null;
      const enrichedItem = {
        ...item,
        assignees: assigneesByItem.get(item.id) || [],
        subitems: subitemsByItem.get(item.id) || [],
        updates_count: updatesCountByItem.get(item.id) || 0,
        latest_comment: latestComment?.text || '',
        latest_comment_author: latestComment?.author || '',
      };
      if (!itemsByGroup.has(item.group_id)) itemsByGroup.set(item.group_id, []);
      itemsByGroup.get(item.group_id).push(enrichedItem);
    }

    const groups = groupRes.rows.map((grp) => ({
      ...grp,
      items: itemsByGroup.get(grp.id) || [],
    }));

    res.json({
      project,
      columns: colRes.rows,
      groups,
    });
  } catch (err) {
    next(err);
  }
}

async function createProject(req, res, next) {
  const client = await db.pool.connect();
  try {
    const { workspace_id, name, description = '', accent_color = '#2563eb', groups } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    await client.query('BEGIN');

    let wsId = workspace_id;
    if (!wsId) {
      const wsRes = await client.query('SELECT id FROM workspaces ORDER BY id ASC LIMIT 1');
      wsId = wsRes.rows[0]?.id;
    }

    const posRes = await client.query(
      'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM projects WHERE workspace_id = $1',
      [wsId]
    );

    const projRes = await client.query(
      `INSERT INTO projects (workspace_id, name, description, accent_color, position)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [wsId, name.trim(), description, accent_color, posRes.rows[0].next_pos]
    );
    const project = projRes.rows[0];

    await client.query(
      `INSERT INTO board_columns (project_id, title, type, width, position) VALUES
       ($1, 'Owner', 'person', 110, 0),
       ($1, 'Status', 'status', 140, 1),
       ($1, 'Date', 'date', 140, 2)`,
      [project.id]
    );

    const initialGroups =
      Array.isArray(groups) && groups.length > 0
        ? groups
        : [
          { title: 'Group Title', color: '#579bfc' },
          { title: 'Group Title', color: '#a25ddc' },
        ];

    for (let i = 0; i < initialGroups.length; i += 1) {
      const grp = typeof initialGroups[i] === 'string'
        ? { title: initialGroups[i], color: DEFAULT_GROUP_COLORS[i % DEFAULT_GROUP_COLORS.length] }
        : initialGroups[i];
      await client.query(
        'INSERT INTO groups (project_id, title, color, position) VALUES ($1, $2, $3, $4)',
        [
          project.id,
          (grp.title || 'New Group').trim(),
          grp.color || DEFAULT_GROUP_COLORS[i % DEFAULT_GROUP_COLORS.length],
          i,
        ]
      );
    }

    await recordActivity(client, {
      workspace_id: wsId,
      project_id: project.id,
      project_name: project.name,
      actor_id: req.user?.id,
      entity_type: 'project',
      action: 'Created',
      field_name: 'Project',
      new_value: project.name,
      details: `Created project "${project.name}"`,
    });

    await client.query('COMMIT');
    res.status(201).json(project);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
}

async function updateProject(req, res, next) {
  try {
    const { id } = req.params;
    const { name, description, is_favorite } = req.body;

    if ((name !== undefined || description !== undefined) && req.user?.account_role !== 'admin') {
      return res.status(403).json({ error: 'Only an Admin can rename or edit a project.' });
    }

    const fields = [];
    const values = [];
    let idx = 1;

    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ error: 'Project name cannot be empty' });
      fields.push(`name = $${idx++}`);
      values.push(name.trim());
    }
    if (description !== undefined) {
      fields.push(`description = $${idx++}`);
      values.push(description);
    }
    if (is_favorite !== undefined) {
      fields.push(`is_favorite = $${idx++}`);
      values.push(Boolean(is_favorite));
    }

    if (!fields.length) {
      return res.status(400).json({ error: 'No fields provided to update' });
    }

    fields.push('updated_at = NOW()');
    values.push(id);

    const { rows } = await db.query(
      `UPDATE projects SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Project not found' });
    }
    if (name !== undefined) {
      await recordActivity(db, {
        workspace_id: rows[0].workspace_id,
        project_id: rows[0].id,
        project_name: rows[0].name,
        actor_id: req.user?.id,
        entity_type: 'project',
        action: 'Renamed',
        field_name: 'Project',
        new_value: rows[0].name,
        details: `Renamed project to "${rows[0].name}"`,
      });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function deleteProject(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await db.query(
      'DELETE FROM projects WHERE id = $1 RETURNING id, workspace_id, name',
      [id]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Project not found' });
    }
    await recordActivity(db, {
      workspace_id: rows[0].workspace_id,
      project_id: rows[0].id,
      project_name: rows[0].name,
      actor_id: req.user?.id,
      entity_type: 'project',
      action: 'Deleted',
      field_name: 'Project',
      old_value: rows[0].name,
      details: `Deleted project "${rows[0].name}"`,
    });
    res.json({ deleted: true, id: Number(id) });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProjects,
  getProjectBoard,
  createProject,
  updateProject,
  deleteProject,
};
