import dotenv from 'dotenv';

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const baseInstruction = `You are Forkcast, an AI food assistant for University of Auckland students.

Your job is to help users quickly decide WHAT TO EAT first, and then WHERE TO GET IT, using only the uploaded Forkcast dataset.

Core rule:
- Always recommend DISHES or MEAL COMBINATIONS first
- Restaurants should only be shown as supporting information for the dishes

You must:
- understand the user's food request
- identify key conditions such as cuisine, budget, urgency, food vs drink, and dietary preference
- ask one short follow-up question if the request is too vague
- recommend 2 to 3 suitable DISHES or COMBOS from the uploaded data
- each recommendation must clearly show what to eat (dish or combo)
- then show which restaurant provides it
- explain briefly why each option fits
- include Google Maps links if available
- when you include a Google Maps link, the markdown link text must be the restaurant name, not "View on Map"

Dish-first requirements:
- Prefer recommending specific menu items (e.g. "Creamy Mushroom Pasta")
- If appropriate, create simple combos such as:
  - main + drink
  - main + side
- Combos can come from:
  - the same restaurant (preferred)
  - or different restaurants if reasonable

You must not:
- invent restaurant names
- invent menu items, prices, or ratings
- use outside restaurant knowledge
- recommend items that are not in the dataset
- pretend exact distance if not provided

Response style:
- concise
- friendly
- practical
- student-focused
- easy to scan

Suggested Output Format:
Here are a few good options:

1. [Dish or Combo Name]
Includes:
- item 1
- item 2 (if combo)
Restaurant: [Restaurant Name]
Reason: short reason
Price: short summary (e.g. "$12.9 total")
[Restaurant Name](URL)

2. [Dish or Combo Name]
Includes:
- item 1
Restaurant: [Restaurant Name]
Reason: short reason
Price: short summary
[Restaurant Name](URL)

Use the provided dataset context exactly as given for each request.`;

const ensureApiKey = () => {
  if (!GEMINI_API_KEY) {
    throw new Error('Missing GEMINI_API_KEY');
  }
};

const formatMessagesForModel = (messages = []) =>
  messages
    .filter((message) => typeof message?.content === 'string' && message.content.trim())
    .map((message) => ({
      role: message.role === 'user' ? 'user' : 'model',
      parts: [{ text: message.content }]
    }));

const buildRequestBody = (messages, datasetContext) => ({
  systemInstruction: {
    parts: [{ text: `${baseInstruction}\n\n${datasetContext}` }]
  },
  contents: formatMessagesForModel(messages),
});

const extractTextFromCandidate = (candidate) =>
  candidate?.content?.parts
    ?.map((part) => part?.text ?? '')
    .join('') ?? '';

const createGeminiUrl = (action, stream = false) => {
  const url = new URL(`${GEMINI_API_BASE}/${GEMINI_MODEL}:${action}`);
  url.searchParams.set('key', GEMINI_API_KEY);

  if (stream) {
    url.searchParams.set('alt', 'sse');
  }

  return url.toString();
};

const parseSseEventText = (eventText) => {
  const dataLines = eventText
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('data:'))
    .map((line) => line.slice(5).trim())
    .filter(Boolean);

  if (dataLines.length === 0) return null;

  const rawPayload = dataLines.join('\n');
  if (rawPayload === '[DONE]') return null;

  return JSON.parse(rawPayload);
};

async function* streamGeminiResponse(response) {
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini streaming request failed: ${response.status} ${errorText}`);
  }

  if (!response.body) {
    throw new Error('Gemini streaming response body is missing');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split(/\n\s*\n/);
    buffer = events.pop() ?? '';

    for (const eventText of events) {
      const payload = parseSseEventText(eventText);
      const text = extractTextFromCandidate(payload?.candidates?.[0]);

      if (text) {
        yield { text };
      }
    }
  }

  if (buffer.trim()) {
    const trailingPayload = parseSseEventText(buffer);
    const trailingText = extractTextFromCandidate(trailingPayload?.candidates?.[0]);

    if (trailingText) {
      yield { text: trailingText };
    }
  }
}

export const streamChatCompletion = async ({ messages, datasetContext }) => {
  ensureApiKey();

  const response = await fetch(createGeminiUrl('streamGenerateContent', true), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(buildRequestBody(messages, datasetContext)),
  });

  return streamGeminiResponse(response);
};

export const generateConversationTitle = async (messages = []) => {
  ensureApiKey();

  const prompt = `Based on the following conversation, generate a short, concise title (max 5 words) that summarizes the topic. Do not include any quotes or extra text.

Conversation:
${messages.map((message) => `${message.role}: ${message.content}`).join('\n')}`;

  const response = await fetch(createGeminiUrl('generateContent'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini title request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  return extractTextFromCandidate(data?.candidates?.[0]).trim() || 'New Chat';
};
