import mongoose from 'mongoose';
import Conversation from '../../../models/Conversation.model.js';
import Message from '../../../models/Message.model.js';

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(String(value || ''));

const buildConversationSummary = (message = '') => {
  const cleaned = String(message)
    .replace(/\s+/g, ' ')
    .replace(/["']/g, '')
    .trim();

  if (!cleaned) return 'Food recommendation chat';
  return cleaned.length > 48 ? `${cleaned.slice(0, 45).trim()}...` : cleaned;
};

const buildAssistantMessageText = (assistantResponse = {}) => {
  const replyText = String(assistantResponse?.reply_text || '').trim();
  const followUpQuestion = String(assistantResponse?.follow_up_question || '').trim();

  return [replyText, followUpQuestion]
    .filter(Boolean)
    .filter((part, index, parts) => parts.findIndex((item) => item === part) === index)
    .join('\n\n');
};

const findExistingConversation = async ({ sessionId, userId }) => {
  if (!sessionId) return null;

  if (isObjectId(sessionId)) {
    return Conversation.findOne({ _id: sessionId, userId });
  }

  return Conversation.findOne({ sessionKey: String(sessionId), userId });
};

export const saveAgentConversationTurn = async ({ userId, sessionId, userMessage, assistantResponse, agentMeta } = {}) => {
  if (!userId || !isObjectId(userId)) return { saved: false, reason: 'missing_or_invalid_user' };

  try {
    const conversation = await findExistingConversation({ sessionId, userId });

    if (sessionId && isObjectId(sessionId) && !conversation) {
      return { saved: false, reason: 'conversation_not_found_or_forbidden' };
    }

    const activeConversation = conversation || await Conversation.create({
      userId,
      preferenceType: 'forkcast_food_ai',
      sessionKey: sessionId && !isObjectId(sessionId) ? String(sessionId) : undefined,
      summary: buildConversationSummary(userMessage),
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
    const assistantText = buildAssistantMessageText(assistantResponse);
    if (assistantText) {
      docs.push({
        conversationId: activeConversation._id,
        senderType: 'assistant',
        role: 'assistant',
        text: assistantText,
        content: assistantText,
        structuredContent: assistantResponse,
        agentMeta,
      });
    }

    if (docs.length) await Message.insertMany(docs);

    if (!activeConversation.summary && userMessage) {
      activeConversation.summary = buildConversationSummary(userMessage);
    }
    activeConversation.updatedAt = new Date();
    await activeConversation.save();

    return { saved: true, conversationId: String(activeConversation._id) };
  } catch (error) {
    console.warn('Conversation memory save failed:', error.message);
    return { saved: false, reason: error.message };
  }
};
