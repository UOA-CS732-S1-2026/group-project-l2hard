/**
 * MongoDB data integrity tests for Forkcast recommendation data.
 *
 * These tests protect the database layer that the AI workflow depends on:
 * menu retrieval, restaurant joins, budget filtering, distance labels, map links,
 * and image-backed recommendation cards.
 */

import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import Menu from '../../src/models/Menu.model.js';
import Restaurant from '../../src/models/Restaurant.model.js';
import { loadDataset } from '../../src/services/dataset.service.js';
import {
  connectTestMongo,
  disconnectTestMongo,
  getLastMongoError,
  isMongoAvailable,
} from './helpers/testDb.js';
import { prepareSeededDataset } from './helpers/testFixture.js';

const SAMPLE_SIZE = 50;

const skipWhenMongoUnavailable = () => {
  if (isMongoAvailable()) return false;

  const error = getLastMongoError();
  console.warn(
    `[mongo-data-integrity] MongoDB is unavailable. Skipping MongoDB assertions.${
      error?.message ? ` Reason: ${error.message}` : ''
    }`
  );
  return true;
};

const expectNonEmptyString = (value) => {
  expect(typeof value).toBe('string');
  expect(value.trim().length).toBeGreaterThan(0);
};

describe('P0 - MongoDB data integrity', () => {
  beforeAll(async () => {
    await connectTestMongo();

    if (isMongoAvailable()) {
      await prepareSeededDataset();
    }
  });

  afterAll(async () => {
    await disconnectTestMongo();
  });

  it('loads menu items and restaurants from MongoDB', async () => {
    if (skipWhenMongoUnavailable()) return;

    const [menuCount, restaurantCount] = await Promise.all([
      Menu.countDocuments({ isAvailable: true }),
      Restaurant.countDocuments({ isAvailable: true }),
    ]);

    expect(menuCount).toBeGreaterThan(0);
    expect(restaurantCount).toBeGreaterThan(0);
  });

  it('menu items contain required recommendation fields', async () => {
    if (skipWhenMongoUnavailable()) return;

    const items = await Menu.find({ isAvailable: true }).limit(SAMPLE_SIZE).lean();

    expect(items.length).toBeGreaterThan(0);

    for (const item of items) {
      expect(item._id).toBeTruthy();
      expect(item.restaurantId).toBeTruthy();
      expectNonEmptyString(item.name);
      expectNonEmptyString(item.category);
      expect(typeof item.price).toBe('number');
      expect(Number.isFinite(item.price)).toBe(true);
      expect(item.price).toBeGreaterThan(0);
    }
  });

  it('menu items can be linked to valid restaurant records', async () => {
    if (skipWhenMongoUnavailable()) return;

    const items = await Menu.find({ isAvailable: true }).limit(SAMPLE_SIZE).lean();
    const restaurantIds = [...new Set(items.map((item) => String(item.restaurantId)))];
    const restaurants = await Restaurant.find({ _id: { $in: restaurantIds } }).lean();
    const restaurantIdSet = new Set(restaurants.map((restaurant) => String(restaurant._id)));

    expect(items.length).toBeGreaterThan(0);
    expect(restaurants.length).toBeGreaterThan(0);

    for (const item of items) {
      expect(restaurantIdSet.has(String(item.restaurantId))).toBe(true);
    }
  });

  it('restaurants contain valid location and map fields', async () => {
    if (skipWhenMongoUnavailable()) return;

    const restaurants = await Restaurant.find({ isAvailable: true }).limit(SAMPLE_SIZE).lean();

    expect(restaurants.length).toBeGreaterThan(0);

    for (const restaurant of restaurants) {
      expectNonEmptyString(restaurant.name);
      expectNonEmptyString(restaurant.location?.address);
      expectNonEmptyString(restaurant.location?.googleMapsUrl);
      expect(restaurant.location.googleMapsUrl).toMatch(/^https?:\/\//);
      expect(typeof restaurant.location?.distanceFromCampus).toBe('number');
      expect(restaurant.location.distanceFromCampus).toBeGreaterThanOrEqual(0);

      const coordinates = restaurant.location?.geo?.coordinates;
      expect(restaurant.location?.geo?.type).toBe('Point');
      expect(Array.isArray(coordinates)).toBe(true);
      expect(coordinates).toHaveLength(2);

      const [lng, lat] = coordinates;
      expect(typeof lng).toBe('number');
      expect(typeof lat).toBe('number');
      expect(lng).toBeGreaterThanOrEqual(-180);
      expect(lng).toBeLessThanOrEqual(180);
      expect(lat).toBeGreaterThanOrEqual(-90);
      expect(lat).toBeLessThanOrEqual(90);
    }
  });

  it('loaded dataset preserves menu, restaurant, image, and map fields used by recommendation cards', async () => {
    if (skipWhenMongoUnavailable()) return;

    const dataset = await loadDataset();
    const items = dataset.availableMenuItems.slice(0, SAMPLE_SIZE);

    expect(dataset.availableMenuItems.length).toBeGreaterThan(0);
    expect(dataset.availableRestaurants.length).toBeGreaterThan(0);
    expect(items.length).toBeGreaterThan(0);

    for (const item of items) {
      expectNonEmptyString(item.id);
      expectNonEmptyString(item.name);
      expectNonEmptyString(item.restaurantId);
      expectNonEmptyString(item.restaurantName);
      expect(typeof item.price).toBe('number');
      expect(item.price).toBeGreaterThan(0);
      expect(item.mapUrl || item.googleMapsUrl).toBeTruthy();
    }

    const imageBackedItems = dataset.availableMenuItems.filter(
      (item) => item.image_group_key && item.imageUrl
    );

    expect(imageBackedItems.length).toBeGreaterThan(0);

    for (const item of imageBackedItems.slice(0, SAMPLE_SIZE)) {
      expectNonEmptyString(item.image_group_key);
      expect(item.imageUrl).toBe(`/menu-images/${item.image_group_key}.png`);
    }
  });
});
