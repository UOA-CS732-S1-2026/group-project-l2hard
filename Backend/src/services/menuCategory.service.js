/**
 * This file maps raw menu metadata into stable homepage categories.
 * The source of truth is the generated image group list first, because the
 * homepage cards use image_group_key based image names.
 */

import { MENU_IMAGE_GROUPS } from '../data/menuImageGroups.js';
import { resolveMenuImageKey, normalizeMenuImageName } from './menuImage.service.js';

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
    match: ['bento', 'box', 'set meal', 'meal set', 'gozen'],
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

const DEFAULT_CATEGORY_ID = 'dessert_snack';

const IMAGE_TYPE_TO_CATEGORY = {
  'fried-noodles': 'noodles',
  'soup-noodle': 'noodles',
  ramen: 'noodles',
  pasta: 'noodles',

  'rice-bowl': 'rice',
  'fried-rice': 'rice',
  'curry-rice': 'rice',

  'milk-tea': 'drinks',
  'fruit-tea': 'drinks',
  smoothie: 'drinks',
  'foam-tea': 'drinks',
  frappe: 'drinks',

  burger: 'burger_wrap',
  'fried-chicken': 'chicken_fried',

  dumpling: 'dumpling_bun',
  bao: 'dumpling_bun',

  bento: 'bento_set',
  soup: 'soup_hotpot',
};

const IMAGE_GROUP_BY_KEY = new Map(
  MENU_IMAGE_GROUPS.map((group) => [group.imageGroupKey, group])
);

const normalize = (value = '') => normalizeMenuImageName(value);

const hasAnyTerm = (text = '', terms = []) =>
  terms.some((term) => text.includes(normalize(term)));

const getMenuCategoryText = (menuItem = {}, imageGroup = null) =>
  [
    menuItem.imageGroupKey,
    menuItem.image_group_key,
    imageGroup?.imageGroupKey,
    imageGroup?.displayName,
    imageGroup?.imageType,
    imageGroup?.sampleMenuItems,
    menuItem.name,
    menuItem.displayName,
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

const getImageGroupMeta = (menuItem = {}) => {
  const imageGroupKey = menuItem.imageGroupKey || menuItem.image_group_key || resolveMenuImageKey(menuItem);
  if (!imageGroupKey) return null;

  const group = IMAGE_GROUP_BY_KEY.get(imageGroupKey);

  return {
    imageGroupKey,
    displayName: group?.displayName || menuItem.displayName || imageGroupKey,
    imageType: group?.imageType || null,
    sampleMenuItems: group?.sampleMenuItems || '',
  };
};

const getCategoryOverrideFromText = (text = '') => {
  // Some generated image rows have a noisy imageType. The key/name is safer here.
  if (hasAnyTerm(text, ['milk tea', 'fruit tea', 'green tea', 'black tea', 'lemon tea', 'bubble tea', 'smoothie', 'frappe', 'coffee', 'latte', 'americano', 'mocha', 'juice', 'drink'])) {
    return 'drinks';
  }

  if (hasAnyTerm(text, ['burger', 'sandwich', 'wrap', 'burrito', 'toastie', 'bagel', 'pita'])) {
    return 'burger_wrap';
  }

  if (hasAnyTerm(text, ['fried chicken', 'crispy chicken', 'chicken wing', 'wings', 'nuggets', 'karaage', 'popcorn chicken', 'chips', 'fries'])) {
    return 'chicken_fried';
  }

  if (hasAnyTerm(text, ['dumpling', 'dumplings', 'gyoza', 'bao', 'bun'])) {
    return 'dumpling_bun';
  }

  if (hasAnyTerm(text, ['bento', 'gozen', 'set meal', 'meal set', 'box'])) {
    return 'bento_set';
  }

  if (hasAnyTerm(text, ['fried rice', 'rice bowl', 'curry rice', 'donburi', 'bibimbap'])) {
    return 'rice';
  }

  if (hasAnyTerm(text, ['noodle', 'noodles', 'ramen', 'udon', 'vermicelli', 'pho', 'pasta', 'spaghetti'])) {
    return 'noodles';
  }

  if (hasAnyTerm(text, ['soup', 'hotpot', 'stew', 'jigae'])) {
    return 'soup_hotpot';
  }

  if (hasAnyTerm(text, ['salad', 'poke bowl', 'healthy bowl', 'greens'])) {
    return 'salad_healthy';
  }

  if (hasAnyTerm(text, ['dessert', 'cake', 'waffle', 'cookie', 'ice cream', 'pudding', 'snack', 'mochi', 'croissant'])) {
    return 'dessert_snack';
  }

  return null;
};

const getDefinitionById = (categoryId) =>
  MAJOR_CATEGORY_DEFINITIONS.find((definition) => definition.id === categoryId) || null;

export const resolveMajorCategoryDefinition = (menuItem = {}) => {
  const imageGroup = getImageGroupMeta(menuItem);
  const primaryText = [
    menuItem.imageGroupKey,
    menuItem.image_group_key,
    imageGroup?.imageGroupKey,
    imageGroup?.displayName,
    menuItem.name,
    menuItem.displayName,
    menuItem.category,
    menuItem.normalizedCategory,
    menuItem.primaryDishType,
  ]
    .filter(Boolean)
    .map(normalize)
    .join(' ');
  const fullText = getMenuCategoryText(menuItem, imageGroup);

  if (!primaryText && !fullText) return null;

  // Key/name override comes first to fix noisy CSV rows such as wrap/burger rows
  // with an incorrect imageType. Avoid sampleMenuItems here because many rows
  // contain generic words such as "with drink" or "set".
  const primaryOverrideCategoryId = getCategoryOverrideFromText(primaryText);
  if (primaryOverrideCategoryId) return getDefinitionById(primaryOverrideCategoryId);

  const imageTypeCategoryId = IMAGE_TYPE_TO_CATEGORY[imageGroup?.imageType];
  if (imageTypeCategoryId) return getDefinitionById(imageTypeCategoryId);

  const fallbackCategoryId = getCategoryOverrideFromText(fullText);
  if (fallbackCategoryId) return getDefinitionById(fallbackCategoryId);

  return MAJOR_CATEGORY_DEFINITIONS.find((definition) =>
    definition.match.some((term) => fullText.includes(normalize(term)))
  ) || null;
};

export const resolveMajorCategoryId = (menuItem = {}) =>
  resolveMajorCategoryDefinition(menuItem)?.id || DEFAULT_CATEGORY_ID;

export const attachMajorCategory = (menuItem = {}) => {
  const definition = resolveMajorCategoryDefinition(menuItem) || getDefinitionById(DEFAULT_CATEGORY_ID);

  return {
    ...menuItem,
    majorCategory: definition.id,
    majorCategoryLabel: definition.label,
    majorCategoryIcon: definition.icon,
  };
};

export const getMajorCategoryDefinition = (categoryId) =>
  getDefinitionById(categoryId);
