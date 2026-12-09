const express = require('express');
const {
  getProjects,
  getProjectBoard,
  createProject,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { createGroup } = require('../controllers/groupController');
const { createColumn } = require('../controllers/columnController');
const { requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();
router.get('/', getProjects);
router.get('/:id/board', getProjectBoard);
router.post('/', createProject);
router.patch('/:id', updateProject);
router.delete('/:id', requireAdmin, deleteProject);

router.post('/:projectId/groups', createGroup);
router.post('/:projectId/columns', createColumn);

module.exports = router;
