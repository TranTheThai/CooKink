const express = require('express');
const { requireAuth } = require('../middlewares/authMiddleware');
const {
  listConversations,
  createOrGetDirectConversation,
  getConversationMessages,
  markConversationRead,
} = require('../controllers/conversationController');

const router = express.Router();

router.get('/', requireAuth, listConversations);
router.post('/direct/:userId', requireAuth, createOrGetDirectConversation);
router.get('/:conversationId/messages', requireAuth, getConversationMessages);
router.patch('/:conversationId/read', requireAuth, markConversationRead);

module.exports = router;
