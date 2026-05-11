/**
 * This file keeps homepage and chat menu category rules in one place.
 * Main responsibilities:
 * - Prefer dish titles over noisy raw CSV categories.
 * - Resolve common conflict cases such as tiramisu box and noodle soup.
 * - Keep image type and raw category as fallback signals only.
 */

export const normalizeCategoryText = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\+/g, ' and ')
    .replace(/\((?:[^)]*)\)/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const hasAnyTerm = (text = '', terms = []) =>
  terms.some((term) => {
    const normalizedTerm = normalizeCategoryText(term);
    if (!normalizedTerm) return false;

    const pattern = new RegExp(`(^|\\s)${escapeRegex(normalizedTerm).replace(/\\s+/g, '\\s+')}($|\\s)`);
    return pattern.test(text);
  });

const hasRegex = (text = '', regexList = []) => regexList.some((regex) => regex.test(text));

const TITLE_RULES = [
  {
    categoryId: 'drinks',
    terms: [
      'milk tea',
      'fruit tea',
      'green tea',
      'black tea',
      'lemon tea',
      'bubble tea',
      'smoothie',
      'frappe',
      'coffee',
      'latte',
      'americano',
      'mocha',
      'juice',
      'drink',
      'soda',
      'fresh milk',
      'foam tea',
    ],
  },
  {
    categoryId: 'dessert_snack',
    terms: [
      'tiramisu',
      'dessert',
      'cake',
      'waffle',
      'cookie',
      'ice cream',
      'mochi',
      'brownie',
      'cheesecake',
      'panna cotta',
      'gelato',
    ],
  },
  {
    categoryId: 'noodles',
    terms: ['noodle', 'noodles', 'ramen', 'udon', 'pho', 'vermicelli', 'pasta', 'spaghetti', 'laksa'],
  },
  {
    categoryId: 'rice',
    terms: ['fried rice', 'rice bowl', 'curry rice', 'donburi', 'bibimbap', 'katsu don', 'don', 'on rice'],
  },
  {
    categoryId: 'soup_hotpot',
    terms: ['hotpot', 'hot pot', 'soup', 'stew', 'jigae', 'jjigae', 'broth'],
  },
  {
    categoryId: 'breakfast_bakery',
    terms: ['eggs bene', 'egg bene', 'ham and egg', 'breakfast', 'croissant', 'toastie', 'bagel', 'toast', 'muffin'],
  },
  {
    categoryId: 'burger_wrap',
    terms: ['burger', 'cheeseburga', 'sandwich', 'wrap', 'burrito', 'pita', 'subway', 'six inch', 'footlong', 'b m t', 'blt', 'falafel'],
  },
  {
    categoryId: 'chicken_fried',
    terms: ['fried chicken', 'crispy chicken', 'chicken wing', 'wings', 'nuggets', 'karaage', 'popcorn chicken', 'chips', 'fries', 'chicken tenders', 'chicken chop', 'chicken katsu', 'southern style chicken'],
  },
  {
    categoryId: 'dumpling_bun',
    terms: ['dumpling', 'dumplings', 'gyoza', 'bao', 'bun', 'wonton'],
  },
  {
    categoryId: 'bento_set',
    terms: ['bento', 'take away box', 'takeaway box', 'gozen', 'set meal', 'meal set', 'lunch set', 'box', 'combo', 'full breakkie', 'full breakfast'],
  },
  {
    categoryId: 'salad_healthy',
    terms: ['salad', 'poke bowl', 'healthy bowl', 'greens'],
  },
];

const RAW_CATEGORY_RULES = [
  ...TITLE_RULES,
  {
    categoryId: 'drinks',
    terms: ['drink', 'drinks', 'beverage', 'beverages'],
  },
];

export const IMAGE_TYPE_TO_CATEGORY = {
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

const resolveFromRules = (rawText = '', rules = TITLE_RULES) => {
  const text = normalizeCategoryText(rawText);
  if (!text) return null;

  const matchedRule = rules.find((rule) => hasAnyTerm(text, rule.terms || []) || hasRegex(text, rule.regex || []));
  return matchedRule?.categoryId || null;
};

export const resolveCategoryFromTitle = (titleText = '') => resolveFromRules(titleText, TITLE_RULES);

export const resolveCategoryFromRawMetadata = (metadataText = '') => resolveFromRules(metadataText, RAW_CATEGORY_RULES);

export const resolveCategoryFromImageType = (imageType = '') =>
  IMAGE_TYPE_TO_CATEGORY[normalizeCategoryText(imageType)] || null;
