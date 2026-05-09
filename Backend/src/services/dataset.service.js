import Restaurant from '../models/Restaurant.model.js';
import Menu from '../models/Menu.model.js';
import { deriveRestaurantMetadata, normalizeMenuMetadata } from './normalization.service.js';
import { attachMenuImage } from './menuImage.service.js';
import { attachMajorCategory } from './menuCategory.service.js';
import { attachOpeningStatus } from './openingHours.service.js';

const DATASET_CACHE_TTL_MS = 5 * 60 * 1000;

const RECOMMEND_OPEN_RESTAURANTS_ONLY =
  String(process.env.FORKCAST_RECOMMEND_OPEN_ONLY || 'true').toLowerCase() !== 'false';

let datasetCache = null;
let datasetCacheExpiresAt = 0;
let datasetCachePromise = null;

export const clearDatasetCache = () => {
  datasetCache = null;
  datasetCacheExpiresAt = 0;
  datasetCachePromise = null;
};

const buildDataset = async () => {
  const [restaurantData, menuData] = await Promise.all([
    Restaurant.find({ isAvailable: true }).lean(),
    Menu.find({ isAvailable: true }).lean(),
  ]);

  const restaurantsWithOpeningStatus = restaurantData.map((restaurant) =>
    attachOpeningStatus(restaurant)
  );

  const restaurantById = new Map(
    restaurantsWithOpeningStatus.map((restaurant) => [String(restaurant._id), restaurant])
  );

  const recommendableRestaurantIds = new Set(
    restaurantsWithOpeningStatus
      .filter((restaurant) => !RECOMMEND_OPEN_RESTAURANTS_ONLY || restaurant.isOpenNow === true)
      .map((restaurant) => String(restaurant._id))
  );

  const normalizedMenuItems = menuData
    .filter((item) => recommendableRestaurantIds.has(String(item.restaurantId)))
    .map((item) => {
    const restaurant = restaurantById.get(String(item.restaurantId));
    const normalized = normalizeMenuMetadata(item, restaurant || {});
    return {
      id: String(item._id),
      name: item.name,
      category: item.category,
      price: item.price,
      rating: item.rating,
      restaurantId: String(item.restaurantId),
      restaurantName: restaurant?.name ?? 'Unknown Restaurant',
      restaurantCuisineTypes: restaurant?.cuisineTypes ?? [],
      restaurantDerivedCuisineTypes: restaurant?.derivedCuisineTypes ?? [],
      restaurantPriceRange: restaurant?.priceRange ?? 'unknown',
      googleMapsUrl: restaurant?.location?.googleMapsUrl ?? null,
      mapUrl: restaurant?.location?.googleMapsUrl ?? null,
      address: restaurant?.location?.address ?? null,
      restaurantGeo: restaurant?.location?.geo ?? null,
      distanceFromCampus: restaurant?.location?.distanceFromCampus ?? null,
      openingHours: restaurant?.openingHours ?? [],
      openingStatus: restaurant?.openingStatus ?? null,
      isOpenNow: restaurant?.isOpenNow ?? false,
      opensTodayAt: restaurant?.opensTodayAt ?? null,
      closesTodayAt: restaurant?.closesTodayAt ?? null,
      minutesUntilClose: restaurant?.minutesUntilClose ?? null,
      ...normalized,
    };
  });

  const normalizedMenuByRestaurantId = new Map();
  normalizedMenuItems.forEach((item) => {
    const key = String(item.restaurantId);
    const bucket = normalizedMenuByRestaurantId.get(key) || [];
    bucket.push(item);
    normalizedMenuByRestaurantId.set(key, bucket);
  });

  const availableRestaurants = restaurantsWithOpeningStatus.map((restaurant) => {
    const normalizedMenus = normalizedMenuByRestaurantId.get(String(restaurant._id)) || [];
    const derived = deriveRestaurantMetadata(restaurant, normalizedMenus);
    return {
      ...restaurant,
      ...derived,
    };
  });

  const normalizedRestaurantById = new Map(
    availableRestaurants.map((restaurant) => [String(restaurant._id), restaurant])
  );

  const availableMenuItems = normalizedMenuItems.map((item) => {
    const restaurant = normalizedRestaurantById.get(String(item.restaurantId));
    return attachMajorCategory(attachMenuImage({
      ...item,
      restaurantCuisineTypes: restaurant?.cuisineTypes ?? item.restaurantCuisineTypes,
      restaurantDerivedCuisineTypes: restaurant?.derivedCuisineTypes ?? item.restaurantDerivedCuisineTypes,
      openingHours: restaurant?.openingHours ?? item.openingHours ?? [],
      openingStatus: restaurant?.openingStatus ?? item.openingStatus ?? null,
      isOpenNow: restaurant?.isOpenNow ?? item.isOpenNow ?? false,
      opensTodayAt: restaurant?.opensTodayAt ?? item.opensTodayAt ?? null,
      closesTodayAt: restaurant?.closesTodayAt ?? item.closesTodayAt ?? null,
      minutesUntilClose: restaurant?.minutesUntilClose ?? item.minutesUntilClose ?? null,
    }));
  });

  const menuItemById = new Map(availableMenuItems.map((item) => [String(item.id), item]));
  const menuItemsByRestaurantId = new Map();
  availableMenuItems.forEach((item) => {
    const key = String(item.restaurantId);
    const bucket = menuItemsByRestaurantId.get(key) || [];
    bucket.push(item);
    menuItemsByRestaurantId.set(key, bucket);
  });

  return {
    restaurantData: availableRestaurants,
    menuData,
    restaurantById: normalizedRestaurantById,
    menuItemById,
    menuItemsByRestaurantId,
    availableRestaurants,
    availableMenuItems,
  };
};

