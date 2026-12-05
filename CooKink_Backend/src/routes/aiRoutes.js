const express = require('express');
const router = express.Router();
const { assist } = require('../controllers/aiController');

const { requireAuth } = require('../middlewares/authMiddleware');

router.post('/assist', requireAuth, assist);

module.exports = router;
