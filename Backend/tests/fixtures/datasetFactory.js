import { resetRagIndexForTesting } from '../../src/services/rag/ragIndex.service.js';

const baseRestaurant = ({ id, name, mapUrl = 'https://maps.app.goo.gl/test-map', cuisineTypes = ['Campus'], distanceFromCampus = 0.4 } = {}) => ({
  _id: id,
  name,
  cuisineTypes,
  derivedCuisineTypes: cuisineTypes,
  derivedFoodTypes: ['food', 'drink'],
  supportsFood: true,
  supportsDrink: true,
  priceRange: '$',
  rating: 4.4,
  isAvailable: true,
  isCampusVendor: true,
  location: {
    address: '22 Princes Street, Auckland CBD',
    googleMapsUrl: mapUrl,
    distanceFromCampus,
    geo: { lat: -36.8485, lng: 174.7633 },
  },
});

const baseMenu = ({
  id,
  restaurantId,
  name,
  category,
  price,
  rating = 4.3,
  normalizedCategory = category,
  primaryDishType = 'main',
  dishTypes = [],
  proteinTags = [],
  cuisineTags = [],
  isMainDish = true,
  isSide = false,
  isAddon = false,
  supportsFoodIntent = true,
  supportsDrinkIntent = false,
  imageGroupKey = null,
} = {}) => ({
  id,
  _id: id,
  restaurantId,
  name,
  category,
  price,
  rating,
  isAvailable: true,
  normalizedCategory,
  primaryDishType,
  dishTypes,
  proteinTags,
  cuisineTags,
  mealTags: [],
  isMainDish,
  isSide,
  isAddon,
  supportsFoodIntent,
  supportsDrinkIntent,
  image_group_key: imageGroupKey,
  imageGroupKey,
});

