import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import Restaurant from '../../../src/models/Restaurant.model.js';
import Menu from '../../../src/models/Menu.model.js';
import { clearDatasetCache, loadDataset } from '../../../src/services/dataset.service.js';
import { deriveRestaurantMetadata, normalizeMenuMetadata } from '../../../src/services/normalization.service.js';
import { resetRagIndexForTesting } from '../../../src/services/rag/ragIndex.service.js';
import { isMongoAvailable } from './testDb.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../../..');
const legacyFixturePath = path.join(backendRoot, 'src/testing/fixtures/forkcast-integration-fixtures.json');
const defaultRestaurantPath = path.join(backendRoot, 'original_data/restaurant.json');
const defaultMenuPath = path.join(backendRoot, 'original_data/menu.json');
const ragTempDir = path.join(backendRoot, '.vitest');

const readJson = async (filePath) => JSON.parse(await fs.readFile(filePath, 'utf8'));

const canRead = async (filePath) => {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
};

export const readFixturePayload = async () => {
  if (await canRead(legacyFixturePath)) {
    return readJson(legacyFixturePath);
  }

  const [restaurants, menus] = await Promise.all([
    readJson(defaultRestaurantPath),
    readJson(defaultMenuPath),
  ]);

  return { restaurants, menus };
};

const buildDatasetFromFixture = (payload) => {
  const restaurantById = new Map(payload.restaurants.map((restaurant) => [String(restaurant._id), restaurant]));

  const normalizedMenuItems = payload.menus.map((item) => {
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
      ...normalized,
    };
  });

  const menuByRestaurantId = new Map();
  normalizedMenuItems.forEach((item) => {
    const bucket = menuByRestaurantId.get(String(item.restaurantId)) || [];
    bucket.push(item);
    menuByRestaurantId.set(String(item.restaurantId), bucket);
  });

  const availableRestaurants = payload.restaurants.map((restaurant) => ({
    ...restaurant,
    ...deriveRestaurantMetadata(restaurant, menuByRestaurantId.get(String(restaurant._id)) || []),
  }));

  const restaurantLookup = new Map(availableRestaurants.map((restaurant) => [String(restaurant._id), restaurant]));
  const availableMenuItems = normalizedMenuItems.map((item) => {
    const restaurant = restaurantLookup.get(String(item.restaurantId));
    return {
      ...item,
      restaurantCuisineTypes: restaurant?.cuisineTypes ?? item.restaurantCuisineTypes,
      restaurantDerivedCuisineTypes: restaurant?.derivedCuisineTypes ?? item.restaurantDerivedCuisineTypes,
    };
  });

  const menuItemById = new Map(availableMenuItems.map((item) => [String(item.id), item]));
  const menuItemsByRestaurantId = new Map();
  availableMenuItems.forEach((item) => {
    const bucket = menuItemsByRestaurantId.get(String(item.restaurantId)) || [];
    bucket.push(item);
    menuItemsByRestaurantId.set(String(item.restaurantId), bucket);
  });

  return {
    fixtureSource: 'json-fallback',
    restaurantData: availableRestaurants,
    menuData: payload.menus,
    restaurantById: restaurantLookup,
    menuItemById,
    menuItemsByRestaurantId,
    availableRestaurants,
    availableMenuItems,
  };
};

export const seedIntegrationTestData = async () => {
  const payload = await readFixturePayload();
  await fs.rm(ragTempDir, { recursive: true, force: true });
  resetRagIndexForTesting();
  clearDatasetCache();

  if (!isMongoAvailable()) {
    return payload;
  }

  await Restaurant.deleteMany({});
  await Menu.deleteMany({});
  await Restaurant.insertMany(payload.restaurants, { ordered: true });
  await Menu.insertMany(payload.menus, { ordered: true });
  clearDatasetCache();
  return payload;
};

export const prepareSeededDataset = async () => {
  const payload = await seedIntegrationTestData();
  if (!isMongoAvailable()) {
    return buildDatasetFromFixture(payload);
  }
  return loadDataset();
};
