import { beforeAll, afterAll, describe, expect, it, vi } from 'vitest';
import { connectTestMongo, disconnectTestMongo } from './helpers/testDb.js';
import { prepareSeededDataset } from './helpers/testFixture.js';
import { getStructuredChatReply } from '../../src/services/forkcast-ai.service.js';
import { getDeepSeekProvider } from '../../src/services/ai/deepseekProvider.js';

let dataset;

const blankProvider = {
  hasCredentials: () => false,
  chatCompletion: async () => {
    throw new Error('blank provider should not be called');
  },
  generateTitle: async () => 'Test Title',
};

const buildDatasetWithJapaneseOptions = (baseDataset) => {
  const restaurant = {
    _id: 'japanese-test-restaurant',
    name: 'Campus Japanese',
    cuisineTypes: ['japanese'],
    derivedCuisineTypes: ['japanese'],
    derivedFoodTypes: ['sushi', 'bento'],
    supportsFood: true,
    supportsDrink: false,
    priceRange: 'medium',
    rating: 4.5,
    location: { googleMapsUrl: '#', address: 'Campus', distanceFromCampus: 5 },
  };
  const sushiItems = [
    ['sushi-1', 'Salmon Sashimi Box', 13.5],
    ['sushi-2', 'Teriyaki Salmon Don', 14.5],
    ['sushi-3', 'Chicken Bento Box', 12.5],
    ['sushi-4', 'Plain Udon', 10.5],
  ].map(([id, name, price]) => ({
    id,
    name,
    category: 'japanese',
    normalizedCategory: name.toLowerCase().includes('udon') ? 'noodles' : 'sushi',
    primaryDishType: name.toLowerCase().includes('udon') ? 'noodles' : 'sushi',
    dishTypes: name.toLowerCase().includes('udon') ? ['noodles'] : ['sushi'],
    cuisineTags: ['japanese'],
    proteinTags: name.toLowerCase().includes('salmon') ? ['seafood'] : [],
    isMainDish: true,
    isSide: false,
    isAddon: false,
    supportsFoodIntent: true,
    supportsDrinkIntent: false,
    price,
    rating: 4.5,
    restaurantId: restaurant._id,
    restaurantName: restaurant.name,
    restaurantCuisineTypes: ['japanese'],
    restaurantDerivedCuisineTypes: ['japanese'],
    restaurantPriceRange: 'medium',
    googleMapsUrl: '#',
    mapUrl: '#',
    address: 'Campus',
  }));
  const restaurantById = new Map(baseDataset.restaurantById || []);
  restaurantById.set(restaurant._id, restaurant);
  return {
    ...baseDataset,
    availableRestaurants: [...(baseDataset.availableRestaurants || []), restaurant],
    availableMenuItems: [...(baseDataset.availableMenuItems || []), ...sushiItems],
    restaurantById,
    menuItemById: new Map([...(baseDataset.menuItemById || []), ...sushiItems.map((item) => [item.id, item])]),
  };
};

