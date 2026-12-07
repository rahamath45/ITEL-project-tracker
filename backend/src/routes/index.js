const express = require('express');
const authRouter = require('./auth');
const activityRouter = require('./activity');
const workspacesRouter = require('./workspaces');
const projectsRouter = require('./projects');
const groupsRouter = require('./groups');
const itemsRouter = require('./items');
const columnsRouter = require('./columns');
const peopleRouter = require('./people');

const router = express.Router();

router.use('/auth', authRouter);
router.use('/activity', activityRouter);
router.use('/workspaces', workspacesRouter);
router.use('/projects', projectsRouter);
router.use('/groups', groupsRouter);
router.use('/items', itemsRouter);
router.use('/columns', columnsRouter);
router.use('/people', peopleRouter);

module.exports = router;
