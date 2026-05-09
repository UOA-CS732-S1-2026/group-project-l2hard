import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { deriveRestaurantMetadata, normalizeMenuMetadata } from './normalization.service.js';
import { attachMenuImage } from './menuImage.service.js';
import { attachMajorCategory } from './menuCategory.service.js';
import { attachOpeningStatus } from './openingHours.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultDataDir = path.resolve(__dirname, '../../original_data');

const RECOMMEND_OPEN_RESTAURANTS_ONLY =
  String(process.env.FORKCAST_RECOMMEND_OPEN_ONLY || 'true').toLowerCase() !== 'false';

const readJson = async (filePath) => JSON.parse(await fs.readFile(filePath, 'utf8'));

export const loadFileDataset = async ({
  menuPath = path.join(defaultDataDir, 'menu.json'),
  restaurantPath = path.join(defaultDataDir, 'restaurant.json'),
} = {}) => {
  const [menuData, restaurantData] = await Promise.all([
    readJson(menuPath),
    readJson(restaurantPath),
  ]);

  const availableRestaurantsRaw = restaurantData
    .filter((restaurant) => restaurant?.isAvailable !== false)
    .map((restaurant) => attachOpeningStatus(restaurant));

  const restaurantByIdRaw = new Map(
    availableRestaurantsRaw.map((restaurant) => [String(restaurant._id), restaurant])
  );

  const recommendableRestaurantIds = new Set(
    availableRestaurantsRaw
      .filter((restaurant) => !RECOMMEND_OPEN_RESTAURANTS_ONLY || restaurant.isOpenNow === true)
      .map((restaurant) => String(restaurant._id))
  );

  const normalizedMenuItems = menuData
    .filter((item) => item?.isAvailable !== false)
    .filter((item) => recommendableRestaurantIds.has(String(item.restaurantId)))
    .map((item) => {
      const restaurant = restaurantByIdRaw.get(String(item.restaurantId)) || {};
      const normalized = normalizeMenuMetadata(item, restaurant);

      return attachMajorCategory(attachMenuImage({
        id: String(item._id),
        _id: String(item._id),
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
        distance: item.distance ?? null,
        openingHours: restaurant?.openingHours ?? [],
        openingStatus: restaurant?.openingStatus ?? null,
        isOpenNow: restaurant?.isOpenNow ?? false,
        opensTodayAt: restaurant?.opensTodayAt ?? null,
        closesTodayAt: restaurant?.closesTodayAt ?? null,
      minutesUntilClose: restaurant?.minutesUntilClose ?? null,
        ...normalized,
      }));
    });

  const normalizedMenuByRestaurantId = new Map();
  normalizedMenuItems.forEach((item) => {
    const key = String(item.restaurantId);
    const bucket = normalizedMenuByRestaurantId.get(key) || [];
    bucket.push(item);
    normalizedMenuByRestaurantId.set(key, bucket);
  });

  const availableRestaurants = availableRestaurantsRaw.map((restaurant) => {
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
    return {
      ...item,
      restaurantCuisineTypes: restaurant?.cuisineTypes ?? item.restaurantCuisineTypes,
      restaurantDerivedCuisineTypes: restaurant?.derivedCuisineTypes ?? item.restaurantDerivedCuisineTypes,
      openingHours: restaurant?.openingHours ?? item.openingHours ?? [],
      openingStatus: restaurant?.openingStatus ?? item.openingStatus ?? null,
      isOpenNow: restaurant?.isOpenNow ?? item.isOpenNow ?? false,
      opensTodayAt: restaurant?.opensTodayAt ?? item.opensTodayAt ?? null,
      closesTodayAt: restaurant?.closesTodayAt ?? item.closesTodayAt ?? null,
      minutesUntilClose: restaurant?.minutesUntilClose ?? item.minutesUntilClose ?? null,
    };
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
    source: 'file',
    restaurantData: availableRestaurants,
    menuData,
    restaurantById: normalizedRestaurantById,
    menuItemById,
    menuItemsByRestaurantId,
    availableRestaurants,
    availableMenuItems,
  };
};
