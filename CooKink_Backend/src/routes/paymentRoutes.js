const express = require('express');
const { getPaymentStatus } = require('../controllers/paymentController');
const { requireAuth } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/status/:orderCode', requireAuth, getPaymentStatus);

module.exports = router;
