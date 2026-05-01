import { expect, test } from '@playwright/test';

const mockRecommendationResponse = {
  reply_text: 'I found a light option that fits your budget.',
  follow_up_question: null,
  recommendations: [
    {
      menu_id: 'menu_caesar_salad',
      name: 'Caesar Salad',
      title: 'Caesar Salad',
      price: 12,
      reason: 'It matches your salad request and stays within your $15.00 budget.',
      restaurantName: 'Campus Salad Bar',
      restaurant_name: 'Campus Salad Bar',
      map_url: 'https://maps.app.goo.gl/test-map',
      imageUrl: '/food-card-background.jpg',
      recommendationType: 'single',
      distanceLabel: 'about 5 min walk',
    },
  ],
  aiMeta: { intent: 'food', actionType: 'RECOMMEND_FOOD', providerUsed: 'deterministic_fallback' },
};

const registerChatMocks = async (page) => {
  await page.route('**/api/ai/chat', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(mockRecommendationResponse),
    });
  });

  await page.route('**/api/ai/title', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ title: 'Salad under 15' }),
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

test.describe('Forkcast browser chat flow', () => {
  test.beforeEach(async ({ page }) => {
    await registerChatMocks(page);
    await openFreshChat(page);
  });

  test('lets a user enter a request and see a recommendation card', async ({ page }) => {
    await sendChatMessage(page, 'salad under 15');

    await expect(page.getByText('salad under 15')).toBeVisible();
    await expect(page.getByText('I found a light option that fits your budget.')).toBeVisible();
    await expect(page.getByText('Caesar Salad').first()).toBeVisible();
    await expect(page.getByText(/\$12\.00|\$12/).first()).toBeVisible();
    await expect(page.getByText(/Campus Salad Bar/).first()).toBeVisible();
  });

  test('exposes a usable map link from the recommendation card', async ({ page }) => {
    await sendChatMessage(page, 'salad under 15');

    const mapLink = page.locator('a[href*="maps.app.goo.gl/test-map"]').first();
    await expect(mapLink).toBeVisible();
    await expect(mapLink).toHaveAttribute('href', /maps\.app\.goo\.gl\/test-map/);
  });
});