const buildDatasetWithBurgerAndTeaOptions = (baseDataset) => {
  const burgerRestaurant = {
    _id: 'burger-test-restaurant',
    name: 'Campus Burgers',
    cuisineTypes: ['western'],
    derivedCuisineTypes: ['western'],
    derivedFoodTypes: ['burger'],
    supportsFood: true,
    supportsDrink: false,
    priceRange: 'medium',
    rating: 4.4,
    location: { googleMapsUrl: '#', address: 'Campus', distanceFromCampus: 3 },
  };
  const teaRestaurant = {
    _id: 'tea-test-restaurant',
    name: 'Campus Tea',
    cuisineTypes: ['cafe'],
    derivedCuisineTypes: ['cafe'],
    derivedFoodTypes: ['tea'],
    supportsFood: false,
    supportsDrink: true,
    priceRange: 'low',
    rating: 4.2,
    location: { googleMapsUrl: '#', address: 'Campus', distanceFromCampus: 2 },
  };
  const burgerItems = [
    ['burger-1', 'Crispy Chicken Burger', 8.99],
    ['burger-2', 'Classic Beef Burger', 9.5],
    ['burger-3', 'Spicy Fish Burger', 9.2],
    ['burger-4', 'Veggie Burger', 8.5],
    ['burger-5', 'Cheese Burger', 9.9],
  ].map(([id, name, price]) => ({
    id,
    name,
    category: 'burger',
    normalizedCategory: 'burger',
    primaryDishType: 'burger',
    dishTypes: ['burger'],
    cuisineTags: ['western'],
    proteinTags: name.toLowerCase().includes('chicken') ? ['chicken'] : [],
    isMainDish: true,
    isSide: false,
    isAddon: false,
    supportsFoodIntent: true,
    supportsDrinkIntent: false,
    price,
    rating: 4.4,
    restaurantId: burgerRestaurant._id,
    restaurantName: burgerRestaurant.name,
    restaurantCuisineTypes: ['western'],
    restaurantDerivedCuisineTypes: ['western'],
    restaurantPriceRange: 'medium',
    googleMapsUrl: '#',
    mapUrl: '#',
    address: 'Campus',
  }));
  const comboFoodItems = [
    ['combo-noodles-1', 'Campus Fried Noodles', 10.5, 'noodles'],
    ['combo-rice-1', 'Campus Fried Rice', 9.8, 'rice'],
  ].map(([id, name, price, type]) => ({
    id,
    name,
    category: type,
    normalizedCategory: type,
    primaryDishType: type,
    dishTypes: [type],
    cuisineTags: ['asian'],
    proteinTags: [],
    isMainDish: true,
    isSide: false,
    isAddon: false,
    supportsFoodIntent: true,
    supportsDrinkIntent: false,
    price,
    rating: 4.1,
    restaurantId: burgerRestaurant._id,
    restaurantName: burgerRestaurant.name,
    restaurantCuisineTypes: ['asian', 'western'],
    restaurantDerivedCuisineTypes: ['asian', 'western'],
    restaurantPriceRange: 'medium',
    googleMapsUrl: '#',
    mapUrl: '#',
    address: 'Campus',
  }));
  const teaItems = [
    {
      id: 'tea-1',
      name: 'Lemon Tea',
      category: 'tea',
      normalizedCategory: 'tea',
      primaryDishType: 'tea',
      dishTypes: ['tea'],
      cuisineTags: ['cafe'],
      proteinTags: [],
      isMainDish: false,
      isSide: false,
      isAddon: false,
      isDrink: true,
      supportsFoodIntent: false,
      supportsDrinkIntent: true,
      price: 4.5,
      rating: 4.2,
      restaurantId: teaRestaurant._id,
      restaurantName: teaRestaurant.name,
      restaurantCuisineTypes: ['cafe'],
      restaurantDerivedCuisineTypes: ['cafe'],
      restaurantPriceRange: 'low',
      googleMapsUrl: '#',
      mapUrl: '#',
      address: 'Campus',
    },
  ];
  const restaurantById = new Map(baseDataset.restaurantById || []);
  restaurantById.set(burgerRestaurant._id, burgerRestaurant);
  restaurantById.set(teaRestaurant._id, teaRestaurant);
  const addedItems = [...burgerItems, ...comboFoodItems, ...teaItems];

  return {
    ...baseDataset,
    availableRestaurants: [...(baseDataset.availableRestaurants || []), burgerRestaurant, teaRestaurant],
    availableMenuItems: [...(baseDataset.availableMenuItems || []), ...addedItems],
    restaurantById,
    menuItemById: new Map([...(baseDataset.menuItemById || []), ...addedItems.map((item) => [item.id, item])]),
  };
};

