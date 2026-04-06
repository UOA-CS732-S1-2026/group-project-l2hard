import { getDeepSeekProvider } from './ai/deepseekProvider.js';
import { composeStructuredResponse } from './rag/responseComposer.service.js';
import { retrieveCandidates } from './rag/retriever.service.js';

const provider = getDeepSeekProvider();

const buildSystemPrompt = ({ retrievalResult }) => {
  const menuCandidates = retrievalResult.topMenuCandidates
    .map((item, index) =>
      [
        `${index + 1}. ${item.name}`,
        `restaurant: ${item.restaurantName}`,
        `price: ${item.price}`,
        `score: ${item.score.toFixed(4)}`,
        `category: ${item.category || 'unknown'}`,
        `proteins: ${(item.proteinTags || []).join(', ') || 'none'}`,
        `dish types: ${(item.dishTypes || []).join(', ') || 'none'}`,
        `rating: ${item.rating ?? 'unknown'}`,
        `address: ${item.address || 'unknown'}`,
      ].join('\n')
    )
    .join('\n\n');

  const supportingChunks = retrievalResult.supportingChunks
    .map((chunk, index) => `${index + 1}. ${chunk.content}`)
    .join('\n');

  return `You are Forkcast, a food recommendation assistant for University of Auckland students.

Your job is to explain retrieval-selected recommendations without changing factual fields.
Use only the provided candidates and evidence.
Each reason must mention both the food fit and the restaurant fit.
Do not invent restaurants, dishes, prices, map links, or ids.
Keep the tone concise, friendly, and practical.
Avoid generic phrases like retrieval signals or strong match.

Selected menu candidates:
${menuCandidates || 'None'}

Supporting evidence:
${supportingChunks || 'None'}`;
};

const recommendationJsonSchemaDescription = `Return a JSON object with this shape:
{
  "reply_text": "short natural-language summary",
  "recommendations": [
    {
      "menu_id": "string",
      "reason": "short explanation grounded in the dish and restaurant details"
    }
  ],
  "follow_up_question": "string or null"
}`;

const buildModelMessages = (messages = [], retrievalResult) => {
  const latestUserMessage = retrievalResult.query.raw;

  return [
    ...messages
      .filter((message) => typeof message?.content === 'string' && message.content.trim())
      .slice(-6)
      .map((message) => ({
        role: message.role,
        content: message.content,
      })),
    {
      role: 'user',
      content: `Latest user request: ${latestUserMessage}`,
    },
  ];
};

const buildFallbackReason = (item, query) => {
  const parts = [];
  const haystack = `${item.name || ''} ${item.category || ''}`.toLowerCase();

  if (query.requested_dish_terms?.includes('steak') && !haystack.includes('steak') && item.proteinTags?.includes('beef')) {
    parts.push('there is no exact steak option within your budget, so this is a beef-based fallback');
  } else if (query.proteins?.length && item.proteinTags?.some((tag) => query.proteins.includes(tag))) {
    parts.push(`it matches your ${query.proteins.join('/')} request`);
  }

  if (query.budget != null && Number.isFinite(Number(item.price))) {
    parts.push(Number(item.price) <= query.budget ? `it stays within your $${query.budget} budget` : `it is close to your $${query.budget} budget`);
  }

  if (!parts.length) {
    parts.push('it is one of the closest matches from the menu data');
  }

  const restaurantPart = Number(item.rating) >= 4
    ? `${item.restaurantName} also has a strong rating`
    : `${item.restaurantName} is the restaurant offering it`;

  return `${parts.slice(0, 2).join(' and ')}. ${restaurantPart}.`;
};

const buildFallbackLlmOutput = (retrievalResult) => ({
  reply_text: retrievalResult.topMenuCandidates.length
    ? `I found ${retrievalResult.topMenuCandidates.length} options that fit your request.`
    : 'I could not find a strong match yet.',
  recommendations: retrievalResult.topMenuCandidates.map((item) => ({
    menu_id: String(item.id),
    reason: buildFallbackReason(item, retrievalResult.query),
  })),
  follow_up_question: retrievalResult.topMenuCandidates.length ? null : 'What kind of cuisine or budget do you want?',
});

export const getStructuredChatReply = async ({
  messages = [],
  dataset,
  debug = false,
} = {}) => {
  const latestUserMessage =
    [...messages].reverse().find((message) => message.role === 'user')?.content || '';
  const retrievalResult = await retrieveCandidates({
    dataset,
    latestUserMessage,
    debug,
  });

  let llmOutput = null;

  if (provider.hasCredentials() && !retrievalResult.query.shouldAskBudget) {
    try {
      const result = await provider.chatCompletion({
        systemPrompt: buildSystemPrompt({ retrievalResult }),
        messages: buildModelMessages(messages, retrievalResult),
        jsonSchemaDescription: recommendationJsonSchemaDescription,
        temperature: 0.2,
      });

      llmOutput = result.json;
    } catch (error) {
      console.error('DeepSeek recommendation generation failed, using fallback:', error);
    }
  }

  const response = composeStructuredResponse({
    query: retrievalResult.query,
    retrievalResult,
    llmOutput: llmOutput || buildFallbackLlmOutput(retrievalResult),
  });

  if (debug) {
    response.debug = retrievalResult.debug;
  }

  return response;
};

export const generateConversationTitle = async (messages = []) =>
  provider.generateTitle(messages);
