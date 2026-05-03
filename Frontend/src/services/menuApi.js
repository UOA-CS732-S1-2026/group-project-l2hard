import { apiRequest } from './apiClient.js';

export const getMenus = async ({ category, minPrice, maxPrice, isAvailable } = {}) => {
  const query = new URLSearchParams();
  if (category) query.set('category', category);
  if (minPrice !== undefined) query.set('minPrice', String(minPrice));
  if (maxPrice !== undefined) query.set('maxPrice', String(maxPrice));
  if (isAvailable !== undefined) query.set('isAvailable', String(isAvailable));

  return apiRequest(`/api/menus${query.toString() ? `?${query.toString()}` : ''}`);
};

export const searchMenus = async (keyword) => {
  const query = new URLSearchParams({ q: keyword });
  return apiRequest(`/api/menus/search/query?${query.toString()}`);
};

export const getHomepageOptions = async () => apiRequest('/api/menus/homepage/options');

export const getHomepageOffers = async ({ category, cuisine, budget, distance, userLocation } = {}) => {
  const query = new URLSearchParams();
  const selectedCategory = category || cuisine;

  if (selectedCategory) query.set('category', selectedCategory);
  if (budget !== undefined) query.set('budget', String(budget));
  if (distance !== undefined) query.set('distance', String(distance));
  if (Number.isFinite(Number(userLocation?.lat))) query.set('lat', String(userLocation.lat));
  if (Number.isFinite(Number(userLocation?.lng))) query.set('lng', String(userLocation.lng));

  return apiRequest(`/api/menus/homepage/offers?${query.toString()}`);
};