export const createDataset = ({ restaurants = [], menus = [] } = {}) => {
  resetRagIndexForTesting();

  const availableRestaurants = restaurants;
  const restaurantById = new Map(restaurants.map((restaurant) => [String(restaurant._id), restaurant]));
  const availableMenuItems = menus.map((menu) => {
    const restaurant = restaurantById.get(String(menu.restaurantId));
    return {
      ...menu,
      id: String(menu.id || menu._id),
      restaurantId: String(menu.restaurantId),
      restaurantName: restaurant?.name || 'Unknown Restaurant',
      restaurantCuisineTypes: restaurant?.cuisineTypes || [],
      restaurantDerivedCuisineTypes: restaurant?.derivedCuisineTypes || [],
      restaurantPriceRange: restaurant?.priceRange || 'unknown',
      googleMapsUrl: restaurant?.location?.googleMapsUrl || null,
      mapUrl: restaurant?.location?.googleMapsUrl || null,
      address: restaurant?.location?.address || null,
      restaurantGeo: restaurant?.location?.geo || null,
      distanceFromCampus: restaurant?.location?.distanceFromCampus ?? null,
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
    restaurantData: availableRestaurants,
    menuData: menus,
    restaurantById,
    menuItemById,
    menuItemsByRestaurantId,
    availableRestaurants,
    availableMenuItems,
  };
};

export const createValidSmallDataset = () => {
  const restaurants = [
    baseRestaurant({ id: 'restaurant_salad_bar', name: 'Campus Salad Bar', cuisineTypes: ['Western'] }),
    baseRestaurant({ id: 'restaurant_drink_stop', name: 'Campus Drink Stop', cuisineTypes: ['Drinks'] }),
  ];

  const menus = [
    baseMenu({
      id: 'menu_caesar_salad',
      restaurantId: 'restaurant_salad_bar',
      name: 'Caesar Salad',
      category: 'Salad',
      normalizedCategory: 'salad',
      primaryDishType: 'salad',
      dishTypes: ['salad'],
      price: 12,
      cuisineTags: ['western'],
      imageGroupKey: 'caesar_salad',
    }),
    baseMenu({
      id: 'menu_chicken_rice',
      restaurantId: 'restaurant_salad_bar',
      name: 'Chicken Rice Bowl',
      category: 'Rice',
      normalizedCategory: 'rice',
      primaryDishType: 'rice',
      dishTypes: ['rice', 'bowl'],
      proteinTags: ['chicken'],
      price: 14,
      cuisineTags: ['asian'],
      imageGroupKey: 'chicken_rice_bowl',
    }),
    baseMenu({
      id: 'menu_lemon_tea',
      restaurantId: 'restaurant_drink_stop',
      name: 'Lemon Tea',
      category: 'Drink',
      normalizedCategory: 'drink',
      primaryDishType: 'tea',
      dishTypes: ['tea', 'drink'],
      price: 5,
      isMainDish: false,
      supportsFoodIntent: false,
      supportsDrinkIntent: true,
      imageGroupKey: 'lemon_tea',
    }),
    baseMenu({
      id: 'menu_bubble_tea',
      restaurantId: 'restaurant_drink_stop',
      name: 'Bubble Tea',
      category: 'Drink',
      normalizedCategory: 'drink',
      primaryDishType: 'bubble_tea',
      dishTypes: ['bubble tea', 'tea', 'drink'],
      price: 7,
      isMainDish: false,
      supportsFoodIntent: false,
      supportsDrinkIntent: true,
      imageGroupKey: 'bubble_tea',
    }),
  ];

  return createDataset({ restaurants, menus });
};

export const createEmptyDataset = () => createDataset({ restaurants: [], menus: [] });

export const createTinyDataset = () => createDataset({
  restaurants: [baseRestaurant({ id: 'restaurant_tiny', name: 'Tiny Campus Cafe' })],
  menus: [baseMenu({ id: 'menu_tiny_salad', restaurantId: 'restaurant_tiny', name: 'Tiny Salad', category: 'Salad', normalizedCategory: 'salad', primaryDishType: 'salad', dishTypes: ['salad'], price: 9 })],
});

export const createDuplicateMenuDataset = () => createDataset({
  restaurants: [baseRestaurant({ id: 'restaurant_duplicate', name: 'Duplicate Test Kitchen' })],
  menus: [
    baseMenu({ id: 'menu_duplicate_1', restaurantId: 'restaurant_duplicate', name: 'Chicken Rice Bowl', category: 'Rice', normalizedCategory: 'rice', primaryDishType: 'rice', dishTypes: ['rice', 'bowl'], proteinTags: ['chicken'], price: 12 }),
    baseMenu({ id: 'menu_duplicate_2', restaurantId: 'restaurant_duplicate', name: 'Chicken Rice Bowl', category: 'Rice', normalizedCategory: 'rice', primaryDishType: 'rice', dishTypes: ['rice', 'bowl'], proteinTags: ['chicken'], price: 12 }),
  ],
});

export const createInvalidPriceDataset = () => createDataset({
  restaurants: [baseRestaurant({ id: 'restaurant_invalid_price', name: 'Invalid Price Cafe' })],
  menus: [
    baseMenu({ id: 'menu_invalid_null', restaurantId: 'restaurant_invalid_price', name: 'Mystery Salad', category: 'Salad', normalizedCategory: 'salad', primaryDishType: 'salad', dishTypes: ['salad'], price: null }),
    baseMenu({ id: 'menu_invalid_string', restaurantId: 'restaurant_invalid_price', name: 'String Price Rice', category: 'Rice', normalizedCategory: 'rice', primaryDishType: 'rice', dishTypes: ['rice'], price: '12.50' }),
    baseMenu({ id: 'menu_invalid_negative', restaurantId: 'restaurant_invalid_price', name: 'Negative Price Tea', category: 'Drink', normalizedCategory: 'drink', primaryDishType: 'tea', dishTypes: ['tea', 'drink'], price: -5, isMainDish: false, supportsFoodIntent: false, supportsDrinkIntent: true }),
  ],
});

export const createMissingRestaurantDataset = () => createDataset({
  restaurants: [],
  menus: [baseMenu({ id: 'menu_orphan_salad', restaurantId: 'restaurant_missing', name: 'Orphan Salad', category: 'Salad', normalizedCategory: 'salad', primaryDishType: 'salad', dishTypes: ['salad'], price: 10 })],
});

export const createMissingMapDataset = () => createDataset({
  restaurants: [baseRestaurant({ id: 'restaurant_no_map', name: 'No Map Cafe', mapUrl: null })],
  menus: [baseMenu({ id: 'menu_no_map_salad', restaurantId: 'restaurant_no_map', name: 'No Map Salad', category: 'Salad', normalizedCategory: 'salad', primaryDishType: 'salad', dishTypes: ['salad'], price: 11 })],
});
