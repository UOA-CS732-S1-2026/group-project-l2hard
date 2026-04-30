/**
 * This file resolves menu items to generated static menu images.
 * The source of truth is the 505-item image_group_key list, not a hardcoded top-20 map.
 */

import { MENU_IMAGE_GROUPS } from '../data/menuImageGroups.js';

const MENU_IMAGE_BASE_PATH = '/menu-images';

export const MENU_IMAGE_KEYS = new Set(
  MENU_IMAGE_GROUPS.map((group) => group.imageGroupKey).filter(Boolean)
);

export const normalizeMenuImageName = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\+/g, ' and ')
    .replace(/\bbarbeque\b/g, 'bbq')
    .replace(/\bveges\b/g, 'vegetables')
    .replace(/\bvege\b/g, 'vegetable')
    .replace(/\bwith drink\b/g, ' ')
    .replace(/\boption\s*\d+\b/g, ' ')
    .replace(/\b(?:regular|large|small|tall|grande|venti|half size|hot|cold|combo)\b/g, ' ')
    .replace(/\((?:[^)]*)\)/g, ' ')
    .replace(/\b\d+\s*(?:pcs?|pc|pack|strips?)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const slugify = (value = '') =>
  normalizeMenuImageName(value)
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '');

const splitSampleMenuItems = (sampleMenuItems = '') =>
  String(sampleMenuItems || '')
    .split('|')
    .map((item) => item.trim())
    .filter(Boolean);

const addAlias = (aliases, sourceName, imageGroupKey) => {
  const normalizedName = normalizeMenuImageName(sourceName);

  if (!normalizedName || !imageGroupKey || !MENU_IMAGE_KEYS.has(imageGroupKey)) return;

  if (!aliases[normalizedName]) {
    aliases[normalizedName] = imageGroupKey;
  }

  const slugName = slugify(normalizedName);
  if (slugName && !aliases[slugName]) {
    aliases[slugName] = imageGroupKey;
  }
};

const buildMenuImageAliases = () => {
  const aliases = {};

  MENU_IMAGE_GROUPS.forEach((group) => {
    addAlias(aliases, group.imageGroupKey, group.imageGroupKey);
    addAlias(aliases, group.displayName, group.imageGroupKey);

    splitSampleMenuItems(group.sampleMenuItems).forEach((sampleItem) => {
      addAlias(aliases, sampleItem, group.imageGroupKey);
    });
  });

  return aliases;
};

const MENU_IMAGE_ALIASES = buildMenuImageAliases();

const getCandidateNames = (menuItem = {}) => [
  menuItem.imageGroupKey,
  menuItem.image_group_key,
  menuItem.name,
  menuItem.displayName,
  menuItem.category,
  menuItem.normalizedCategory,
  menuItem.primaryDishType,
  ...(Array.isArray(menuItem.dishTypes) ? menuItem.dishTypes : []),
].filter(Boolean);

const resolveRuleBasedImageKey = (normalizedName = '') => {
  if (
    normalizedName.includes('cold') &&
    (normalizedName.includes('noodle') || normalizedName.includes('udon'))
  ) {
    return MENU_IMAGE_KEYS.has('cold-noodles') ? 'cold-noodles' : null;
  }

  if (normalizedName.includes('seafood') && normalizedName.includes('ramen')) {
    return MENU_IMAGE_KEYS.has('seafood-ramen') ? 'seafood-ramen' : null;
  }

  return null;
};

export const resolveMenuImageKey = (menuItem = {}) => {
  const candidates = getCandidateNames(menuItem);

  for (const candidate of candidates) {
    if (MENU_IMAGE_KEYS.has(candidate)) return candidate;

    const normalizedName = normalizeMenuImageName(candidate);
    const aliasKey = MENU_IMAGE_ALIASES[normalizedName] || MENU_IMAGE_ALIASES[slugify(normalizedName)];

    if (aliasKey && MENU_IMAGE_KEYS.has(aliasKey)) {
      return aliasKey;
    }

    const slugKey = slugify(normalizedName);
    if (MENU_IMAGE_KEYS.has(slugKey)) {
      return slugKey;
    }
  }

  const normalizedName = normalizeMenuImageName(menuItem.name);
  const ruleKey = resolveRuleBasedImageKey(normalizedName);
  if (ruleKey && MENU_IMAGE_KEYS.has(ruleKey)) {
    return ruleKey;
  }

  return null;
};

export const resolveMenuImageUrl = (menuItem = {}) => {
  const imageKey = resolveMenuImageKey(menuItem);

  if (!imageKey) {
    return null;
  }

  return `${MENU_IMAGE_BASE_PATH}/${imageKey}.png`;
};

export const attachMenuImage = (menuItem = {}) => {
  const imageGroupKey = resolveMenuImageKey(menuItem);

  return {
    ...menuItem,
    imageGroupKey,
    image_group_key: menuItem.image_group_key || imageGroupKey,
    imageUrl: imageGroupKey ? `${MENU_IMAGE_BASE_PATH}/${imageGroupKey}.png` : null,
  };
};
