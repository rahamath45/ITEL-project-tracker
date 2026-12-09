const db = require('../config/db');
const { verifyToken } = require('../utils/auth');

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

function attachUser(req, res, next) {
  const token = extractToken(req);
  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      req.user = decoded;
    }
  }
  next();
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    const decoded = verifyToken(token);
    if (!decoded?.id) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { rows } = await db.query(
      'SELECT id, name, email, role, account_role, can_sign_in FROM people WHERE id = $1',
      [decoded.id]
    );
    if (!rows.length) {
      return res.status(401).json({ error: 'User account not found' });
    }
    if (!rows[0].can_sign_in) {
      return res.status(403).json({
        error: 'Your sign-in access has been paused by an administrator.',
      });
    }

    req.user = rows[0];
    next();
  } catch (err) {
    next(err);
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.account_role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = { attachUser, requireAuth, requireAdmin };
