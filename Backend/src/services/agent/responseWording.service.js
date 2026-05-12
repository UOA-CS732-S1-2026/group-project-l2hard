import { getDeepSeekProvider } from '../ai/deepseekProvider.js';

const toArray = (value) => Array.isArray(value) ? value : [];

const latestUserText = (messages = []) =>
  [...messages].reverse().find((message) => message?.role === 'user')?.content || '';

const safeText = (value) => typeof value === 'string' ? value.trim() : '';

const buildFactSnapshot = ({ response = {}, evalArtifacts = null, actionMeta = null } = {}) => ({
  draftReplyText: safeText(response.reply_text),
  draftFollowUpQuestion: response.follow_up_question ?? null,
  recommendationCount: toArray(response.recommendations).length,
  recommendations: toArray(response.recommendations).slice(0, 5).map((item) => ({
    menu_id: item.menu_id || item.id || null,
    title: item.title || item.name || null,
    restaurantName: item.restaurantName || item.restaurant_name || null,
    price: item.price ?? item.price_breakdown?.totalPrice ?? null,
    reason: item.reason || null,
    closesTodayAt: item.closesTodayAt || null,
    distanceLabel: item.distanceLabel || null,
  })),
  candidateNames: toArray(evalArtifacts?.topMenuCandidates).slice(0, 5).map((item) => ({
    id: item.id || item.menu_id || null,
    name: item.name || null,
    restaurantName: item.restaurantName || null,
    price: item.price ?? null,
  })),
  activeConstraintMode: evalArtifacts?.activeConstraintMode || null,
  retrievalNotes: evalArtifacts?.retrievalNotes || [],
  actionMeta,
});

const systemPrompt = `You are Forkcast's final response writer for a University of Auckland food assistant.

Rewrite the assistant's draft into natural, concise English that sounds like a helpful AI food agent.

Hard rules:
- Return JSON only.
- Only rewrite "reply_text" and "follow_up_question".
- Do not add, remove, or change recommendation cards, menu IDs, prices, restaurant names, opening times, closed/open status, distances, or counts.
- Use only the facts in the draft and fact snapshot.
- If the draft contains a list of restaurants or opening-hour facts, preserve those factual items exactly, but make the framing more conversational.
- Do not invent dishes, restaurants, prices, ratings, map links, opening hours, popularity, health, or value claims.
- Keep the response short and useful.`;

const schemaDescription = `Return a JSON object:
{
  "reply_text": "natural user-facing response using only the supplied facts",
  "follow_up_question": "natural follow-up question or null"
}`;

export const polishAgentResponse = async ({
  messages = [],
  response = {},
  evalArtifacts = null,
  actionMeta = null,
  plan = null,
  providerOverride = null,
} = {}) => {
  const provider = providerOverride || getDeepSeekProvider();
  if (!provider || typeof provider.hasCredentials !== 'function' || !provider.hasCredentials()) {
    return { response, providerUsed: false, rawLlmOutput: null };
  }

  const factSnapshot = buildFactSnapshot({ response, evalArtifacts, actionMeta });
  const latestUserMessage = latestUserText(messages);

  try {
    const result = await provider.chatCompletion({
      systemPrompt,
      jsonSchemaDescription: schemaDescription,
      temperature: 0.35,
      messages: [
        ...toArray(messages)
          .filter((message) => typeof message?.content === 'string' && message.content.trim())
          .slice(-4)
          .map((message) => ({
            role: message.role,
            content: message.content,
          })),
        {
          role: 'user',
          content: JSON.stringify({
            latestUserMessage,
            actionType: plan?.actionType || actionMeta?.actionType || null,
            query: plan?.query || null,
            factSnapshot,
          }),
        },
      ],
    });

    const replyText = safeText(result?.json?.reply_text);
    const followUpValue = result?.json?.follow_up_question;
    const followUpQuestion = followUpValue === null || followUpValue === undefined
      ? response.follow_up_question ?? null
      : safeText(followUpValue) || null;

    if (!replyText) {
      return { response, providerUsed: false, rawLlmOutput: result?.json || null };
    }

    return {
      response: {
        ...response,
        reply_text: replyText,
        follow_up_question: followUpQuestion,
      },
      providerUsed: true,
      rawLlmOutput: result?.json || null,
    };
  } catch (error) {
    console.error('DeepSeek response wording failed, using deterministic draft:', error);
    return { response, providerUsed: false, rawLlmOutput: null, error };
  }
};
