/**
 * File responsibility: Map local and backend conversation records into chat session view models.
 */
import { DEFAULT_CHAT_TITLE } from '../../../constants/chat.js';
import { parseStoredTimestamp } from '../../../utils/date.js';
import { isLoggedIn } from '../../../utils/auth.js';
import { buildSearchPrompt, buildSearchTitle } from './chatSearchPrompt.js';

export const createId = () => crypto.randomUUID();

export const normalizeMessage = (message = {}) => ({
  id: message.id ?? message._id ?? createId(),
  role: message.role ?? (message.senderType === 'assistant' || message.type === 'ai' ? 'model' : 'user'),
  content: typeof message.content === 'string' ? message.content : message.replyText ?? message.text ?? '',
  timestamp: message.timestamp ?? (message.createdAt ? new Date(message.createdAt).getTime() : parseStoredTimestamp(message.time)),
  image: message.image,
  recommendation: message.recommendation,
  structuredContent: message.structuredContent ?? null,
  aiMeta: message.aiMeta ?? message.agentMeta ?? message.structuredContent?.aiMeta ?? null,
});

export const normalizeSession = (session = {}) => ({
  id: session.id ?? createId(),
  title: session.title ?? DEFAULT_CHAT_TITLE,
  sourceKey: session.sourceKey ?? null,
  backendConversationId: session.backendConversationId ?? session.conversationId ?? null,
  updatedAt: session.updatedAt ?? Date.now(),
  preview: session.preview ?? session.lastMessage ?? '',
  source: session.source ?? 'local',
  messages: Array.isArray(session.messages) ? session.messages.map(normalizeMessage) : [],
});

export const isEmptyDraftSession = (session) =>
  Boolean(session) &&
  (session.title ?? DEFAULT_CHAT_TITLE) === DEFAULT_CHAT_TITLE &&
  !session.sourceKey &&
  !session.backendConversationId &&
  (!Array.isArray(session.messages) || session.messages.length === 0);

export const isUnsyncedMongoSession = (session) => Boolean(session) && session.source === 'mongo' && !session.backendConversationId;

export const createSearchSession = (searchContext, sourceKey, loggedIn) =>
  normalizeSession({
    id: createId(),
    title: buildSearchTitle(searchContext),
    sourceKey,
    updatedAt: Date.now(),
    source: loggedIn ? 'mongo' : 'local',
    messages: [
      {
        id: createId(),
        role: 'user',
        content: buildSearchPrompt(searchContext),
        timestamp: Date.now(),
      },
    ],
  });

export const createDraftSession = (overrides = {}) =>
  normalizeSession({
    id: overrides.id ?? createId(),
    title: DEFAULT_CHAT_TITLE,
    sourceKey: null,
    updatedAt: Date.now(),
    messages: [],
    source: overrides.source ?? (isLoggedIn() ? 'mongo' : 'local'),
    ...overrides,
  });

export const getConversationTitle = (conversation) => conversation?.title || conversation?.summary || 'Forkcast chat';

export const mapConversationToSession = (conversation, previousSessions = []) => {
  const id = String(conversation.id || conversation._id);
  const previous = previousSessions.find((session) => session.id === id || session.backendConversationId === id);

  return normalizeSession({
    id,
    backendConversationId: id,
    title: getConversationTitle(conversation),
    preview: conversation.lastMessage || previous?.preview || '',
    updatedAt: conversation.updatedAt ? new Date(conversation.updatedAt).getTime() : previous?.updatedAt || Date.now(),
    source: 'mongo',
    messages: previous?.messages || [],
  });
};

export const mapStoredMessagesToUi = (messages = []) =>
  messages.map((message) =>
    normalizeMessage({
      id: message._id || message.id,
      role: message.role === 'assistant' || message.senderType === 'assistant' ? 'model' : 'user',
      content: message.content || message.text,
      timestamp: message.createdAt ? new Date(message.createdAt).getTime() : Date.now(),
      structuredContent: message.structuredContent,
      aiMeta: message.agentMeta,
    })
  );

const compactStructuredContentForApi = (structuredContent) => {
  if (!structuredContent || typeof structuredContent !== 'object') return null;

  return {
    reply_text: structuredContent.reply_text || '',
    follow_up_question: structuredContent.follow_up_question || null,
    recommendations: Array.isArray(structuredContent.recommendations)
      ? structuredContent.recommendations.map((item) => ({
          id: item.id ?? null,
          menu_id: item.menu_id ?? null,
          title: item.title ?? item.name ?? '',
          name: item.name ?? item.title ?? '',
          price: item.price ?? null,
          price_breakdown: item.price_breakdown ?? null,
          restaurant_name: item.restaurant_name ?? item.restaurantName ?? '',
          restaurantName: item.restaurantName ?? item.restaurant_name ?? '',
          reason: item.reason ?? '',
          recommendationType: item.recommendationType ?? null,
          distanceLabel: item.distanceLabel ?? null,
          restaurants: item.restaurants ?? [],
        }))
      : [],
  };
};

export const stripLocalOnlyMessageData = (messages = []) =>
  messages.map(({ image, recommendation, structuredContent, aiMeta, ...message }) => {
    const apiMessage = { ...message };
    const compactStructuredContent = compactStructuredContentForApi(structuredContent);
    if (compactStructuredContent) apiMessage.structuredContent = compactStructuredContent;
    return apiMessage;
  });
