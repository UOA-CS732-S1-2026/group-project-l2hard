import { expect, test } from '@playwright/test';

const edgeCases = [
  'something light but not too expensive and maybe drink?',
  '想要 something cheap drink under 8',
  'i want chiken rice under 15',
];

const registerEdgeMocks = async (page) => {
  await page.route('**/api/ai/chat', async (route) => {
    const request = route.request().postDataJSON();
    const latestUserMessage = request?.messages?.at(-1)?.content || '';

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        reply_text: 'I can work with that request: ' + latestUserMessage.slice(0, 40),
        follow_up_question: null,
        recommendations: [],
        aiMeta: { intent: 'food', actionType: 'ASK_CLARIFICATION' },
      }),
    });
  });

  await page.route('**/api/ai/title', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ title: 'Edge input' }),
    });
  });
};

const openFreshChat = async (page) => {
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto('/chat');
};

const chatInput = (page) =>
  page
    .getByPlaceholder(/salad and lemon tea|reply with your food|food, drink|try:/i)
    .or(page.locator('input[type="text"]').last());

const sendChatMessage = async (page, text) => {
  const input = chatInput(page);
  await expect(input).toBeVisible();
  await input.fill(text);
  await input.press('Enter');
};

test.describe('Forkcast browser edge input flow', () => {
  test.beforeEach(async ({ page }) => {
    await registerEdgeMocks(page);
    await openFreshChat(page);
  });

  for (const input of edgeCases) {
    test('does not crash for ' + input, async ({ page }) => {
      await sendChatMessage(page, input);

      await expect(page.getByText(input)).toBeVisible();
      await expect(page.getByText(/I can work with that request/)).toBeVisible();
      await expect(page.locator('body')).not.toContainText('Cannot read properties');
      await expect(page.locator('body')).not.toContainText('Application error');
    });
  }
});
