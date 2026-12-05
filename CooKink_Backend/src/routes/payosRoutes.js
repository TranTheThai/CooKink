const express = require('express');
const { handlePayosWebhook } = require('../controllers/payosWebhookController');

const router = express.Router();

router.post('/webhook', handlePayosWebhook);

module.exports = router;
