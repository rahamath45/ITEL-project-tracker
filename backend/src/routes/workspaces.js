const express = require('express');
const { getWorkspaces, updateWorkspace } = require('../controllers/workspaceController');

const router = express.Router();
router.get('/', getWorkspaces);
router.put('/:id', updateWorkspace);

module.exports = router;
