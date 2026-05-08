import mongoose from 'mongoose';
import Feedback from '../models/Feedback.model.js';

const successResponse = (res, data, msg = 'success', code = 200) =>
  res.status(code).json({ code, msg, data });

const errorResponse = (res, msg, code = 400) =>
  res.status(code).json({ code, msg, data: null });

const toOptionalObjectId = (value) => {
  if (!value) return null;
  const stringValue = String(value);
  return mongoose.Types.ObjectId.isValid(stringValue) ? stringValue : null;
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
    });

    return successResponse(res, feedback, 'Feedback submitted successfully', 201);
  } catch (error) {
    return errorResponse(res, error.message, error.name === 'ValidationError' ? 400 : 500);
  }
};
