const router = require('express').Router();
const { authenticate } = require('../middleware/auth.middleware');
const {
  getConversations,
  getMessages,
  createConversation,
  sendMessage,
} = require('../controllers/chat.controller');

router.use(authenticate);

router.get('/conversations', getConversations);
router.post('/conversations', createConversation);
router.get('/conversations/:conversationId/messages', getMessages);
router.post('/conversations/:conversationId/messages', sendMessage);

module.exports = router;
