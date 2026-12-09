const express = require('express');
const { getWorkspaces, updateWorkspace } = require('../controllers/workspaceController');
const { requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();
router.get('/', getWorkspaces);
router.put('/:id', requireAdmin, updateWorkspace);

module.exports = router;
