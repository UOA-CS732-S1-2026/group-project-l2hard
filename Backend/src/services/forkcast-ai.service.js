import { getDeepSeekProvider } from './ai/deepseekProvider.js';
import { composeStructuredResponse } from './rag/responseComposer.service.js';
import { retrieveCandidates } from './rag/retriever.service.js';

const provider = getDeepSeekProvider();

const providerHasCredentials = () => {
  if (!provider || typeof provider.hasCredentials !== 'function') return false;
  return provider.hasCredentials();
};

const formatPrice = (value) => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 'unknown';
  return `$${number.toFixed(2)}`;
};

const buildSystemPrompt = ({ retrievalResult }) => {
  const menuCandidates = (retrievalResult.topMenuCandidates || [])
    .map((item, index) =>
      [
        `${index + 1}. ${item.name}`,
        `menu_id: ${item.id}`,
        `restaurant: ${item.restaurantName || 'unknown'}`,
        `price: ${formatPrice(item.price)}`,
        `score: ${Number(item.score || 0).toFixed(4)}`,
        `category: ${item.normalizedCategory || item.category || 'unknown'}`,
        `primary dish type: ${item.primaryDishType || 'unknown'}`,
        `proteins: ${(item.proteinTags || []).join(', ') || 'none'}`,
        `dish types: ${(item.dishTypes || []).join(', ') || 'none'}`,
        `cuisines: ${(item.cuisineTags || []).join(', ') || 'none'}`,
        `rating: ${item.rating ?? 'unknown'}`,
        `address: ${item.address || 'unknown'}`,
      ].join('\n')
    )
    .join('\n\n');

  const comboCandidate = retrievalResult.comboCandidate
    ? [
      `food: ${retrievalResult.comboCandidate.food?.name || 'unknown'}`,
      `food_menu_id: ${retrievalResult.comboCandidate.food?.id || 'unknown'}`,
      `drink: ${retrievalResult.comboCandidate.drink?.name || 'unknown'}`,
      `drink_menu_id: ${retrievalResult.comboCandidate.drink?.id || 'unknown'}`,
      `total_price: ${formatPrice(retrievalResult.comboCandidate.total)}`,
      `food_restaurant: ${retrievalResult.comboCandidate.food?.restaurantName || 'unknown'}`,
      `drink_restaurant: ${retrievalResult.comboCandidate.drink?.restaurantName || 'unknown'}`,
    ].join('\n')
    : 'None';

  const supportingChunks = (retrievalResult.supportingChunks || [])
    .map((chunk, index) => `${index + 1}. ${chunk.content}`)
    .join('\n');

  return `You are Forkcast, a food recommendation assistant for University of Auckland students.

Your job is to explain retrieval-selected recommendations without changing factual fields.
Use only the provided candidates and evidence.
Each reason must mention both the food fit and the restaurant fit when possible.
If the user asked for both food and drink, prefer the combo candidate when it exists.
Do not invent restaurants, dishes, prices, map links, ids, or claims not supported by the candidates.
Keep the tone concise, friendly, and practical.
Avoid generic phrases like retrieval signals, strong match, or semantic score.

Selected menu candidates:
${menuCandidates || 'None'}

Selected combo candidate:
${comboCandidate}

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
}

Rules:
- Only use menu_id values that exist in the provided candidates.
- If there is a combo candidate and the user asked for both food and drink, you may return up to 2 recommendation objects, one for the food item and one for the drink item.
- Each reason must explain why the item fits the request.
- Do not claim the item satisfies conditions it does not satisfy.`;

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

const getRequestedDishTerms = (query = {}) => [
  ...(query.requestedDishTerms || []),
  ...(query.requested_dish_terms || []),
  ...(query.requestedFoods || []),
];

const buildFallbackReason = (item, query) => {
  const parts = [];
  const haystack = `${item.name || ''} ${item.normalizedCategory || item.category || ''} ${(item.dishTypes || []).join(' ')} ${(item.proteinTags || []).join(' ')}`.toLowerCase();
  const requestedDishTerms = getRequestedDishTerms(query);

  if (
    requestedDishTerms.includes('steak') &&
    !haystack.includes('steak') &&
    (item.proteinTags || []).includes('beef')
  ) {
    parts.push('there is no exact steak option in the current results, so this is a beef-based fallback');
  } else if ((query.proteins || []).length && (item.proteinTags || []).some((tag) => query.proteins.includes(tag))) {
    parts.push(`it matches your ${query.proteins.join('/')} request`);
  } else if ((query.dishTypes || []).length && (item.dishTypes || []).some((tag) => query.dishTypes.includes(tag))) {
    parts.push(`it matches your ${query.dishTypes.join('/')} request`);
  } else if (requestedDishTerms.some((term) => haystack.includes(term))) {
    parts.push(`it matches your ${requestedDishTerms.find((term) => haystack.includes(term))} request`);
  }

  if (query.cuisines?.length && (item.cuisineTags || []).some((tag) => query.cuisines.includes(tag))) {
    parts.push(`it also fits your ${query.cuisines.join('/')} preference`);
  }

  if (query.budget != null && Number.isFinite(Number(item.price))) {
    parts.push(
      Number(item.price) <= query.budget
        ? `it stays within your ${formatPrice(query.budget)} budget`
        : `it is close to your ${formatPrice(query.budget)} budget`
    );
  }

  if (!parts.length) {
    parts.push('it is one of the closest matches from the menu data');
  }

  const restaurantPart =
    Number(item.rating) >= 4
      ? `${item.restaurantName} also has a strong rating`
      : `${item.restaurantName} is the restaurant offering it`;

  return `${parts.slice(0, 2).join(' and ')}. ${restaurantPart}.`;
};

const buildFallbackComboOutput = (retrievalResult) => {
  const combo = retrievalResult.comboCandidate;
  if (!combo?.food || !combo?.drink) return null;

  return {
    reply_text: 'I found a food and drink pairing that fits your request.',
    recommendations: [
      {
        menu_id: String(combo.food.id),
        reason: buildFallbackReason(combo.food, retrievalResult.query),
      },
      {
        menu_id: String(combo.drink.id),
        reason: buildFallbackReason(combo.drink, retrievalResult.query),
      },
    ],
    follow_up_question: null,
  };
};

const buildFallbackLlmOutput = (retrievalResult) => {
  if (retrievalResult.query.isComboRequest && retrievalResult.comboCandidate) {
    return buildFallbackComboOutput(retrievalResult);
  }

  return {
    reply_text: retrievalResult.topMenuCandidates.length
      ? `I found ${retrievalResult.topMenuCandidates.length} options that fit your request.`
      : 'I could not find a strong match yet.',
    recommendations: retrievalResult.topMenuCandidates.map((item) => ({
      menu_id: String(item.id),
      reason: buildFallbackReason(item, retrievalResult.query),
    })),
    follow_up_question: retrievalResult.topMenuCandidates.length
      ? null
      : 'What kind of cuisine, food type, or budget do you want?',
  };
};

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
    messages,
    debug,
  });

  let llmOutput = null;

  if (providerHasCredentials() && !retrievalResult.query.shouldClarify) {
    try {
      const result = await provider.chatCompletion({
        systemPrompt: buildSystemPrompt({ retrievalResult }),
        messages: buildModelMessages(messages, retrievalResult),
        jsonSchemaDescription: recommendationJsonSchemaDescription,
        temperature: 0.2,
      });

      llmOutput = result?.json || null;
    } catch (error) {
      console.error('DeepSeek recommendation generation failed, using fallback:', error);
    }
  }

  const response = composeStructuredResponse({
    query: retrievalResult.query,
    topMenuCandidates: retrievalResult.topMenuCandidates || [],
    comboCandidate: retrievalResult.comboCandidate || null,
    llmOutput: llmOutput || buildFallbackLlmOutput(retrievalResult),
  });

  if (debug) {
    response.debug = retrievalResult.debug;
  }

  return response;
};

export const generateConversationTitle = async (messages = []) =>
  provider.generateTitle(messages);