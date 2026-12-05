const express = require('express');
const { handlePayosWebhook } = require('../controllers/payosWebhookController');

const router = express.Router();

router.post('/payos', handlePayosWebhook);

module.exports = router;
