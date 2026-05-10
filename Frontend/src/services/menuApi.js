import { apiRequest } from './apiClient.js';

const buildQuery = (params = {}) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });

  const value = query.toString();
  return value ? `?${value}` : '';
};

export const getMenus = ({ category, minPrice, maxPrice, isAvailable } = {}) =>
  apiRequest(`/api/menus${buildQuery({ category, minPrice, maxPrice, isAvailable })}`);

export const searchMenus = (keyword) =>
  apiRequest(`/api/menus/search/query${buildQuery({ q: keyword })}`);

export const getHomepageOptions = ({
  minBudget,
  maxBudget,
  distance,
  userLocation,
} = {}) =>
  apiRequest(
    `/api/menus/homepage/options${buildQuery({
      minBudget,
      maxBudget,
      distance,
      lat: Number.isFinite(Number(userLocation?.lat)) ? userLocation.lat : undefined,
      lng: Number.isFinite(Number(userLocation?.lng)) ? userLocation.lng : undefined,
    })}`,
    { auth: true }
  );

export const getHomepageOffers = ({
  category,
  cuisine,
  budget,
  minBudget,
  maxBudget,
  distance,
  userLocation,
  excludeIds,
  refreshSeed,
} = {}) => {
  const selectedCategory = category || cuisine;

  return apiRequest(
    `/api/menus/homepage/offers${buildQuery({
      category: selectedCategory,
      budget,
      minBudget,
      maxBudget,
      distance,
      lat: Number.isFinite(Number(userLocation?.lat)) ? userLocation.lat : undefined,
      lng: Number.isFinite(Number(userLocation?.lng)) ? userLocation.lng : undefined,
      excludeIds: Array.isArray(excludeIds) && excludeIds.length ? excludeIds.join(',') : undefined,
      refreshSeed,
    })}`,
    { auth: true }
  );
};
