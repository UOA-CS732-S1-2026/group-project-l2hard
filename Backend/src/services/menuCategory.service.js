/**
 * This file maps raw menu metadata into stable product-level major categories.
 * Keep the list under 10 categories so homepage filters stay usable.
 */

export const MAJOR_CATEGORY_DEFINITIONS = [
  {
    id: 'noodles',
    label: 'Noodles',
    icon: '🍜',
    match: ['noodle', 'noodles', 'ramen', 'udon', 'pho', 'vermicelli', 'pasta', 'spaghetti'],
  },
  {
    id: 'rice',
    label: 'Rice',
    icon: '🍚',
    match: ['rice', 'fried rice', 'rice bowl', 'donburi', 'bibimbap', 'curry rice', 'don'],
  },
  {
    id: 'drinks',
    label: 'Drinks',
    icon: '🧋',
    match: ['drink', 'drinks', 'tea', 'milk tea', 'bubble tea', 'coffee', 'smoothie', 'frappe', 'juice', 'latte', 'americano', 'mocha'],
  },
  {
    id: 'chicken_fried',
    label: 'Chicken & Fried',
    icon: '🍗',
    match: ['fried chicken', 'chicken wing', 'wings', 'nuggets', 'karaage', 'crispy chicken', 'popcorn chicken', 'chips', 'fries'],
  },
  {
    id: 'burger_wrap',
    label: 'Burgers & Wraps',
    icon: '🍔',
    match: ['burger', 'sandwich', 'wrap', 'burrito', 'toastie', 'bagel', 'pita'],
  },
  {
    id: 'dumpling_bun',
    label: 'Dumplings & Buns',
    icon: '🥟',
    match: ['dumpling', 'dumplings', 'gyoza', 'bao', 'bun', 'buns'],
  },
  {
    id: 'bento_set',
    label: 'Bento & Sets',
    icon: '🍱',
    match: ['bento', 'box', 'set meal', 'set', 'combo'],
  },
  {
    id: 'salad_healthy',
    label: 'Salad & Healthy',
    icon: '🥗',
    match: ['salad', 'healthy bowl', 'poke bowl', 'greens'],
  },
  {
    id: 'dessert_snack',
    label: 'Dessert & Snacks',
    icon: '🍰',
    match: ['dessert', 'cake', 'waffle', 'cookie', 'ice cream', 'pudding', 'snack', 'mochi', 'croissant'],
  },
  {
    id: 'soup_hotpot',
    label: 'Soup & Hotpot',
    icon: '🍲',
    match: ['soup', 'hotpot', 'stew', 'jigae'],
  },
];

const normalize = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[_-]/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const getMenuCategoryText = (menuItem = {}) =>
  [
    menuItem.name,
    menuItem.category,
    menuItem.normalizedCategory,
    menuItem.primaryDishType,
    ...(Array.isArray(menuItem.dishTypes) ? menuItem.dishTypes : []),
    ...(Array.isArray(menuItem.proteinTags) ? menuItem.proteinTags : []),
    ...(Array.isArray(menuItem.cuisineTags) ? menuItem.cuisineTags : []),
    ...(Array.isArray(menuItem.mealTags) ? menuItem.mealTags : []),
  ]
    .filter(Boolean)
    .map(normalize)
    .join(' ');

export const resolveMajorCategoryDefinition = (menuItem = {}) => {
  const text = getMenuCategoryText(menuItem);

  if (!text) return null;

  return MAJOR_CATEGORY_DEFINITIONS.find((definition) =>
    definition.match.some((term) => text.includes(normalize(term)))
  ) || null;
};

export const resolveMajorCategoryId = (menuItem = {}) =>
  resolveMajorCategoryDefinition(menuItem)?.id || 'dessert_snack';

export const attachMajorCategory = (menuItem = {}) => {
  const definition = resolveMajorCategoryDefinition(menuItem) || MAJOR_CATEGORY_DEFINITIONS.find((item) => item.id === 'dessert_snack');

  return {
    ...menuItem,
    majorCategory: definition.id,
    majorCategoryLabel: definition.label,
    majorCategoryIcon: definition.icon,
  };
};

export const getMajorCategoryDefinition = (categoryId) =>
  MAJOR_CATEGORY_DEFINITIONS.find((definition) => definition.id === categoryId) || null;
