import Restaurant from '../../../src/models/Restaurant.model.js';
import Menu from '../../../src/models/Menu.model.js';
import User from '../../../src/models/User.model.js';

export const buildRestaurantPayload = (overrides = {}) => ({
  name: 'Test Sushi House',
  location: {
    address: '1 Test Street',
    geo: {
      type: 'Point',
      coordinates: [174.7633, -36.8485],
    },
    distanceFromCampus: 0.5,
    googleMapsUrl: 'https://maps.google.com/test',
  },
  cuisineTypes: ['japanese', 'asian'],
  priceRange: 'low',
  rating: 4.5,
  isCampusVendor: true,
  isAvailable: true,
  ...overrides,
});

export const createTestRestaurant = async (overrides = {}) => {
  return Restaurant.create(buildRestaurantPayload(overrides));
};

export const buildMenuPayload = (restaurantId, overrides = {}) => ({
  restaurantId,
  name: 'Chicken Sushi',
  category: 'sushi',
  price: 12,
  rating: 4.2,
  isAvailable: true,
  ...overrides,
});

export const createTestMenu = async (restaurantId, overrides = {}) => {
  return Menu.create(buildMenuPayload(restaurantId, overrides));
};

export const createTestUser = async (overrides = {}) => {
  return User.create({
    username: 'testuser',
    email: 'test@example.com',
    password: 'password123',
    role: 'user',
    ...overrides,
  });
};
