const DEEPSEEK_API_URL = process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com/chat/completions';
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';

const stripJsonFence = (value = '') => String(value).replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```$/i, '').trim();

const parseJsonSafely = (value) => {
  if (!value) return null;
  try {
    return JSON.parse(stripJsonFence(value));
  } catch {
    const match = String(value).match(/\{[\s\S]*\}/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]);
    } catch {
      return null;
    }
  }
};

class DeepSeekProvider {
  constructor({ apiKey = process.env.DEEPSEEK_API_KEY } = {}) {
    this.apiKey = apiKey;
  }

  hasCredentials() {
    return Boolean(this.apiKey);
  }

  async chatCompletion({ systemPrompt = '', messages = [], jsonSchemaDescription = '', temperature = 0.2 } = {}) {
    if (!this.hasCredentials()) {
      throw new Error('DeepSeek API key is not configured.');
    }

    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        temperature,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: `${systemPrompt}\n\n${jsonSchemaDescription}`.trim() },
          ...messages.map((message) => ({
            role: message.role === 'assistant' || message.role === 'model' ? 'assistant' : 'user',
            content: String(message.content || ''),
          })),
        ],
      }),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`DeepSeek request failed: ${response.status} ${body}`);
    }

    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content || '';
    return {
      raw: payload,
      content,
      json: parseJsonSafely(content),
    };
  }

  async generateTitle(messages = []) {
    const firstUserMessage = messages.find((message) => message.role === 'user')?.content || '';
    if (!this.hasCredentials()) {
      return this.buildFallbackTitle(firstUserMessage);
    }

    try {
      const result = await this.chatCompletion({
        systemPrompt: 'Create a short chat title for a food recommendation conversation. Return JSON only.',
        jsonSchemaDescription: '{"title":"3 to 6 words"}',
        messages: [{ role: 'user', content: firstUserMessage }],
        temperature: 0.1,
      });
      return result?.json?.title || this.buildFallbackTitle(firstUserMessage);
    } catch {
      return this.buildFallbackTitle(firstUserMessage);
    }
  }

  buildFallbackTitle(message = '') {
    const clean = String(message || '').replace(/[^a-z0-9\s$]/gi, '').trim();
    if (!clean) return 'Food chat';
    return clean.split(/\s+/).slice(0, 5).join(' ');
  }
}

let singleton = null;

export const getDeepSeekProvider = () => {
  if (!singleton) singleton = new DeepSeekProvider();
  return singleton;
};

export { DeepSeekProvider };
