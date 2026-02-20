const express = require('express');
const router = express.Router();
const { assist } = require('../controllers/aiController');

router.post('/assist', assist);

module.exports = router;
