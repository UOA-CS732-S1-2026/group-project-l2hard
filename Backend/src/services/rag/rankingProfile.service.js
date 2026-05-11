/**
 * File responsibility: Dynamic ranking profiles for Forkcast menu retrieval.
 * Main responsibilities:
 * - Convert parsed user intent into context-aware fusion and rerank weights.
 * - Keep hard constraints separate from soft score tuning.
 * - Make chat recommendation scoring easier to debug by exposing a named mode.
 */

const normalizeText = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const includesAny = (text = '', terms = []) => {
  const normalizedText = ` ${normalizeText(text)} `;
  return terms.some((term) => normalizedText.includes(` ${normalizeText(term)} `));
};

export const buildDynamicRankingProfile = (query = {}) => {
  const raw = query.raw || '';
  const exactTerms = query.requestedExactDishTerms || [];
  const hasExactDish = exactTerms.length > 0;
  const hasBudget = Boolean(query.budgetMentioned || query.budget != null);
  const wantsNearby = Boolean(query.wantsNearby || query.maxWalkingMinutes != null || includesAny(raw, ['near me', 'nearby', 'close', 'closest', 'quick', 'walk']));
  const hasCorrection = Boolean(
    query.behaviorType === 'correction_request' ||
    query.correctedEntities?.removedDrinkTypes?.length ||
    query.correctedEntities?.addedDrinkTypes?.length ||
    /\b(no|not|without|avoid|instead|i mean)\b/i.test(raw)
  );
  const hasModifier = (query.modifiers || []).length > 0;

  if (query.isComboRequest || query.intent === 'combo') {
    return {
      mode: hasBudget ? 'combo_budget' : 'combo',
      fusionWeights: { keyword: 0.34, vector: 0.18, semantic: 0.22, chunk: 0.08, business: 0.18 },
      rerankWeights: { titleExact: 18, titleKeyword: 10, slotMatch: 12, budget: hasBudget ? 10 : 4, distance: 4, rating: 1 },
      hardRules: { requireTitleExactMatch: false, allowCategoryFallback: true },
    };
  }

  if (hasCorrection) {
    return {
      mode: 'correction',
      fusionWeights: { keyword: 0.36, vector: 0.16, semantic: 0.22, chunk: 0.08, business: 0.18 },
      rerankWeights: { titleExact: 28, titleKeyword: 12, slotMatch: 14, budget: 8, distance: 4, rating: 1, negativePenalty: 48 },
      hardRules: { requireTitleExactMatch: hasExactDish, allowCategoryFallback: false },
    };
  }

  if (hasExactDish && hasBudget) {
    return {
      mode: 'exact_dish_budget',
      fusionWeights: { keyword: 0.40, vector: 0.14, semantic: 0.18, chunk: 0.08, business: 0.20 },
      rerankWeights: { titleExact: 30, titleKeyword: 12, slotMatch: 8, budget: 12, distance: 4, rating: 1 },
      hardRules: { requireTitleExactMatch: true, allowCategoryFallback: false },
    };
  }

  if (hasExactDish) {
    return {
      mode: 'exact_dish',
      fusionWeights: { keyword: 0.42, vector: 0.16, semantic: 0.18, chunk: 0.08, business: 0.16 },
      rerankWeights: { titleExact: 32, titleKeyword: 12, slotMatch: 8, budget: 6, distance: 4, rating: 1 },
      hardRules: { requireTitleExactMatch: true, allowCategoryFallback: false },
    };
  }

  if (wantsNearby) {
    return {
      mode: 'nearby',
      fusionWeights: { keyword: 0.28, vector: 0.18, semantic: 0.18, chunk: 0.08, business: 0.28 },
      rerankWeights: { distance: 16, budget: 8, slotMatch: 8, titleKeyword: 6, rating: 2 },
      hardRules: { requireTitleExactMatch: false, allowCategoryFallback: true },
    };
  }

  if (hasModifier) {
    return {
      mode: 'modifier',
      fusionWeights: { keyword: 0.24, vector: 0.24, semantic: 0.30, chunk: 0.10, business: 0.12 },
      rerankWeights: { semantic: 14, slotMatch: 12, titleKeyword: 8, budget: 5, distance: 3, rating: 1 },
      hardRules: { requireTitleExactMatch: false, allowCategoryFallback: true },
    };
  }

  return {
    mode: 'general',
    fusionWeights: { keyword: 0.32, vector: 0.24, semantic: 0.22, chunk: 0.10, business: 0.12 },
    rerankWeights: { titleKeyword: 8, slotMatch: 10, budget: 6, distance: 5, rating: 1 },
    hardRules: { requireTitleExactMatch: false, allowCategoryFallback: true },
  };
};
