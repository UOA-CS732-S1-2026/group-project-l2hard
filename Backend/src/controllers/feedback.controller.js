import mongoose from 'mongoose';
import Feedback from '../models/Feedback.model.js';
import Menu from '../models/Menu.model.js';
import UserProfile from '../models/UserProfile.model.js';

const successResponse = (res, data, msg = 'success', code = 200) =>
  res.status(code).json({ code, msg, data });

const errorResponse = (res, msg, code = 400) =>
  res.status(code).json({ code, msg, data: null });

const toOptionalObjectId = (value) => {
  if (!value) return null;
  const stringValue = String(value);
  return mongoose.Types.ObjectId.isValid(stringValue) ? stringValue : null;
};

const normalizeSignal = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const extractItemNameFromMessage = (message = '') =>
  String(message || '')
    .replace(/^(good recommendation match|not a good recommendation match):/i, '')
    .trim();

const updateRecommendationLearningSignals = async ({ userId, rating, relatedMenuId, relatedItemName, message }) => {
  if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) return { saved: false, reason: 'anonymous_feedback' };

  let itemName = relatedItemName || extractItemNameFromMessage(message);
  let menu = null;
  if (relatedMenuId) {
    menu = await Menu.findById(relatedMenuId).select('name category normalizedCategory primaryDishType dishTypes cuisineTags').lean();
    itemName = itemName || menu?.name || '';
  }

  const normalizedName = normalizeSignal(itemName || menu?.name);
  const categorySignals = [
    menu?.normalizedCategory,
    menu?.primaryDishType,
    menu?.category,
    ...(menu?.dishTypes || []),
  ].map(normalizeSignal).filter(Boolean);

  if (!normalizedName && !categorySignals.length) return { saved: false, reason: 'missing_item_signal' };

  const positive = Number(rating) >= 4;
  const signalPath = positive ? 'rankingSignals.positiveItems' : 'rankingSignals.negativeItems';
  const categoryPath = positive ? 'rankingSignals.positiveTerms' : 'rankingSignals.negativeTerms';
  const scorePath = positive ? 'rankingSignals.helpfulCount' : 'rankingSignals.notHelpfulCount';
  const updates = {
    $setOnInsert: { userId },
    $inc: { [scorePath]: 1 },
    $set: { 'rankingSignals.lastFeedbackAt': new Date() },
  };

  if (normalizedName) {
    updates.$addToSet = {
      ...(updates.$addToSet || {}),
      [signalPath]: normalizedName,
    };
  }

  if (categorySignals.length) {
    updates.$addToSet = {
      ...(updates.$addToSet || {}),
      [categoryPath]: { $each: categorySignals },
    };
  }

  if (!positive) {
    updates.$addToSet = {
      ...(updates.$addToSet || {}),
      dislikedItems: { $each: [normalizedName, ...categorySignals].filter(Boolean) },
    };
  }

  await UserProfile.updateOne({ userId }, updates, { upsert: true });
  return { saved: true, positive, itemName: normalizedName };
};

export const createFeedback = async (req, res) => {
  try {
    const message = String(req.body?.message || '').trim();

    if (!message) {
      return errorResponse(res, 'Feedback message is required', 400);
    }

    const feedback = await Feedback.create({
      userId: req.user?._id || null,
      type: req.body?.type || 'general',
      rating: Number(req.body?.rating) || 4,
      message,
      page: req.body?.page || 'feedback',
      relatedConversationId: toOptionalObjectId(req.body?.relatedConversationId),
      relatedMenuId: toOptionalObjectId(req.body?.relatedMenuId),
      relatedItemName: String(req.body?.relatedItemName || '').trim(),
    });

    const learning = req.body?.type === 'recommendation'
      ? await updateRecommendationLearningSignals({
          userId: req.user?._id,
          rating: feedback.rating,
          relatedMenuId: feedback.relatedMenuId,
          relatedItemName: feedback.relatedItemName,
          message,
        })
      : { saved: false, reason: 'non_recommendation_feedback' };

    return successResponse(res, { feedback, learning }, 'Feedback submitted successfully', 201);
  } catch (error) {
    return errorResponse(res, error.message, error.name === 'ValidationError' ? 400 : 500);
  }
};
