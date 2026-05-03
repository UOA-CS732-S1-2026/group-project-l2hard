import express from 'express';
import { optionalProtect } from '../middleware/auth.middleware.js';
import UserProfile from '../models/UserProfile.model.js';
import { loadDataset } from '../services/dataset.service.js';
import { generateConversationTitle } from '../services/forkcast-ai.service.js';
import { buildAgentContextFromRequest, runForkcastAgent } from '../services/agent/index.js';

const router = express.Router();

router.post('/chat', optionalProtect, async (req, res) => {
  try {
    const safeMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];

    if (safeMessages.length === 0) {
      return res.status(400).json({ error: 'No chat messages were provided.' });
    }

    const dataset = await loadDataset();
    if (req.user?._id) {
      req.userProfile = await UserProfile.findOne({ userId: req.user._id }).lean();
    }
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
