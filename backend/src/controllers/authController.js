const db = require('../config/db');
const { hashPassword, verifyPassword, signToken } = require('../utils/auth');
const { recordActivity } = require('../utils/activityLogger');

const AVATAR_COLORS = ['#40389c', '#2563eb', '#059669', '#d97706', '#e11d48', '#7c3aed', '#0284c7'];

function computeInitials(name) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.trim().slice(0, 1).toUpperCase();
}

function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    account_role: row.account_role || 'user',
    can_sign_in: row.can_sign_in !== false,
    avatar_color: row.avatar_color,
    initials: row.initials,
    is_registered: row.is_registered,
    last_login_at: row.last_login_at,
    created_at: row.created_at,
  };
}

function validateStrongPassword(password) {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter (A-Z)';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter (a-z)';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must include at least one number (0-9)';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special character (e.g. !@#$%)';
  }
  return null;
}

async function getSetupStatus(req, res, next) {
  try {
    const { rows } = await db.query(
      "SELECT COUNT(*)::int AS admin_count FROM people WHERE account_role = 'admin' AND password_hash IS NOT NULL"
    );
    res.json({ needsAdminSetup: rows[0].admin_count === 0 });
  } catch (err) {
    next(err);
  }
}

/**
 * Public registration is strictly restricted to first-time initial Admin setup.
 * Once an Admin exists, all Users & Admins must be created by an Admin.
 */
async function register(req, res, next) {
  try {
    const adminCheck = await db.query(
      "SELECT COUNT(*)::int AS admin_count FROM people WHERE account_role = 'admin' AND password_hash IS NOT NULL"
    );
    if (adminCheck.rows[0].admin_count > 0) {
      return res.status(403).json({
        error: 'Account creation is managed by an Admin. Please sign in with your provided credentials.',
      });
    }

    const { name, email, password, role = 'Admin' } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Full name is required' });
    }
    if (!email || !email.trim() || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid email address is required' });
    }
    const passwordError = validateStrongPassword(password);
    if (passwordError) {
      return res.status(400).json({ error: passwordError });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const displayName = name.trim();
    const initials = computeInitials(displayName);
    const passwordHash = hashPassword(password);

    const existing = await db.query('SELECT * FROM people WHERE email = $1', [normalizedEmail]);

    let userRow;
    if (existing.rows.length > 0) {
      const found = existing.rows[0];
      const updated = await db.query(
        `UPDATE people
         SET name = $1, role = $2, account_role = 'admin', can_sign_in = TRUE,
             initials = $3, password_hash = $4, is_registered = TRUE, last_login_at = NOW()
         WHERE id = $5
         RETURNING *`,
        [displayName, role.trim() || found.role || 'Admin', initials, passwordHash, found.id]
      );
      userRow = updated.rows[0];
    } else {
      const countRes = await db.query('SELECT COUNT(*)::int AS cnt FROM people');
      const avatarColor = AVATAR_COLORS[countRes.rows[0].cnt % AVATAR_COLORS.length];

      const inserted = await db.query(
        `INSERT INTO people (name, email, role, account_role, can_sign_in, avatar_color, initials, password_hash, is_registered, last_login_at)
         VALUES ($1, $2, $3, 'admin', TRUE, $4, $5, $6, TRUE, NOW())
         RETURNING *`,
        [displayName, normalizedEmail, role.trim() || 'Admin', avatarColor, initials, passwordHash]
      );
      userRow = inserted.rows[0];
    }

    const user = sanitizeUser(userRow);
    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      account_role: user.account_role,
    });

    await recordActivity(db, {
      actor_id: user.id,
      entity_type: 'auth',
      action: 'Registered Admin',
      field_name: 'Admin',
      new_value: `${user.name} (${user.email})`,
      details: `Initialized Admin account (${user.email})`,
    });

    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !email.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const { rows } = await db.query('SELECT * FROM people WHERE email = $1', [normalizedEmail]);

    if (!rows.length) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const found = rows[0];
    if (!found.password_hash) {
      return res.status(401).json({
        error: 'This account does not have a password yet. Ask an Admin to set your credentials.',
      });
    }

    const valid = verifyPassword(password, found.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (found.can_sign_in === false) {
      return res.status(403).json({
        error: 'Your sign-in access has been paused by an administrator.',
      });
    }

    const updated = await db.query(
      'UPDATE people SET last_login_at = NOW() WHERE id = $1 RETURNING *',
      [found.id]
    );

    const user = sanitizeUser(updated.rows[0]);
    const token = signToken({
      id: user.id,
      email: user.email,
      name: user.name,
      account_role: user.account_role,
    });

    await recordActivity(db, {
      actor_id: user.id,
      entity_type: 'auth',
      action: 'Signed in',
      details: `${user.name} (${user.account_role}) signed in`,
    });

    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

async function getCurrentUser(req, res, next) {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const { rows } = await db.query('SELECT * FROM people WHERE id = $1', [req.user.id]);
    if (!rows.length) {
      return res.status(401).json({ error: 'User account not found' });
    }
    res.json({ user: sanitizeUser(rows[0]) });
  } catch (err) {
    next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new passwords are required' });
    }
    const pwError = validateStrongPassword(newPassword);
    if (pwError) {
      return res.status(400).json({ error: pwError });
    }

    const { rows } = await db.query('SELECT * FROM people WHERE id = $1', [req.user.id]);
    if (!rows.length) {
      return res.status(404).json({ error: 'User not found' });
    }

    const valid = verifyPassword(currentPassword, rows[0].password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const newHash = hashPassword(newPassword);
    await db.query('UPDATE people SET password_hash = $1 WHERE id = $2', [newHash, req.user.id]);

    await recordActivity(db, {
      actor_id: req.user.id,
      entity_type: 'auth',
      action: 'Changed password',
      details: `${rows[0].name} updated account password`,
    });

    res.json({ updated: true });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getSetupStatus,
  register,
  login,
  getCurrentUser,
  changePassword,
  validateStrongPassword,
  computeInitials,
  sanitizeUser,
  AVATAR_COLORS,
};
