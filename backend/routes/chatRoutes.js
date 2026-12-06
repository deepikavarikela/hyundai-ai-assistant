const express = require('express');
const chatController = require('../controllers/chatController');
const authenticate = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.post('/', chatController.sendMessage);
router.get('/conversations', chatController.listConversations);
router.get('/conversations/:id', chatController.getConversation);
router.delete('/conversations/:id', chatController.deleteConversation);

module.exports = router;
