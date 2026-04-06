const normalizeText = (value = '') =>
  String(value || '')
    .replace(/\s+/g, ' ')
    .trim();

const buildRestaurantContent = (restaurant) =>
  [
    restaurant.name,
    `Cuisine: ${(restaurant.cuisineTypes || []).join(', ') || 'unknown'}`,
    `Price range: ${restaurant.priceRange || 'unknown'}`,
    `Rating: ${restaurant.rating ?? 'unknown'}`,
    `Address: ${restaurant.location?.address || 'unknown'}`,
    `Distance from campus: ${restaurant.location?.distanceFromCampus ?? 'unknown'}`,
    restaurant.isCampusVendor ? 'Campus vendor' : 'Off-campus vendor',
  ]
    .map(normalizeText)
    .filter(Boolean)
    .join('. ');

const buildMenuContent = (menuItem, restaurant) =>
  [
    menuItem.name,
    `Category: ${menuItem.category || 'unknown'}`,
    `Restaurant: ${restaurant?.name || 'Unknown Restaurant'}`,
    `Cuisine: ${(restaurant?.cuisineTypes || []).join(', ') || 'unknown'}`,
    `Price: ${menuItem.price ?? 'unknown'}`,
    `Rating: ${menuItem.rating ?? 'unknown'}`,
    `Price range: ${restaurant?.priceRange || 'unknown'}`,
    `Address: ${restaurant?.location?.address || 'unknown'}`,
  ]
    .map(normalizeText)
    .filter(Boolean)
    .join('. ');

export const buildRestaurantDocuments = (dataset = {}) =>
  (dataset.availableRestaurants || []).map((restaurant) => ({
    id: `restaurant:${String(restaurant._id)}`,
    type: 'restaurant',
    entityId: String(restaurant._id),
    content: buildRestaurantContent(restaurant),
    metadata: {
      restaurantId: String(restaurant._id),
      restaurantName: restaurant.name,
      cuisineTypes: restaurant.cuisineTypes || [],
      priceRange: restaurant.priceRange || 'unknown',
      rating: restaurant.rating ?? null,
      googleMapsUrl: restaurant.location?.googleMapsUrl || null,
      address: restaurant.location?.address || null,
    },
    descriptiveFields: {
      title: restaurant.name,
      subtitle: restaurant.location?.address || '',
      cuisineTypes: restaurant.cuisineTypes || [],
    },
    source: restaurant,
  }));

export const buildMenuItemDocuments = (dataset = {}) =>
  (dataset.availableMenuItems || []).map((menuItem) => ({
    id: `menu:${menuItem.id}`,
    type: 'menu_item',
    entityId: menuItem.id,
    content: buildMenuContent(menuItem, dataset.restaurantById?.get(menuItem.restaurantId)),
    metadata: {
      menuId: menuItem.id,
      menuName: menuItem.name,
      restaurantId: menuItem.restaurantId,
      restaurantName: menuItem.restaurantName,
      category: menuItem.category || 'unknown',
      cuisineTypes: menuItem.restaurantCuisineTypes || [],
      price: menuItem.price ?? null,
      priceRange: menuItem.restaurantPriceRange || 'unknown',
      rating: menuItem.rating ?? null,
      googleMapsUrl: menuItem.googleMapsUrl || null,
      address: menuItem.address || null,
    },
    descriptiveFields: {
      title: menuItem.name,
      subtitle: menuItem.restaurantName,
      category: menuItem.category || 'unknown',
    },
    source: menuItem,
  }));

export const buildRagDocuments = (dataset = {}) => ({
  restaurantDocuments: buildRestaurantDocuments(dataset),
  menuItemDocuments: buildMenuItemDocuments(dataset),
});
