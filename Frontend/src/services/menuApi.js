const parseJsonResponse = async (response) => {
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.msg || data?.message || 'Request failed');
  }

  return data;
};

export const getMenus = async ({
  category,
  minPrice,
  maxPrice,
  isAvailable,
} = {}) => {
  const query = new URLSearchParams();

  if (category) query.set('category', category);
  if (minPrice !== undefined) query.set('minPrice', String(minPrice));
  if (maxPrice !== undefined) query.set('maxPrice', String(maxPrice));
  if (isAvailable !== undefined) query.set('isAvailable', String(isAvailable));

  const url = query.toString() ? `/api/menus?${query.toString()}` : '/api/menus';

  const response = await fetch(url, {
    method: 'GET',
  });

  return parseJsonResponse(response);
};

export const searchMenus = async (keyword) => {
  const query = new URLSearchParams({
    q: keyword,
  });

  const response = await fetch(`/api/menus/search/query?${query.toString()}`, {
    method: 'GET',
  });

  return parseJsonResponse(response);
};
export const getHomepageOptions = async () => {
  const response = await fetch('/api/menus/homepage/options', {
    method: 'GET',
  });

  return parseJsonResponse(response);
};

export const getHomepageOffers = async ({
  category,
  cuisine,
  budget,
  distance,
  userLocation,
} = {}) => {
  const query = new URLSearchParams();
  const selectedCategory = category || cuisine;

  if (selectedCategory) query.set('category', selectedCategory);
  if (budget !== undefined) query.set('budget', String(budget));
  if (distance !== undefined) query.set('distance', String(distance));
  if (Number.isFinite(Number(userLocation?.lat))) query.set('lat', String(userLocation.lat));
  if (Number.isFinite(Number(userLocation?.lng))) query.set('lng', String(userLocation.lng));

  const response = await fetch(`/api/menus/homepage/offers?${query.toString()}`, {
    method: 'GET',
  });

  return parseJsonResponse(response);
};
