/**
 * File responsibility: Slot matching helpers for Forkcast query parsing.
 * Main responsibilities:
 * - Match curated food, drink, protein, cuisine, and modifier terms from user text.
 * - Detect negative requests such as "no pork" or "without bubble tea".
 * - Detect explicit combo intent without misreading food composition like "seafood with rice".
 */

import {
  COMBO_TERMS,
  CUISINE_TERMS,
  DRINK_COMBO_TERMS,
  DRINK_TERMS,
  FOOD_BASE_TERMS,
  MODIFIER_TERMS,
  PROTEIN_TERMS,
} from './menuTerms.config.js';

const escapeRegex = (value = '') => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const NOISY_TERM_REPLACEMENTS = [
  [/\brec+omm?e?nd(?:ation|ations)?\b/g, 'recommendation'],
  [/\brecomend(?:ation|ations)?\b/g, 'recommendation'],
  [/\bsug+est(?:ion|ions)?\b/g, 'suggestion'],
  [/\bchik+en\b/g, 'chicken'],
  [/\bchiken\b/g, 'chicken'],
  [/\bnoodls?\b/g, 'noodles'],
  [/\bnoodels?\b/g, 'noodles'],
  [/\bburgr\b/g, 'burger'],
  [/\bhambuger\b/g, 'hamburger'],
  [/\bsald\b/g, 'salad'],
  [/\bcof+e+\b/g, 'coffee'],
  [/\blattee\b/g, 'latte'],
  [/\bveg(?:e)?t[ae]rian\b/g, 'vegetarian'],
  [/\bvegitarian\b/g, 'vegetarian'],
  [/\bveggie\b/g, 'vegetarian'],
  [/\bspicey\b/g, 'spicy'],
  [/\bchineese\b/g, 'chinese'],
  [/\bjapaneese\b/g, 'japanese'],
  [/\bkoreean\b/g, 'korean'],
  [/\bbuble\s*tea\b/g, 'bubble tea'],
  [/\bbubbletea\b/g, 'bubble tea'],
  [/\bboba\s*tea\b/g, 'boba tea'],
  [/\bmilktea\b/g, 'milk tea'],
  [/\blemontea\b/g, 'lemon tea'],
  [/\bsmoothy\b/g, 'smoothie'],
  [/\bsush\b/g, 'sushi'],
  [/\bdumplin(?:g|gs)?\b/g, 'dumpling'],
  [/\bfrise\b/g, 'fries'],
  [/\bcheep\b/g, 'cheap'],
  [/\bbuget\b/g, 'budget'],
  [/\bnear\s*by\b/g, 'nearby'],
  [/\bminuite?s?\b/g, 'minutes'],
];

export const normalizeNoisyMenuText = (value = '') =>
  NOISY_TERM_REPLACEMENTS.reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    String(value || '').toLowerCase()
  );

export const normalizeForSlotMatching = (value = '') =>
  normalizeNoisyMenuText(value)
    .replace(/&/g, ' and ')
    .replace(/\bw\/\b/g, ' with ')
    .replace(/[$,]/g, ' ')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const hasTerm = (text, term) => {
  const normalized = normalizeForSlotMatching(text);
  const safeTerm = normalizeForSlotMatching(term);
  if (!safeTerm) return false;
  const pattern = new RegExp(`(^|\\s)${escapeRegex(safeTerm)}(?=\\s|$)`, 'i');
  return pattern.test(normalized);
};

export const matchTermMap = (text, termMap = {}) => {
  const matches = [];

  Object.entries(termMap).forEach(([slot, terms]) => {
    const matchedTerms = terms.filter((term) => hasTerm(text, term));
    if (matchedTerms.length > 0) matches.push({ slot, matchedTerms });
  });

  return matches;
};

const removeRedundantMatchedTerms = (terms = []) => {
  const normalizedTerms = [...new Set(terms.map(normalizeForSlotMatching).filter(Boolean))]
    .sort((a, b) => b.length - a.length);

  return normalizedTerms.filter((term, index) =>
    !normalizedTerms.slice(0, index).some((longerTerm) => longerTerm.includes(term))
  );
};

