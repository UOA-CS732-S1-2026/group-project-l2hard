import express from 'express';
import mongoose from 'mongoose';
import { optionalProtect } from '../middleware/auth.middleware.js';
import Conversation from '../models/Conversation.model.js';
import { loadDataset } from '../services/dataset.service.js';
import { generateConversationTitle } from '../services/forkcast-ai.service.js';
import { buildAgentContextFromRequest, runForkcastAgent } from '../services/agent/index.js';

const router = express.Router();

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ''));

const validateConversationOwnership = async (req, res, next) => {
  const conversationId = req.body?.conversationId;

  if (!conversationId || !isObjectId(conversationId)) return next();

  if (!req.user?._id) {
    return res.status(401).json({ error: 'Login is required to continue a saved conversation.' });
  }

  const conversation = await Conversation.findOne({ _id: conversationId, userId: req.user._id }).lean();
  if (!conversation) {
    return res.status(403).json({ error: 'Forbidden conversation access.' });
  }

  return next();
};

router.post('/chat', optionalProtect, validateConversationOwnership, async (req, res) => {
  try {
    const safeMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];

    if (safeMessages.length === 0) {
      return res.status(400).json({ error: 'No chat messages were provided.' });
    }

    const dataset = await loadDataset();
    const agentContext = buildAgentContextFromRequest({ req, dataset });
    const response = await runForkcastAgent(agentContext);

    return res.json(response);
  } catch (error) {
    console.error('Chat error:', error);

    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate response',
    });
  }
});

router.post('/title', async (req, res) => {
  try {
    const safeMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];

    if (safeMessages.length === 0) {
      return res.status(400).json({ error: 'No chat messages were provided.' });
    }

    const title = await generateConversationTitle(safeMessages);
    return res.json({ title });
  } catch (error) {
    console.error('Title generation error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to generate title',
    });
  }
});

export default router;
