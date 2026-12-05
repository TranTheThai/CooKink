const express = require('express');
const router = express.Router();
const { requireAuth, optionalAuth } = require('../middlewares/authMiddleware');
const {
  getMyCollectionsHandler,
  createCollectionHandler,
  updateCollectionHandler,
  deleteCollectionHandler,
  getCollectionDetailHandler,
  getCollectionItemsHandler,
  addTargetToCollectionsHandler,
  syncTargetCollectionsHandler,
  removeTargetFromCollectionHandler,
} = require('../controllers/collectionController');

router.get('/', requireAuth, getMyCollectionsHandler);
router.post('/', requireAuth, createCollectionHandler);
router.post('/items', requireAuth, addTargetToCollectionsHandler);
router.patch('/items/sync', requireAuth, syncTargetCollectionsHandler);
router.get('/:collectionId', optionalAuth, getCollectionDetailHandler);
router.get('/:collectionId/items', optionalAuth, getCollectionItemsHandler);
router.patch('/:collectionId', requireAuth, updateCollectionHandler);
router.delete('/:collectionId', requireAuth, deleteCollectionHandler);
router.delete('/:collectionId/items', requireAuth, removeTargetFromCollectionHandler);

module.exports = router;
