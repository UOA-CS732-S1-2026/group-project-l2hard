import express from 'express';
import mongoose from 'mongoose';
import { optionalProtect } from '../middleware/auth.middleware.js';
import Conversation from '../models/Conversation.model.js';
import UserProfile from '../models/UserProfile.model.js';
import { loadDataset } from '../services/dataset.service.js';
import { generateConversationTitle } from '../services/forkcast-ai.service.js';
import { buildAgentContextFromRequest, runForkcastAgent } from '../services/agent/index.js';

const router = express.Router();

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ''));

const normalizeDistanceMinutes = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return null;
  const minutes = numeric > 60 ? Math.round(numeric / 100) : Math.round(numeric);
  return Math.max(5, Math.min(30, minutes));
};

const getPreferenceProfile = async (userId) => {
  if (!userId) return null;
  const profile = await UserProfile.findOne({ userId }).lean();
  if (!profile) return null;

  return {
    preferredCuisine: profile.preferredCuisine || [],
    defaultBudget: profile.defaultBudget ?? null,
    defaultMinBudget: profile.defaultMinBudget ?? null,
    defaultMaxBudget: profile.defaultMaxBudget ?? profile.defaultBudget ?? null,
    defaultDistance: normalizeDistanceMinutes(profile.defaultDistance),
    favoriteFoodCategories: profile.favoriteFoodCategories || [],
    dislikedItems: profile.dislikedItems || [],
    preferredDrinks: profile.preferredDrinks || [],
    preferredModifiers: profile.preferredModifiers || [],
    rankingSignals: profile.rankingSignals || {},
  };
};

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

    const [dataset, preferenceProfile] = await Promise.all([
      loadDataset(),
      getPreferenceProfile(req.user?._id),
    ]);
    req.preferenceProfile = preferenceProfile;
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
