import mongoose from 'mongoose';
import Feedback from '../models/Feedback.model.js';

const successResponse = (res, data, msg = 'success', code = 200) =>
    res.status(code).json({ code, msg, data });

const errorResponse = (res, msg, code = 400) =>
    res.status(code).json({ code, msg, data: null });

const toObjectIdOrNull = (value) => {
    if (!value) return null;
    return mongoose.Types.ObjectId.isValid(String(value)) ? value : null;
};

export const createFeedback = async (req, res) => {
    try {
        const { type = 'general', rating = 4, message, relatedConversationId, relatedMenuId, page = 'feedback' } = req.body || {};

        if (!message || !String(message).trim()) {
            return errorResponse(res, 'Feedback message is required', 400);
        }

        const feedback = await Feedback.create({
            userId: req.user?._id || null,
            type,
            rating: Number(rating),
            message: String(message).trim(),
            relatedConversationId: toObjectIdOrNull(relatedConversationId),
            relatedMenuId: toObjectIdOrNull(relatedMenuId),
            page,
        });

        return successResponse(res, feedback, 'Feedback submitted successfully', 201);
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to submit feedback', 500);
    }
};
