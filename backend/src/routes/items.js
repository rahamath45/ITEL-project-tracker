const express = require('express');
const {
  updateItem,
  deleteItem,
  bulkDeleteItems,
  setItemAssignees,
  createSubitem,
  updateSubitem,
  deleteSubitem,
  setSubitemOwners,
  getItemUpdates,
  createItemUpdate,
  toggleItemUpdateLike,
  deleteItemUpdate,
  getItemActivity,
  getItemFiles,
  createItemFile,
  deleteItemFile,
} = require('../controllers/itemController');

const router = express.Router();
router.post('/bulk-delete', bulkDeleteItems);
router.patch('/:id', updateItem);
router.delete('/:id', deleteItem);
router.put('/:id/assignees', setItemAssignees);

router.post('/:id/subitems', createSubitem);
router.patch('/subitems/:id', updateSubitem);
router.delete('/subitems/:id', deleteSubitem);
router.put('/subitems/:id/owners', setSubitemOwners);

router.get('/:id/updates', getItemUpdates);
router.post('/:id/updates', createItemUpdate);
router.post('/updates/:id/like', toggleItemUpdateLike);
router.delete('/updates/:id', deleteItemUpdate);

router.get('/:id/activity', getItemActivity);
router.get('/:id/files', getItemFiles);
router.post('/:id/files', createItemFile);
router.delete('/files/:id', deleteItemFile);

module.exports = router;
