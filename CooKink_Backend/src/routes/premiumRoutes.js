const express = require('express');
const { createPremiumCheckout } = require('../controllers/premiumController');
const { requireAuth } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/checkout', requireAuth, createPremiumCheckout);

module.exports = router;
