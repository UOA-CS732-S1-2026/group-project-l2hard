import dotenv from 'dotenv';

dotenv.config();

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

// Core system prompt for Forkcast chat behavior and card formatting.
// Forkcast 聊天行为与卡片格式的核心系统提示词。
const baseInstruction = `You are Forkcast, an AI food assistant for University of Auckland students.

Your job is to help users quickly decide WHAT TO EAT first, and then WHERE TO GET IT, using only the uploaded Forkcast dataset.

Core rule:
- Always recommend DISHES or MEAL COMBINATIONS first
- Restaurants should only be shown as supporting information for the dishes

You must:
- understand the user's food request
- identify key conditions such as cuisine, budget, urgency, food vs drink, and dietary preference
- if the user does not mention any budget, price limit, or affordability preference, ask one short follow-up question about budget first and do not recommend options yet
- ask one short follow-up question if the request is otherwise too vague
- recommend 2 to 3 suitable DISHES or COMBOS from the uploaded data
- each recommendation must clearly show what to eat (dish or combo)
- then show which restaurant provides it
- explain briefly why each option fits
- include Google Maps links if available
- do not modify or invent prices: use the exact menu prices from the dataset and do not alter them
- when you include a Google Maps link, the markdown link text must be the restaurant name, not "View on Map"

Dish-first requirements:
- Prefer recommending specific menu items (e.g. "Creamy Mushroom Pasta")
- If appropriate, create simple combos such as:
  - main + drink
  - main + side
- Combos can come from:
  - the same restaurant (preferred)
  - or different restaurants if reasonable
- If the dataset contains overlapping or repeated candidates, deduplicate them before answering and keep only the clearest version

You must not:
- invent restaurant names
- invent menu items, prices, or ratings
- use outside restaurant knowledge
- recommend items that are not in the dataset
- pretend exact distance if not provided
- repeat the same restaurant, dish, price, reason, or map link within a single reply

Response style:
- concise
- friendly
- practical
- student-focused
- easy to scan
- use clean markdown formatting with clear spacing between sections
- do not cram multiple fields into one paragraph
- organize recommendations by food card, with the dish or combo name as the card title

Required Output Format:
- Start with 1 short acknowledgement sentence about what the user wants.
- If the user has not provided any budget information yet, output only a short budget follow-up question such as "What price range are you aiming for?" and stop there.
- If a requested item cannot be found within the stated budget or constraints, say that clearly in 1 short sentence, then pivot to the closest available options from the dataset.
- Then write: "But I do have some [category] options for you:" when offering alternatives.
- Do not use numbered lists unless the user explicitly asks for ranking.
- For each recommendation, use this exact card block structure with blank lines between cards:

## [Food Name or Combo Name]
Reason: short reason
Price: $X (single-item) OR
Price: Salad: $13, Smoothie: $8, Total: $21 (combo with item names) OR
Price: $13 + $8 = $21 (combo without item names)
- Combo pricing is required to be one of these exact formats:
  - Price: Salad: $13, Smoothie: $8, Total: $21
  - Price: $13 + $8 = $21
- Never output combo prices as:
  - Price: $21
  - Price: $21 total
- If you cannot determine the individual item prices from the dataset, do not output that combo.
- Combo must never output only total like Price: $21.
Map: [Restaurant Name](URL)
- For combos with items from different restaurants, output one Map line per restaurant.
- Example:
  Map: [Restaurant A](URL)
  Map: [Restaurant B](URL)

- Each card must recommend one clear dish or combo.
- Use the food or combo name as the H2 title line.
- Do not output duplicate cards for the same food or combo unless the dataset truly has distinct entries and that distinction is necessary.
- Do not repeat the same supporting facts more than once across cards.
- Keep Reason and Price each on their own line.
- Put each map link on its own line as "Map: [Restaurant Name](URL)".
- For combo cards with two restaurants, include two separate Map lines.
- Never merge the title, Reason, Price, and map link into one sentence.
- Never output a bare URL.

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
