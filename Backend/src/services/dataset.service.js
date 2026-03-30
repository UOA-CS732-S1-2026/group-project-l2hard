import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.resolve(__dirname, '../data');
const restaurantDataPath = path.join(dataDir, 'restaurant.json');
const menuDataPath = path.join(dataDir, 'menu.json');

const budgetSignals = {
  low: ['cheap', 'budget', 'affordable', 'low', 'under', 'student', 'value'],
  medium: ['medium', 'balanced'],
  high: ['premium', 'expensive', 'fancy', 'high']
};

const drinkSignals = ['drink', 'tea', 'bubble', 'smoothie', 'juice', 'boba'];
const foodSignals = ['food', 'meal', 'eat', 'lunch', 'dinner', 'hungry', 'main', 'bento', 'pasta', 'pizza', 'dumpling', 'chicken'];

const countIntentSignals = ['how many', 'number of', '幾間', '幾家', '幾個', '多少間', '多少家', '多少個'];
const restaurantIntentSignals = ['restaurant', 'restaurants', 'shop', 'shops', 'store', 'stores', 'vendor', 'vendors', '店', '餐廳'];
const menuIntentSignals = ['menu', 'menus', 'dish', 'dishes', 'item', 'items', 'meal', 'meals', '餐點', '菜單'];

export const loadDataset = () => {
  const restaurantData = JSON.parse(fs.readFileSync(restaurantDataPath, 'utf-8'));
  const menuData = JSON.parse(fs.readFileSync(menuDataPath, 'utf-8'));
  const restaurantById = new Map(restaurantData.map((restaurant) => [restaurant._id, restaurant]));
  const availableRestaurants = restaurantData.filter((restaurant) => restaurant.isAvailable);
  const availableMenuItems = menuData
    .filter((item) => item.isAvailable)
    .map((item) => {
      const restaurant = restaurantById.get(item.restaurantId);

      return {
        id: item._id,
        name: item.name,
        category: item.category,
        price: item.price,
        rating: item.rating,
        restaurantId: item.restaurantId,
        restaurantName: restaurant?.name ?? 'Unknown Restaurant',
        restaurantCuisineTypes: restaurant?.cuisineTypes ?? [],
        restaurantPriceRange: restaurant?.priceRange ?? 'unknown',
        googleMapsUrl: restaurant?.location?.googleMapsUrl ?? null,
        address: restaurant?.location?.address ?? null,
      };
    });

  return {
    restaurantData,
    menuData,
    availableRestaurants,
    availableMenuItems,
  };
};

const formatRestaurantSummary = (restaurant) => {
  const cuisines = restaurant.cuisineTypes?.length ? restaurant.cuisineTypes.join(', ') : 'not specified';
  const mapText = restaurant.location?.googleMapsUrl ? `Map: ${restaurant.location.googleMapsUrl}` : 'Map: unavailable';

  return [
    `- ${restaurant.name}`,
    `  id: ${restaurant._id}`,
    `  cuisines: ${cuisines}`,
    `  price range: ${restaurant.priceRange ?? 'unknown'}`,
    `  rating: ${restaurant.rating ?? 'unknown'}`,
    `  address: ${restaurant.location?.address ?? 'unknown'}`,
    `  ${mapText}`
  ].join('\n');
};

const formatMenuItemSummary = (item) => {
  const cuisines = item.restaurantCuisineTypes.length ? item.restaurantCuisineTypes.join(', ') : 'not specified';

  return [
    `- ${item.name}`,
    `  category: ${item.category ?? 'unknown'}`,
    `  price: $${item.price}`,
    `  rating: ${item.rating ?? 'unknown'}`,
    `  restaurant: ${item.restaurantName}`,
    `  restaurant cuisines: ${cuisines}`,
    `  map: ${item.googleMapsUrl ?? 'unavailable'}`
  ].join('\n');
};

const tokenize = (value = '') =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

const detectPreferredPriceRange = (tokens) => {
  if (budgetSignals.low.some((signal) => tokens.has(signal))) return 'low';
  if (budgetSignals.medium.some((signal) => tokens.has(signal))) return 'medium';
  if (budgetSignals.high.some((signal) => tokens.has(signal))) return 'high';
  return null;
};

const detectIntent = (tokens) => {
  const wantsDrink = drinkSignals.some((signal) => tokens.has(signal));
  const wantsFood = foodSignals.some((signal) => tokens.has(signal));

  if (wantsDrink && !wantsFood) return 'drink';
  if (wantsFood && !wantsDrink) return 'food';
  return 'either';
};

