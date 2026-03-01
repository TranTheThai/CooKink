const express = require('express');
const { requireAuth } = require('../middlewares/authMiddleware');
const { signUpload } = require('../controllers/uploadController');

const router = express.Router();

router.post('/signature', requireAuth, signUpload);

module.exports = router;
