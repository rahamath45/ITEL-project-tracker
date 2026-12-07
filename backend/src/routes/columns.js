const express = require('express');
const { updateColumn, deleteColumn } = require('../controllers/columnController');

const router = express.Router();
router.patch('/:id', updateColumn);
router.delete('/:id', deleteColumn);

module.exports = router;
