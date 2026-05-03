import mongoose from 'mongoose';
import Conversation from '../../../models/Conversation.model.js';
import Message from '../../../models/Message.model.js';

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ''));

export const saveAgentConversationTurn = async ({ userId, sessionId, userMessage, assistantResponse, agentMeta } = {}) => {
  if (!userId || !isObjectId(userId)) return { saved: false, reason: 'missing_or_invalid_user' };

  try {
    const conversation = sessionId
      ? isObjectId(sessionId)
        ? await Conversation.findOne({ _id: sessionId, userId })
        : await Conversation.findOne({ sessionKey: String(sessionId), userId })
      : null;

    const activeConversation = conversation || await Conversation.create({
      userId,
      preferenceType: 'forkcast_food_ai',
      sessionKey: sessionId || undefined,
    });

    const docs = [];
    if (userMessage) {
      docs.push({
        conversationId: activeConversation._id,
        senderType: 'user',
        role: 'user',
        text: userMessage,
        content: userMessage,
        agentMeta: {},
      });
    }
    if (assistantResponse?.reply_text) {
      docs.push({
        conversationId: activeConversation._id,
        senderType: 'assistant',
        role: 'assistant',
        text: assistantResponse.reply_text,
        content: assistantResponse.reply_text,
        structuredContent: assistantResponse,
        agentMeta,
      });
    }

    if (docs.length) await Message.insertMany(docs);
    return { saved: true, conversationId: String(activeConversation._id) };
  } catch (error) {
    console.warn('Conversation memory save failed:', error.message);
    return { saved: false, reason: error.message };
  }
};
