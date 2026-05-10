/**
 * This file maps raw menu metadata into stable homepage categories.
 * The source of truth is the generated image group list first, because the
 * homepage cards use image_group_key based image names.
 */

import { MENU_IMAGE_GROUPS } from '../data/menuImageGroups.js';
import { resolveMenuImageKey } from './menuImage.service.js';
import {
  normalizeCategoryText,
  resolveCategoryFromImageType,
  resolveCategoryFromRawMetadata,
  resolveCategoryFromTitle,
} from './menuClassificationRules.service.js';

export const MAJOR_CATEGORY_DEFINITIONS = [
  {
    id: 'noodles',
    label: 'Noodles',
    icon: '🍜',
    match: ['noodle', 'noodles', 'ramen', 'udon', 'pho', 'vermicelli', 'pasta', 'spaghetti', 'laksa'],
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
    match: ['burger', 'sandwich', 'wrap', 'burrito', 'pita'],
  },
  {
    id: 'breakfast_bakery',
    label: 'Breakfast & Bakery',
    icon: '🍳',
    match: ['eggs bene', 'egg bene', 'ham and egg', 'breakfast', 'croissant', 'toastie', 'bagel', 'toast', 'muffin'],
  },
  {
    id: 'dumpling_bun',
    label: 'Dumplings & Buns',
    icon: '🥟',
    match: ['dumpling', 'dumplings', 'gyoza', 'bao', 'bun', 'buns', 'wonton'],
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
    match: ['dessert', 'tiramisu', 'cake', 'waffle', 'cookie', 'ice cream', 'pudding', 'snack', 'mochi', 'croissant'],
  },
  {
    id: 'soup_hotpot',
    label: 'Soup & Hotpot',
    icon: '🍲',
    match: ['soup', 'hotpot', 'hot pot', 'stew', 'jigae', 'jjigae'],
  },
];

const DEFAULT_CATEGORY_ID = 'dessert_snack';

const IMAGE_GROUP_BY_KEY = new Map(
  MENU_IMAGE_GROUPS.map((group) => [group.imageGroupKey, group])
);

const getImageGroupMeta = (menuItem = {}) => {
  const explicitImageGroupKey = menuItem.imageGroupKey || menuItem.image_group_key;
  const imageGroupKey = explicitImageGroupKey || resolveMenuImageKey(menuItem);
  if (!imageGroupKey) return null;

  const group = IMAGE_GROUP_BY_KEY.get(imageGroupKey);

  return {
    imageGroupKey,
    displayName: group?.displayName || menuItem.displayName || imageGroupKey,
    imageType: group?.imageType || null,
    sampleMenuItems: group?.sampleMenuItems || '',
    isResolvedFromTitle: !explicitImageGroupKey,
  };
};

const getDefinitionById = (categoryId) =>
  MAJOR_CATEGORY_DEFINITIONS.find((definition) => definition.id === categoryId) || null;

const buildTitleText = (menuItem = {}, imageGroup = null) =>
  [
    menuItem.name,
    menuItem.displayName,
    menuItem.imageGroupKey,
    menuItem.image_group_key,
    imageGroup?.isResolvedFromTitle ? null : imageGroup?.imageGroupKey,
    imageGroup?.isResolvedFromTitle ? null : imageGroup?.displayName,
    imageGroup?.isResolvedFromTitle ? null : imageGroup?.sampleMenuItems,
  ]
    .filter(Boolean)
    .map(normalizeCategoryText)
    .join(' ');

const buildRawMetadataText = (menuItem = {}, imageGroup = null) =>
  [
    menuItem.category,
    menuItem.normalizedCategory,
    menuItem.primaryDishType,
    imageGroup?.imageType,
    ...(Array.isArray(menuItem.dishTypes) ? menuItem.dishTypes : []),
    ...(Array.isArray(menuItem.proteinTags) ? menuItem.proteinTags : []),
    ...(Array.isArray(menuItem.cuisineTags) ? menuItem.cuisineTags : []),
    ...(Array.isArray(menuItem.mealTags) ? menuItem.mealTags : []),
  ]
    .filter(Boolean)
    .map(normalizeCategoryText)
    .join(' ');

export const resolveMajorCategoryDefinition = (menuItem = {}) => {
  const imageGroup = getImageGroupMeta(menuItem);
  const titleText = buildTitleText(menuItem, imageGroup);
  const rawMetadataText = buildRawMetadataText(menuItem, imageGroup);

  const titleCategoryId = resolveCategoryFromTitle(titleText);
  if (titleCategoryId) return getDefinitionById(titleCategoryId);

  const imageTypeCategoryId = resolveCategoryFromImageType(imageGroup?.imageType);
  if (imageTypeCategoryId) return getDefinitionById(imageTypeCategoryId);

  const fallbackCategoryId = resolveCategoryFromRawMetadata(rawMetadataText);
  if (fallbackCategoryId) return getDefinitionById(fallbackCategoryId);

  return MAJOR_CATEGORY_DEFINITIONS.find((definition) =>
    definition.match.some((term) => rawMetadataText.includes(normalizeCategoryText(term)))
  ) || null;
};

export const resolveMajorCategoryId = (menuItem = {}) =>
  resolveMajorCategoryDefinition(menuItem)?.id || DEFAULT_CATEGORY_ID;

export const attachMajorCategory = (menuItem = {}) => {
  const resolvedDefinition = resolveMajorCategoryDefinition(menuItem);
  const definition = resolvedDefinition || getDefinitionById(DEFAULT_CATEGORY_ID);

  return {
    ...menuItem,
    majorCategory: definition.id,
    majorCategoryLabel: definition.label,
    majorCategoryIcon: definition.icon,
    majorCategoryIsFallback: !resolvedDefinition,
  };
};

export const getMajorCategoryDefinition = (categoryId) =>
  getDefinitionById(categoryId);
