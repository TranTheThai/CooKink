const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middlewares/authMiddleware');
const { listSavesHandler, toggleSaveHandler } = require('../controllers/saveController');

router.get('/', requireAuth, listSavesHandler);
router.post('/toggle', requireAuth, toggleSaveHandler);

module.exports = router;
