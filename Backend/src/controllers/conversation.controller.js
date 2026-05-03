import mongoose from 'mongoose';
import Conversation from '../models/Conversation.model.js';
import Message from '../models/Message.model.js';

const successResponse = (res, data, msg = 'success', code = 200) =>
  res.status(code).json({ code, msg, data });

const errorResponse = (res, msg, code = 400) =>
  res.status(code).json({ code, msg, data: null });

export const listConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({ userId: req.user._id })
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean();

    const ids = conversations.map((item) => item._id);
    const lastMessages = await Message.aggregate([
      { $match: { conversationId: { $in: ids } } },
      { $sort: { createdAt: -1 } },
      { $group: { _id: '$conversationId', text: { $first: '$text' }, senderType: { $first: '$senderType' }, createdAt: { $first: '$createdAt' } } },
    ]);
    const lastMessageByConversation = new Map(lastMessages.map((item) => [String(item._id), item]));

    return successResponse(
      res,
      conversations.map((conversation) => ({
        id: String(conversation._id),
        title: conversation.summary || 'Forkcast chat',
        type: 'Chat',
        sessionKey: conversation.sessionKey || '',
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        lastMessage: lastMessageByConversation.get(String(conversation._id))?.text || '',
      }))
    );
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

export const getConversationMessages = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return errorResponse(res, 'Conversation not found', 404);

    const conversation = await Conversation.findOne({ _id: id, userId: req.user._id }).lean();
    if (!conversation) return errorResponse(res, 'Conversation not found', 404);

    const messages = await Message.find({ conversationId: id }).sort({ createdAt: 1 }).lean();
    return successResponse(res, { conversation, messages });
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};

export const deleteConversation = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return errorResponse(res, 'Conversation not found', 404);

    const conversation = await Conversation.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!conversation) return errorResponse(res, 'Conversation not found', 404);

    await Message.deleteMany({ conversationId: id });
    return successResponse(res, null, 'Conversation deleted successfully');
  } catch (error) {
    return errorResponse(res, error.message, 500);
  }
};
