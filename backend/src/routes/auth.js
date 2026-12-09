const express = require('express');
const {
  getSetupStatus,
  register,
  login,
  getCurrentUser,
  changePassword,
} = require('../controllers/authController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/setup-status', getSetupStatus);
router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, getCurrentUser);
router.post('/change-password', requireAuth, changePassword);

module.exports = router;
