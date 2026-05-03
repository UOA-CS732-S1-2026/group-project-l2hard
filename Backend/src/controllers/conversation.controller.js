import mongoose from 'mongoose';
import Conversation from '../models/Conversation.model.js';
import Message from '../models/Message.model.js';

const successResponse = (res, data, msg = 'success', code = 200) =>
    res.status(code).json({ code, msg, data });

const errorResponse = (res, msg, code = 400) =>
    res.status(code).json({ code, msg, data: null });

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ''));

export const listConversations = async (req, res) => {
    try {
        const conversations = await Conversation.find({ userId: req.user._id })
            .sort({ updatedAt: -1 })
            .limit(50)
            .lean();

        const conversationIds = conversations.map((item) => item._id);
        const latestMessages = await Message.aggregate([
            { $match: { conversationId: { $in: conversationIds } } },
            { $sort: { createdAt: -1 } },
            { $group: { _id: '$conversationId', message: { $first: '$$ROOT' } } },
        ]);
        const latestByConversation = new Map(latestMessages.map((item) => [String(item._id), item.message]));

        const data = conversations.map((conversation) => {
            const latest = latestByConversation.get(String(conversation._id));
            return {
                id: String(conversation._id),
                _id: conversation._id,
                title: conversation.summary || latest?.text?.slice(0, 60) || 'Forkcast chat',
                type: 'Chat',
                detail: latest?.text || conversation.summary || '',
                sessionKey: conversation.sessionKey || '',
                createdAt: conversation.createdAt,
                updatedAt: conversation.updatedAt,
            };
        });

        return successResponse(res, data);
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to load conversations', 500);
    }
};

export const getConversationMessages = async (req, res) => {
    try {
        if (!isObjectId(req.params.id)) return errorResponse(res, 'Conversation not found', 404);

        const conversation = await Conversation.findOne({ _id: req.params.id, userId: req.user._id }).lean();
        if (!conversation) return errorResponse(res, 'Conversation not found', 404);

        const messages = await Message.find({ conversationId: req.params.id }).sort({ createdAt: 1 }).lean();
        return successResponse(res, { conversation, messages });
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to load conversation messages', 500);
    }
};

export const deleteConversation = async (req, res) => {
    try {
        if (!isObjectId(req.params.id)) return errorResponse(res, 'Conversation not found', 404);

        const conversation = await Conversation.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        if (!conversation) return errorResponse(res, 'Conversation not found', 404);

        await Message.deleteMany({ conversationId: req.params.id });
        return successResponse(res, { id: req.params.id }, 'Conversation deleted successfully');
    } catch (error) {
        return errorResponse(res, error.message || 'Failed to delete conversation', 500);
    }
};
