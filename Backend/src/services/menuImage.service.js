/**
 * This file maps menu items to pre-generated static menu images.
 * Images are served from Frontend/public/menu-images and referenced as /menu-images/*.png.
 */

const MENU_IMAGE_BASE_PATH = '/menu-images';

export const MENU_IMAGE_KEYS = new Set([
  'cold-noodles',
  'chicken-fried-rice',
  'yangzhou-fried-rice',
  'lanzhou-beef-noodles',
  'shanghai-fried-noodles',
  'singapore-fried-vermicelli',
  'spicy-beef-noodles',
  'vegan-stir-fried-noodles',
  'bbq-pork-fried-rice',
  'kimchi-fried-rice',
  'vegan-fried-rice',
  'seafood-ramen',
  'beef-bibimbap',
  'braised-pork-rice-bowl',
  'cheese-katsu-don',
  'egg-katsu-don',
  'miso-katsu-don',
  'ricecake-skewers',
  'teriyaki-chicken-don',
  'bbq-pork-noodle-soup',
]);

const MENU_IMAGE_ALIASES = {
  'cold noodles': 'cold-noodles',
  'cold noodles lanzhou style': 'cold-noodles',
  'cold noodles meat and vegetable': 'cold-noodles',
  'cold noodles sesame': 'cold-noodles',
  'cold noodles sour and spicy': 'cold-noodles',
  'cold plain udon': 'cold-noodles',
  'half size cold plain udon': 'cold-noodles',

  'chicken fried rice': 'chicken-fried-rice',
  'fried rice with chicken': 'chicken-fried-rice',

  'yangzhou fried rice': 'yangzhou-fried-rice',
  'yang zhou fried rice': 'yangzhou-fried-rice',

  'lanzhou beef noodles': 'lanzhou-beef-noodles',
  'shanghai fried noodles': 'shanghai-fried-noodles',
  'singapore fried vermicelli': 'singapore-fried-vermicelli',
  'spicy beef noodles': 'spicy-beef-noodles',

  'vegan stir fried noodles': 'vegan-stir-fried-noodles',
  'vegan stir-fried noodles': 'vegan-stir-fried-noodles',

  'bbq pork fried rice': 'bbq-pork-fried-rice',
  'barbeque pork fried rice': 'bbq-pork-fried-rice',

  'kimchi fried rice': 'kimchi-fried-rice',
  'vegan fried rice': 'vegan-fried-rice',
  'seafood ramen': 'seafood-ramen',
  'beef bibimbap': 'beef-bibimbap',

  'braised pork rice bowl': 'braised-pork-rice-bowl',
  'braised pork rice': 'braised-pork-rice-bowl',
  'braised pork with rice': 'braised-pork-rice-bowl',

  'cheese katsu don': 'cheese-katsu-don',
  'cheese katsu don chicken': 'cheese-katsu-don',
  'cheese katsu don pork': 'cheese-katsu-don',

  'egg katsu don': 'egg-katsu-don',
  'egg katsu don chicken pork': 'egg-katsu-don',
  'egg katsu don prawn': 'egg-katsu-don',

  'miso katsu don': 'miso-katsu-don',
  'miso katsu don chicken pork': 'miso-katsu-don',
  'miso katsu don prawn': 'miso-katsu-don',

  'ricecake skewers': 'ricecake-skewers',
  'rice cake skewers': 'ricecake-skewers',

  'teriyaki chicken don': 'teriyaki-chicken-don',
  'teriyaki chicken donburi': 'teriyaki-chicken-don',

  'bbq pork noodle soup': 'bbq-pork-noodle-soup',
  'barbeque pork noodle soup': 'bbq-pork-noodle-soup',
};

export const normalizeMenuImageName = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/barbeque/g, 'bbq')
    .replace(/\bwith drink\b/g, ' ')
    .replace(/\((?:r|l|regular|large|small|with drink|\d+\s*pcs?|\d+\s*pc)\)/g, ' ')
    .replace(/\b\d+\s*(?:pcs?|pc)\b/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const slugify = (value = '') =>
  normalizeMenuImageName(value)
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '');

const resolveRuleBasedImageKey = (normalizedName = '') => {
  if (
    normalizedName.includes('cold') &&
    (normalizedName.includes('noodle') || normalizedName.includes('udon'))
  ) {
    return 'cold-noodles';
  }

  if (normalizedName.includes('seafood') && normalizedName.includes('ramen')) {
    return 'seafood-ramen';
  }

  return null;
};

export const resolveMenuImageKey = (menuItem = {}) => {
  const normalizedName = normalizeMenuImageName(menuItem.name);
  const aliasKey = MENU_IMAGE_ALIASES[normalizedName];

  if (aliasKey && MENU_IMAGE_KEYS.has(aliasKey)) {
    return aliasKey;
  }

  const ruleKey = resolveRuleBasedImageKey(normalizedName);
  if (ruleKey && MENU_IMAGE_KEYS.has(ruleKey)) {
    return ruleKey;
  }

  const slugKey = slugify(normalizedName);
  if (MENU_IMAGE_KEYS.has(slugKey)) {
    return slugKey;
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
    imageUrl: imageGroupKey ? `${MENU_IMAGE_BASE_PATH}/${imageGroupKey}.png` : null,
  };
};
