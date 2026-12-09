const express = require('express');
const { getPeople, createPerson, deletePerson } = require('../controllers/personController');
const { requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();
router.get('/', getPeople);
router.post('/', requireAdmin, createPerson);
router.delete('/:id', requireAdmin, deletePerson);

module.exports = router;
