const express = require('express');
const authRouter = require('./auth');
const adminRouter = require('./admin');
const activityRouter = require('./activity');
const automationsRouter = require('./automations');
const workspacesRouter = require('./workspaces');
const projectsRouter = require('./projects');
const groupsRouter = require('./groups');
const itemsRouter = require('./items');
const columnsRouter = require('./columns');
const peopleRouter = require('./people');
const { requireAuth, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// Public auth endpoints (setup-status / register first admin / login)
router.use('/auth', authRouter);

// Admin-only user & access management
router.use('/admin', requireAuth, requireAdmin, adminRouter);

// All workspace & board endpoints require a valid authenticated Bearer token
router.use('/activity', requireAuth, activityRouter);
router.use('/automations', requireAuth, automationsRouter);
router.use('/workspaces', requireAuth, workspacesRouter);
router.use('/projects', requireAuth, projectsRouter);
router.use('/groups', requireAuth, groupsRouter);
router.use('/items', requireAuth, itemsRouter);
router.use('/columns', requireAuth, columnsRouter);
router.use('/people', requireAuth, peopleRouter);

module.exports = router;
