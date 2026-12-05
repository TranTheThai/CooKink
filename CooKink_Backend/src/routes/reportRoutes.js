const express = require('express');
const { createReport, getAdminReports, resolveReport } = require('../controllers/reportController');
const { protect, adminOnly } = require('../middlewares/authMiddleware');

const router = express.Router();

router.post('/reports', protect, createReport);
router.get('/admin/reports', protect, adminOnly, getAdminReports);
router.patch('/admin/reports/:reportId/resolve', protect, adminOnly, resolveReport);

module.exports = router;