export const loadDataset = async ({ forceRefresh = false } = {}) => {
  const now = Date.now();

  if (!forceRefresh && datasetCache && now < datasetCacheExpiresAt) {
    return datasetCache;
  }

  if (!forceRefresh && datasetCachePromise) {
    return datasetCachePromise;
  }

  datasetCachePromise = buildDataset()
    .then((dataset) => {
      datasetCache = dataset;
      datasetCacheExpiresAt = Date.now() + DATASET_CACHE_TTL_MS;
      return dataset;
    })
    .finally(() => {
      datasetCachePromise = null;
    });

  return datasetCachePromise;
};

const countIntentSignals = [
  'how many',
  'count',
  'number of',
];

const restaurantIntentSignals = [
  'restaurant',
  'restaurants',
  'shop',
  'shops',
  'store',
  'stores',
];

const menuIntentSignals = [
  'menu',
  'menus',
  'dish',
  'dishes',
  'item',
  'items',
  'food',
  'foods',
  'drink',
  'drinks',
];

export const getLatestUserMessage = (messages = []) =>
  [...messages].reverse().find((message) => message.role === 'user')?.content ?? '';

export const detectDatasetCountIntent = (message = '') => {
  const normalized = String(message || '').toLowerCase();
  const wantsCount = countIntentSignals.some((signal) => normalized.includes(signal));

  if (!wantsCount) return null;
  if (restaurantIntentSignals.some((signal) => normalized.includes(signal))) return 'restaurant';
  if (menuIntentSignals.some((signal) => normalized.includes(signal))) return 'menu';

  return null;
};

export const buildDatasetCountReply = (dataset, intent) => {
  const restaurantCount = dataset?.availableRestaurants?.length ?? 0;
  const menuCount = dataset?.availableMenuItems?.length ?? 0;

  if (intent === 'restaurant') {
    return `I currently have ${restaurantCount} available restaurants in MongoDB for this request.`;
  }

  if (intent === 'menu') {
    return `I currently have ${menuCount} available menu items in MongoDB for this request.`;
  }

  return `I currently have ${restaurantCount} available restaurants and ${menuCount} available menu items in MongoDB for this request.`;
};
