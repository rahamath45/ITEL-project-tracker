const express = require('express');
const { updateGroup, deleteGroup } = require('../controllers/groupController');
const { createItem } = require('../controllers/itemController');

const router = express.Router();
router.patch('/:id', updateGroup);
router.delete('/:id', deleteGroup);
router.post('/:groupId/items', createItem);

module.exports = router;
