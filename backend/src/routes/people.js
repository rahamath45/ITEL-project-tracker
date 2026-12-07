const express = require('express');
const { getPeople, createPerson, deletePerson } = require('../controllers/personController');

const router = express.Router();
router.get('/', getPeople);
router.post('/', createPerson);
router.delete('/:id', deletePerson);

module.exports = router;
