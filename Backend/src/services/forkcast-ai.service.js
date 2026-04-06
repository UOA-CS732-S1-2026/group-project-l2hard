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
      ].join('\n')
    )
    .join('\n\n');

  const supportingChunks = retrievalResult.supportingChunks
    .map((chunk, index) => `${index + 1}. ${chunk.content}`)
    .join('\n');

  return `You are Forkcast, a food recommendation assistant for University of Auckland students.

Your job is to explain retrieval-selected recommendations without changing factual fields.
Use only the provided candidates and evidence.
Do not invent restaurants, dishes, prices, map links, or ids.
Keep the tone concise, friendly, and practical.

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
      "reason": "short explanation grounded in the evidence"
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

const buildFallbackLlmOutput = (retrievalResult) => ({
  reply_text: retrievalResult.topMenuCandidates.length
    ? `I found ${retrievalResult.topMenuCandidates.length} options that fit your request.`
    : 'I could not find a strong match yet.',
  recommendations: retrievalResult.topMenuCandidates.map((item) => ({
    menu_id: String(item.id),
    reason: `It matches the request based on retrieval signals from ${item.restaurantName}.`,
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
  const retrievalResult = retrieveCandidates({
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