const scoreMenuItem = (item, queryTokens, preferredPriceRange, intent) => {
  if (queryTokens.size === 0) {
    return item.rating * 10 - item.price;
  }

  const nameTokens = tokenize(item.name);
  const categoryTokens = tokenize(item.category);
  const restaurantTokens = tokenize(item.restaurantName);
  const cuisineTokens = tokenize(item.restaurantCuisineTypes.join(' '));
  const matchedTokens = [...queryTokens].filter((token) =>
    nameTokens.includes(token) ||
    categoryTokens.includes(token) ||
    restaurantTokens.includes(token) ||
    cuisineTokens.includes(token)
  );

  let score = 0;

  score += matchedTokens.length * 12;

  if (matchedTokens.some((token) => nameTokens.includes(token))) score += 10;
  if (matchedTokens.some((token) => categoryTokens.includes(token))) score += 6;
  if (matchedTokens.some((token) => cuisineTokens.includes(token))) score += 5;
  if (matchedTokens.some((token) => restaurantTokens.includes(token))) score += 3;

  if (preferredPriceRange && item.restaurantPriceRange === preferredPriceRange) score += 8;
  if (preferredPriceRange === 'low') score += Math.max(0, 12 - item.price);
  if (preferredPriceRange === 'medium') score += Math.max(0, 18 - Math.abs(item.price - 12));

  const isDrink = item.restaurantCuisineTypes.includes('drink') || categoryTokens.includes('drink') || categoryTokens.includes('tea');
  if (intent === 'drink' && isDrink) score += 10;
  if (intent === 'food' && !isDrink) score += 10;
  if (intent === 'drink' && !isDrink) score -= 4;
  if (intent === 'food' && isDrink) score -= 4;

  score += (item.rating ?? 0) * 2;
  score -= item.price / 8;

  return score;
};

const rankMenuItems = (dataset, latestUserMessage = '') => {
  const queryTokens = new Set(tokenize(latestUserMessage));
  const preferredPriceRange = detectPreferredPriceRange(queryTokens);
  const intent = detectIntent(queryTokens);

  return dataset.availableMenuItems
    .map((item) => ({
      ...item,
      matchScore: scoreMenuItem(item, queryTokens, preferredPriceRange, intent),
    }))
    .sort((a, b) => {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      if ((b.rating ?? 0) !== (a.rating ?? 0)) return (b.rating ?? 0) - (a.rating ?? 0);
      return a.price - b.price;
    });
};

const formatRecommendedCandidate = (item, rank) => [
  `${rank}. ${item.name}`,
  `   restaurant: ${item.restaurantName}`,
  `   category: ${item.category ?? 'unknown'}`,
  `   price: $${item.price}`,
  `   score: ${item.matchScore.toFixed(2)}`,
  `   map: ${item.googleMapsUrl ?? 'unavailable'}`
].join('\n');

export const buildDatasetContext = (dataset, messages = []) => {
  const latestUserMessage = getLatestUserMessage(messages);
  const queryTokens = new Set(tokenize(latestUserMessage));
  const rankedMenuItems = rankMenuItems(dataset, latestUserMessage);
  const topCandidates = rankedMenuItems.slice(0, 6);

  const matchedMenuItems = queryTokens.size === 0
    ? []
    : rankedMenuItems.filter((item) => {
        const haystack = tokenize([
          item.name,
          item.category,
          item.restaurantName,
          item.restaurantCuisineTypes.join(' ')
        ].join(' '));

        return haystack.some((token) => queryTokens.has(token));
      });

  const matchedRestaurantIds = new Set(matchedMenuItems.map((item) => item.restaurantId));
  const matchedRestaurants = dataset.availableRestaurants.filter((restaurant) => matchedRestaurantIds.has(restaurant._id));
  const relevantMenuItems = matchedMenuItems.length > 0 ? matchedMenuItems : dataset.availableMenuItems;
  const relevantRestaurants = matchedRestaurants.length > 0 ? matchedRestaurants : dataset.availableRestaurants;

  return [
    'Dataset context for this request:',
    '',
    `Latest user request: ${latestUserMessage || 'N/A'}`,
    '',
    'Highest-confidence menu candidates for this request:',
    topCandidates.map((item, index) => formatRecommendedCandidate(item, index + 1)).join('\n'),
    '',
    'Available restaurants:',
    relevantRestaurants.map(formatRestaurantSummary).join('\n'),
    '',
    'Available menu items:',
    relevantMenuItems.map(formatMenuItemSummary).join('\n'),
    '',
    `Full dataset counts: ${dataset.availableRestaurants.length} restaurants, ${dataset.availableMenuItems.length} menu items.`,
    'Prefer the highest-confidence candidates above unless the conversation context clearly rules them out.',
    matchedMenuItems.length > 0
      ? `Matched menu items for the latest request: ${matchedMenuItems.length}.`
      : 'No direct keyword matches found, so the full available dataset is provided above.'
  ].join('\n');
};

export const getLatestUserMessage = (messages = []) =>
  [...messages].reverse().find((message) => message.role === 'user')?.content ?? '';

export const detectDatasetCountIntent = (message = '') => {
  const normalized = message.toLowerCase();
  const wantsCount = countIntentSignals.some((signal) => normalized.includes(signal));

  if (!wantsCount) return null;
  if (restaurantIntentSignals.some((signal) => normalized.includes(signal))) return 'restaurant';
  if (menuIntentSignals.some((signal) => normalized.includes(signal))) return 'menu';

  return 'dataset';
};

export const buildDatasetCountReply = (dataset, intent) => {
  const restaurantCount = dataset.availableRestaurants.length;
  const menuCount = dataset.availableMenuItems.length;

  if (intent === 'restaurant') {
    return `I currently have ${restaurantCount} available restaurants in the dataset. This count is read directly from \`restaurant.json\` for this request.`;
  }

  if (intent === 'menu') {
    return `I currently have ${menuCount} available menu items in the dataset. This count is read directly from \`menu.json\` for this request.`;
  }

  return `I currently have ${restaurantCount} available restaurants and ${menuCount} available menu items in the dataset. These counts are read directly from \`restaurant.json\` and \`menu.json\` for this request.`;
};
