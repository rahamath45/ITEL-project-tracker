const db = require('../config/db');
const { hashPassword } = require('../utils/auth');
const { recordActivity } = require('../utils/activityLogger');
const {
  validateStrongPassword,
  computeInitials,
  sanitizeUser,
  AVATAR_COLORS,
} = require('./authController');

async function listUsers(req, res, next) {
  try {
    const { rows } = await db.query(
      `SELECT id, name, email, role, account_role, can_sign_in, created_by,
              avatar_color, initials, is_registered, last_login_at, created_at
       FROM people
       ORDER BY CASE WHEN account_role = 'admin' THEN 0 ELSE 1 END, id ASC`
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      role = 'Member',
      account_role = 'user',
      can_sign_in = true,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' });
    }
    if (!email || !email.trim() || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }
    if (!['admin', 'user'].includes(account_role)) {
      return res.status(400).json({ error: 'account_role must be admin or user' });
    }
    const pwError = validateStrongPassword(password);
    if (pwError) {
      return res.status(400).json({ error: pwError });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const displayName = name.trim();
    const initials = computeInitials(displayName);
    const passwordHash = hashPassword(password);

    const existing = await db.query('SELECT id, password_hash FROM people WHERE email = $1', [
      normalizedEmail,
    ]);

    let savedRow;
    if (existing.rows.length > 0) {
      if (existing.rows[0].password_hash) {
        return res.status(409).json({ error: 'A user with this email already exists' });
      }
      // Upgrade invited-only person with login credentials
      const updated = await db.query(
        `UPDATE people
         SET name = $1, role = $2, account_role = $3, can_sign_in = $4,
             created_by = $5, initials = $6, password_hash = $7, is_registered = TRUE
         WHERE id = $8
         RETURNING *`,
        [
          displayName,
          role.trim() || 'Member',
          account_role,
          Boolean(can_sign_in),
          req.user.id,
          initials,
          passwordHash,
          existing.rows[0].id,
        ]
      );
      savedRow = updated.rows[0];
    } else {
      const countRes = await db.query('SELECT COUNT(*)::int AS cnt FROM people');
      const avatarColor = AVATAR_COLORS[countRes.rows[0].cnt % AVATAR_COLORS.length];

      const inserted = await db.query(
        `INSERT INTO people (
           name, email, role, account_role, can_sign_in, created_by,
           avatar_color, initials, password_hash, is_registered
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE)
         RETURNING *`,
        [
          displayName,
          normalizedEmail,
          role.trim() || (account_role === 'admin' ? 'Admin' : 'Member'),
          account_role,
          Boolean(can_sign_in),
          req.user.id,
          avatarColor,
          initials,
          passwordHash,
        ]
      );
      savedRow = inserted.rows[0];
    }

    const user = sanitizeUser(savedRow);

    await recordActivity(db, {
      actor_id: req.user.id,
      entity_type: 'person',
      action: account_role === 'admin' ? 'Created admin' : 'Created user',
      field_name: 'Account',
      new_value: `${user.name} (${user.email}) [${user.account_role}]`,
      details: `Admin created ${user.account_role} account for ${user.name} (${user.email})`,
    });

    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const targetId = Number(req.params.id);
    const { name, role, account_role, can_sign_in, password } = req.body;

    const existing = await db.query('SELECT * FROM people WHERE id = $1', [targetId]);
    if (!existing.rows.length) {
      return res.status(404).json({ error: 'User not found' });
    }
    const prev = existing.rows[0];

    if (targetId === req.user.id && (can_sign_in === false || account_role === 'user')) {
      return res.status(400).json({
        error: 'You cannot pause or demote your own active Admin account.',
      });
    }

    const fields = [];
    const values = [];
    let idx = 1;

    if (name !== undefined && name.trim()) {
      fields.push(`name = $${idx++}`);
      values.push(name.trim());
      fields.push(`initials = $${idx++}`);
      values.push(computeInitials(name.trim()));
    }
    if (role !== undefined) {
      fields.push(`role = $${idx++}`);
      values.push(role.trim() || 'Member');
    }
    if (account_role !== undefined) {
      if (!['admin', 'user'].includes(account_role)) {
        return res.status(400).json({ error: 'Invalid account_role' });
      }
      fields.push(`account_role = $${idx++}`);
      values.push(account_role);
    }
    if (can_sign_in !== undefined) {
      fields.push(`can_sign_in = $${idx++}`);
      values.push(Boolean(can_sign_in));
    }
    if (password !== undefined && password !== '') {
      const pwError = validateStrongPassword(password);
      if (pwError) {
        return res.status(400).json({ error: pwError });
      }
      fields.push(`password_hash = $${idx++}`);
      values.push(hashPassword(password));
      fields.push(`is_registered = TRUE`);
    }

    if (!fields.length) {
      return res.status(400).json({ error: 'No fields provided to update' });
    }

    values.push(targetId);
    const { rows } = await db.query(
      `UPDATE people SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );

    const updated = sanitizeUser(rows[0]);

    if (can_sign_in !== undefined && Boolean(can_sign_in) !== prev.can_sign_in) {
      await recordActivity(db, {
        actor_id: req.user.id,
        entity_type: 'person',
        action: can_sign_in ? 'Enabled sign-in' : 'Paused sign-in',
        field_name: 'Access',
        old_value: prev.can_sign_in ? 'Active' : 'Paused',
        new_value: can_sign_in ? 'Active' : 'Paused',
        details: `${can_sign_in ? 'Enabled' : 'Paused'} sign-in access for ${updated.name}`,
      });
    }
    if (account_role !== undefined && account_role !== prev.account_role) {
      await recordActivity(db, {
        actor_id: req.user.id,
        entity_type: 'person',
        action: 'Changed account role',
        field_name: 'Role',
        old_value: prev.account_role,
        new_value: account_role,
        details: `${updated.name}: ${prev.account_role} -> ${account_role}`,
      });
    }
    if (password) {
      await recordActivity(db, {
        actor_id: req.user.id,
        entity_type: 'person',
        action: 'Reset user password',
        field_name: 'Security',
        details: `Admin reset password for ${updated.name} (${updated.email})`,
      });
    }

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const targetId = Number(req.params.id);
    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete your own Admin account' });
    }
    const { rows } = await db.query(
      'DELETE FROM people WHERE id = $1 RETURNING id, name, email, account_role',
      [targetId]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'User not found' });
    }
    await recordActivity(db, {
      actor_id: req.user.id,
      entity_type: 'person',
      action: 'Deleted user',
      field_name: 'Account',
      old_value: `${rows[0].name} (${rows[0].email})`,
      details: `Admin deleted ${rows[0].account_role} account ${rows[0].name} (${rows[0].email})`,
    });
    res.json({ deleted: true, id: targetId });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers, createUser, updateUser, deleteUser };