describe('Phase 5 - conversation behavior integration', () => {
  beforeAll(async () => {
    await connectTestMongo();
    dataset = await prepareSeededDataset();
  });

  afterAll(async () => {
    await disconnectTestMongo();
  });

  it('recommends from food intent even when budget is not provided', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'I want salad' }],
      providerOverride: blankProvider,
    });

    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.follow_up_question).toMatch(/budget|closer|lighter/i);
  });

  it('recommends directly when the user already gave enough detail', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'I want salad under 15' }],
      providerOverride: blankProvider,
    });

    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.follow_up_question).toBeNull();
  });

  it('turns a progressive drink refinement into a combo without asking again', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [
        { role: 'user', content: 'I want salad' },
        { role: 'assistant', content: 'I would start with a salad option.' },
        { role: 'user', content: 'with drink' },
      ],
      providerOverride: blankProvider,
    });

    expect(response.follow_up_question).toBeNull();
    expect(response.recommendations.length).toBe(1);
    expect(response.recommendations[0].recommendationType).toBe('combo');
    expect(response.recommendations[0].title.toLowerCase()).toContain('salad');
  });

  it('skips DeepSeek on clarification-only turns', async () => {
    const provider = getDeepSeekProvider();
    const spy = vi.spyOn(provider, 'chatCompletion');

    const response = await getStructuredChatReply({
      dataset,
      messages: [{ role: 'user', content: 'hi' }],
    });

    expect(spy).not.toHaveBeenCalled();
    expect(response.follow_up_question).toBeTruthy();
    spy.mockRestore();
  });

  it('does not carry previous food into a standalone drink request', async () => {
    const response = await getStructuredChatReply({
      dataset,
      messages: [
        { role: 'user', content: 'i want sushi' },
        { role: 'assistant', content: 'I found a Japanese-style option.' },
        { role: 'user', content: 'i want tea' },
      ],
      providerOverride: blankProvider,
    });

    expect(response.follow_up_question).toMatch(/budget|closer|lighter/i);
    expect(response.recommendations.length).toBeGreaterThan(0);
    expect(response.recommendations[0].title.toLowerCase()).toContain('tea');
  });

  it('honors a replacement food request and follow-up recommendation count', async () => {
    const response = await getStructuredChatReply({
      dataset: buildDatasetWithJapaneseOptions(dataset),
      messages: [
        { role: 'user', content: 'i dont want burger want sushi' },
        { role: 'assistant', content: 'I found Japanese-style options.' },
        { role: 'user', content: 'i only want 3 recommendation' },
      ],
      providerOverride: blankProvider,
    });

    expect(response.recommendations).toHaveLength(3);
    expect(response.recommendations.map((item) => item.title.toLowerCase()).join(' ')).not.toMatch(/burger/);
    expect(`${response.reply_text} ${response.recommendations.map((item) => item.reason).join(' ')}`.toLowerCase()).toMatch(/japanese|sushi|sashimi|closest/);
  });

  it('treats recommendation count changes as the current list size, not a combo request', async () => {
    const burgerDataset = buildDatasetWithBurgerAndTeaOptions(dataset);
    const firstResize = await getStructuredChatReply({
      dataset: burgerDataset,
      messages: [
        { role: 'user', content: 'i want tea' },
        { role: 'assistant', content: 'I found a tea option.' },
        { role: 'user', content: 'i want burger' },
        { role: 'assistant', content: 'I found burger options.' },
        { role: 'user', content: 'only 3 recommendation' },
      ],
      providerOverride: blankProvider,
    });

    expect(firstResize.recommendations).toHaveLength(3);
    expect(firstResize.recommendations.every((item) => item.recommendationType !== 'combo')).toBe(true);
    expect(firstResize.recommendations.map((item) => item.title.toLowerCase()).join(' ')).toMatch(/burger/);
    expect(firstResize.recommendations.map((item) => item.title.toLowerCase()).join(' ')).not.toMatch(/tea/);

    const restored = await getStructuredChatReply({
      dataset: burgerDataset,
      messages: [
        { role: 'user', content: 'i want tea' },
        { role: 'assistant', content: 'I found a tea option.' },
        { role: 'user', content: 'i want burger' },
        { role: 'assistant', content: 'I found burger options.' },
        { role: 'user', content: 'only 3 recommendation' },
        { role: 'assistant', content: 'Here are 3 burger options.' },
        { role: 'user', content: '5 recommendations' },
      ],
      providerOverride: blankProvider,
    });

    expect(restored.recommendations).toHaveLength(5);
    expect(restored.recommendations.every((item) => item.recommendationType !== 'combo')).toBe(true);
    expect(restored.recommendations.map((item) => item.title.toLowerCase()).join(' ')).toMatch(/burger/);
    expect(restored.recommendations.map((item) => item.title.toLowerCase()).join(' ')).not.toMatch(/tea/);
  });

  it('returns a requested multi-food combo instead of forcing a drink pairing', async () => {
    const response = await getStructuredChatReply({
      dataset: buildDatasetWithBurgerAndTeaOptions(dataset),
      messages: [{ role: 'user', content: 'burger noodles rice combo' }],
      providerOverride: blankProvider,
    });

    expect(response.follow_up_question).toBeNull();
    expect(response.recommendations).toHaveLength(1);
    expect(response.recommendations[0].recommendationType).toBe('combo');
    expect(response.recommendations[0].items).toHaveLength(3);
    expect(response.recommendations[0].title.toLowerCase()).toMatch(/burger/);
    expect(response.recommendations[0].title.toLowerCase()).toMatch(/noodles/);
    expect(response.recommendations[0].title.toLowerCase()).toMatch(/rice/);
    expect(response.recommendations[0].price_breakdown.items).toHaveLength(3);
  });

  it('returns a combo when the user only says combo', async () => {
    const response = await getStructuredChatReply({
      dataset: buildDatasetWithBurgerAndTeaOptions(dataset),
      messages: [{ role: 'user', content: 'combo' }],
      providerOverride: blankProvider,
    });

    expect(response.follow_up_question).toBeNull();
    expect(response.recommendations).toHaveLength(1);
    expect(response.recommendations[0].recommendationType).toBe('combo');
    expect(response.recommendations[0].items.length).toBeGreaterThanOrEqual(2);
  });
});
