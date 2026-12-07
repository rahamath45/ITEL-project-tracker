const express = require('express');
const { getActivityLogs, getInboxUpdates } = require('../controllers/activityController');
const { forbidDelete } = require('../middleware/retentionMiddleware');

const router = express.Router();
router.get('/', getActivityLogs);
router.get('/inbox', getInboxUpdates);
router.delete('/', forbidDelete);
router.delete('/:id', forbidDelete);

module.exports = router;
