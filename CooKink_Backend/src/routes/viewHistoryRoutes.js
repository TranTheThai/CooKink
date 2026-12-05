const express = require('express');
const router = express.Router();
const viewHistoryController = require('../controllers/viewHistoryController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

router.get('/', viewHistoryController.getViewHistory);
router.delete('/', viewHistoryController.clearViewHistory);
router.delete('/:targetType/:targetId', viewHistoryController.removeViewHistoryItem);

module.exports = router;
