import express from 'express';
import protect from '../middleware/auth.middleware.js';
import { deleteConversation, getConversationMessages, listConversations } from '../controllers/conversation.controller.js';

const router = express.Router();

router.get('/', protect, listConversations);
router.get('/:id/messages', protect, getConversationMessages);
router.delete('/:id', protect, deleteConversation);

export default router;
