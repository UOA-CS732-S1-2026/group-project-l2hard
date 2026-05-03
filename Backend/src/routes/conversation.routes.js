import express from 'express';
import protect from '../middleware/auth.middleware.js';
import { deleteConversation, getConversationMessages, listConversations } from '../controllers/conversation.controller.js';

const router = express.Router();

router.use(protect);
router.get('/', listConversations);
router.get('/:id/messages', getConversationMessages);
router.delete('/:id', deleteConversation);

export default router;
