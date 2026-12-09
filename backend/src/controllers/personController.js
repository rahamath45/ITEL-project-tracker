const db = require('../config/db');
const { recordActivity } = require('../utils/activityLogger');

const AVATAR_COLORS = ['#40389c', '#0073ea', '#00c875', '#fdab3d', '#e2445c', '#a25ddc', '#0086c0'];

function computeInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 1).toUpperCase();
}

async function getPeople(req, res, next) {
  try {
    const { rows } = await db.query(
      'SELECT id, name, email, role, account_role, can_sign_in, avatar_color, initials, is_registered, last_login_at, created_at FROM people ORDER BY id ASC'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function createPerson(req, res, next) {
  try {
    const { name, email, role = 'Member', avatar_color } = req.body;
    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email is required' });
    }
    const displayName = (name && name.trim()) || email.trim().split('@')[0];
    const initials = computeInitials(displayName);

    const countRes = await db.query('SELECT COUNT(*)::int AS cnt FROM people');
    const chosenColor = avatar_color || AVATAR_COLORS[countRes.rows[0].cnt % AVATAR_COLORS.length];

    const { rows } = await db.query(
      `INSERT INTO people (name, email, role, avatar_color, initials)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, role, avatar_color, initials, is_registered, created_at`,
      [displayName, email.trim().toLowerCase(), role.trim() || 'Member', chosenColor, initials]
    );
    await recordActivity(db, {
      actor_id: req.user?.id || rows[0].id,
      entity_type: 'person',
      action: 'Invited member',
      field_name: 'Team',
      new_value: `${rows[0].name} (${rows[0].email})`,
      details: `Invited ${rows[0].name} (${rows[0].role})`,
    });

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
}

async function deletePerson(req, res, next) {
  try {
    const { id } = req.params;
    const { rows } = await db.query(
      'DELETE FROM people WHERE id = $1 RETURNING id, name, email',
      [id]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Person not found' });
    }
    await recordActivity(db, {
      actor_id: req.user?.id,
      entity_type: 'person',
      action: 'Removed member',
      field_name: 'Team',
      old_value: `${rows[0].name} (${rows[0].email})`,
      details: `Removed member ${rows[0].name} (${rows[0].email})`,
    });
    res.json({ deleted: true, id: Number(id) });
  } catch (err) {
    next(err);
  }
}

module.exports = { getPeople, createPerson, deletePerson };