const matchedTermsForSlots = (text, termMap = {}) =>
  removeRedundantMatchedTerms(matchTermMap(text, termMap).flatMap((match) => match.matchedTerms));

export const matchSlotNames = (text, termMap = {}) => matchTermMap(text, termMap).map((match) => match.slot);
export const matchFoodBases = (text) => matchSlotNames(text, FOOD_BASE_TERMS);
export const matchProteins = (text) => matchSlotNames(text, PROTEIN_TERMS);
export const matchDrinks = (text) => matchSlotNames(text, DRINK_TERMS);
export const matchCuisines = (text) => matchSlotNames(text, CUISINE_TERMS);
export const matchModifiers = (text) => matchSlotNames(text, MODIFIER_TERMS);
export const matchProteinTerms = (text) => matchedTermsForSlots(text, PROTEIN_TERMS);
export const matchDrinkTerms = (text) => matchedTermsForSlots(text, DRINK_TERMS);
export const matchFoodTerms = (text) => matchedTermsForSlots(text, FOOD_BASE_TERMS);

export const getTermsForSlotNames = (termMap = {}, slotNames = []) =>
  [...new Set(
    slotNames
      .flatMap((slotName) => [slotName, ...(termMap[slotName] || [])])
      .map(normalizeForSlotMatching)
      .filter(Boolean)
  )];

export const getFoodTerms = (slotNames = []) => getTermsForSlotNames(FOOD_BASE_TERMS, slotNames);
export const getProteinTerms = (slotNames = []) => getTermsForSlotNames(PROTEIN_TERMS, slotNames);
export const getDrinkTerms = (slotNames = []) => getTermsForSlotNames(DRINK_TERMS, slotNames);
export const getCuisineTerms = (slotNames = []) => getTermsForSlotNames(CUISINE_TERMS, slotNames);
export const getModifierTerms = (slotNames = []) => getTermsForSlotNames(MODIFIER_TERMS, slotNames);

export const hasExplicitComboTerm = (text) => COMBO_TERMS.some((term) => hasTerm(text, term));

export const hasDrinkComboPattern = (text) => {
  const normalized = normalizeForSlotMatching(text);
  const drinkPattern = DRINK_COMBO_TERMS.map((term) => escapeRegex(normalizeForSlotMatching(term))).join('|');
  return new RegExp(`\\b(with|and|plus)\\s+(a\\s+)?(${drinkPattern})\\b`, 'i').test(normalized);
};

export const detectComboIntent = (text) => hasExplicitComboTerm(text) || hasDrinkComboPattern(text);

const extractNegativeSlotsFromMap = (text, termMap) => {
  const normalized = normalizeForSlotMatching(text);
  const negatives = [];

  Object.entries(termMap).forEach(([slot, terms]) => {
    const matchedTerms = terms.filter((term) => {
      const safeTerm = escapeRegex(normalizeForSlotMatching(term));
      const pattern = new RegExp(`\\b(no|without|exclude|avoid|not|don'?t\\s+want|don\\s+t\\s+want|do\\s+not\\s+want)\\s+(${safeTerm})\\b`, 'i');
      return pattern.test(normalized);
    });

    if (matchedTerms.length > 0) negatives.push({ slot, matchedTerms });
  });

  return negatives;
};

export const extractNegativeSlots = (text) => ({
  foods: extractNegativeSlotsFromMap(text, FOOD_BASE_TERMS).map((item) => item.slot),
  drinks: extractNegativeSlotsFromMap(text, DRINK_TERMS).map((item) => item.slot),
  proteins: extractNegativeSlotsFromMap(text, PROTEIN_TERMS).map((item) => item.slot),
  modifiers: extractNegativeSlotsFromMap(text, MODIFIER_TERMS).map((item) => item.slot),
});
