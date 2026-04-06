export class AIProvider {
  async chatCompletion() {
    throw new Error('chatCompletion() must be implemented by the provider');
  }

  async streamChatCompletion() {
    throw new Error('streamChatCompletion() must be implemented by the provider');
  }

  async generateTitle() {
    throw new Error('generateTitle() must be implemented by the provider');
  }
}

export const buildJsonInstruction = (schemaDescription) =>
  [
    'Return valid JSON only.',
    'Do not wrap the JSON in markdown fences.',
    schemaDescription,
  ].join('\n');
