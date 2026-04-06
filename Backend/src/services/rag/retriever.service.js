import { generateEmbedding } from './embedding.service.js';
import { getFusionWeights, fuseRetrievalScores } from './fusion.service.js';
import { ensureRagIndex, getRagIndexState, readPersistedRagStatus } from './ragIndex.service.js';
import { parseQuery } from './queryParser.service.js';

const tokenize = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

const keywordScore = (content = '', keywords = []) => {
  if (!keywords.length) return 0;
  const haystack = tokenize(content);
  return keywords.reduce((score, keyword) => score + (haystack.includes(keyword) ? 1.5 : 0), 0);
};

const titleKeywordScore = (document = {}, keywords = []) => {
  const title = String(document.descriptiveFields?.title || document.metadata?.menuName || '').toLowerCase();
  return keywords.reduce((score, keyword) => score + (title.includes(keyword) ? 2 : 0), 0);
};

const proteinMatchScore = (metadata = {}, query = {}) => {
  if (!query.proteins?.length) return 0;
  const overlap = query.proteins.filter((protein) => (metadata.proteinTags || []).includes(protein));
  return overlap.length ? overlap.length * 3 : -2.5;
};

const dishTypeMatchScore = (metadata = {}, query = {}) => {
  if (!query.dish_types?.length) return 0;
  const overlap = query.dish_types.filter((type) => (metadata.dishTypes || []).includes(type) || metadata.primaryDishType === type);
  return overlap.length ? overlap.length * 3 : -2;
};

const cuisineMatchScore = (metadata = {}, query = {}) => {
  if (!query.cuisines?.length) return 0;
  const available = (metadata.cuisineTypes || []).map((item) => String(item).toLowerCase());
  const overlap = query.cuisines.filter((item) => available.includes(item));
  return overlap.length ? overlap.length * 2 : -1.5;
};

const requestedTermScore = (document = {}, query = {}) => {
  const title = String(document.descriptiveFields?.title || '').toLowerCase();
  return (query.requested_dish_terms || []).reduce((score, term) => score + (title.includes(term) ? 2 : 0), 0);
};

const semanticScore = (document, query) => {
  const metadata = document.metadata || {};
  let score = 0;

  if (query.intent === 'food') score += metadata.supportsFoodIntent ? 2 : -3;
  if (query.intent === 'drink') score += metadata.supportsDrinkIntent ? 2 : -3;
  if (query.requires_main_dish) score += metadata.isMainDish ? 2.5 : metadata.isSide ? -1 : 0;
  if (metadata.isAddon) score -= 8;
  if (metadata.isSide && query.requires_main_dish) score -= 3;

  score += proteinMatchScore(metadata, query);
  score += dishTypeMatchScore(metadata, query);
  score += cuisineMatchScore(metadata, query);
  score += requestedTermScore(document, query);

  if (query.dining_goal === 'light') {
    score += metadata.primaryDishType === 'salad' || metadata.primaryDishType === 'soup' ? 2 : 0;
  }
  if (query.dining_goal === 'filling') {
    score += ['rice', 'noodles', 'burger', 'pasta', 'bento', 'box', 'pizza'].includes(metadata.primaryDishType) ? 1.5 : 0;
  }

  if (query.budget != null && Number.isFinite(metadata.price)) {
    score += metadata.price <= query.budget ? 3 : -4;
  }

  if (query.wantsHighRated && Number(metadata.rating) >= 4) score += 1;
  return score;
};

const businessRuleBonus = (document, query) => {
  const metadata = document.metadata || {};
  let score = 0;
  if (query.budget != null && Number.isFinite(metadata.price)) {
    score += metadata.price <= query.budget ? 1.5 : -5;
  }
  if (query.distance_preference === 'near' && metadata.address) score += 0.3;
  if (Number(metadata.rating) >= 4) score += 0.5;
  if (metadata.isAddon) score -= 8;
  if (query.requires_main_dish && metadata.isSide) score -= 2;
  return score;
};

const buildDocumentLookup = (documents = []) => new Map(documents.map((document) => [document.id, document]));
const toRankedEntries = (entries = [], lookup) => entries.map((entry) => ({ ...entry, document: lookup.get(entry.documentId) || entry.document }));

const passesHardConstraints = (document, query) => {
  const metadata = document.metadata || {};
  const title = `${metadata.menuName || ''} ${metadata.category || ''}`.toLowerCase();

  if (query.intent === 'food' && !metadata.supportsFoodIntent) return false;
  if (query.intent === 'drink' && !metadata.supportsDrinkIntent) return false;
  if (query.hard_constraints?.excludeAddon && metadata.isAddon) return false;
  if (query.requires_main_dish && (metadata.isAddon || (!metadata.isMainDish && metadata.isSide))) return false;

  if (query.proteins?.length && !query.proteins.some((protein) => (metadata.proteinTags || []).includes(protein))) return false;

  if (query.cuisines?.length) {
    const cuisines = (metadata.cuisineTypes || []).map((item) => String(item).toLowerCase());
    if (!query.cuisines.some((cuisine) => cuisines.includes(cuisine))) return false;
  }

  if (query.dish_types?.length) {
    const dishTypes = metadata.dishTypes || [];
    const primary = metadata.primaryDishType;
    const requested = query.dish_types.map((type) => (type === 'noodle' ? 'noodles' : type));
    if (!requested.some((type) => dishTypes.includes(type) || primary === type)) {
      if (requested.includes('salad') && metadata.containsSalad) {
        return false;
      }
      return false;
    }
  }

  if (query.requested_dish_terms?.includes('steak') && !title.includes('steak')) return false;
  if (query.requested_dish_terms?.includes('salad') && metadata.primaryDishType !== 'salad') return false;
  if (query.requested_dish_terms?.includes('noodles') && metadata.primaryDishType !== 'noodles') return false;

  if (query.budget != null && Number.isFinite(metadata.price) && metadata.price > query.budget) return false;
  return true;
};

export const retrieveCandidates = async ({ dataset, latestUserMessage = '', debug = false } = {}) => {
  const query = parseQuery(latestUserMessage);
  const ragIndex = await ensureRagIndex({ dataset });
  const allDocuments = ragIndex.docs || [];
  const allMenuDocuments = allDocuments.filter((document) => document.type === 'menu_item');
  const restaurantDocuments = allDocuments.filter((document) => document.type === 'restaurant');
  let activeConstraintMode = 'strict';

  let menuItemDocuments = allMenuDocuments.filter((document) => passesHardConstraints(document, query));
  if (!menuItemDocuments.length && query.requested_dish_terms?.length) {
    activeConstraintMode = 'relaxed_requested_term';
    const relaxedQuery = { ...query, requested_dish_terms: [] };
    menuItemDocuments = allMenuDocuments.filter((document) => passesHardConstraints(document, relaxedQuery));
  }
  if (!menuItemDocuments.length && query.cuisines?.length) {
    activeConstraintMode = 'relaxed_cuisine';
    const relaxedQuery = { ...query, cuisines: [], cuisine: null };
    menuItemDocuments = allMenuDocuments.filter((document) => passesHardConstraints(document, relaxedQuery));
  }

  const documentLookup = buildDocumentLookup(allDocuments);
  const queryEmbedding = generateEmbedding(query.raw);

  const keywordResults = menuItemDocuments
    .map((document) => ({
      documentId: document.id,
      score: keywordScore(document.content, query.keywords) + titleKeywordScore(document, query.keywords),
      document,
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  const vectorResults = toRankedEntries(
    ragIndex.documentStore.query({
      embedding: queryEmbedding,
      topK: 24,
      filter: (entry) => entry.type === 'menu_item' && menuItemDocuments.some((doc) => doc.id === entry.documentId),
    }),
    documentLookup
  ).slice(0, 12);

  const semanticResults = menuItemDocuments
    .map((document) => ({
      documentId: document.id,
      score: semanticScore(document, query),
      document,
    }))
    .filter((entry) => entry.score > -3)
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  const chunkResults = ragIndex.chunkStore
    .query({
      embedding: queryEmbedding,
      topK: 24,
      filter: (entry) => {
        if (entry.type === 'restaurant') return true;
        return menuItemDocuments.some((doc) => doc.id === entry.documentId || doc.id === `menu:${entry.metadata?.menuId}`);
      },
    })
    .map((entry) => ({ ...entry, chunk: entry.chunk }))
    .slice(0, 16);

  const fusedMenuResults = fuseRetrievalScores({
    groups: {
      keyword: keywordResults,
      vector: vectorResults,
      semantic: semanticResults,
      chunk: chunkResults
        .filter((entry) => entry.chunk?.metadata?.menuId)
        .map((entry) => ({
          documentId: `menu:${entry.chunk.metadata.menuId}`,
          score: entry.score,
          document: documentLookup.get(`menu:${entry.chunk.metadata.menuId}`),
        })),
      business: menuItemDocuments.map((document) => ({
        documentId: document.id,
        score: businessRuleBonus(document, query),
        document,
      })),
    },
    weights: getFusionWeights(),
  }).slice(0, 5);

  const topMenuCandidates = fusedMenuResults
    .map((entry) => {
      const source = entry.document?.source;
      const metadata = entry.document?.metadata || {};
      if (!source) return null;
      return {
        ...source,
        score: entry.totalScore,
        scoreBreakdown: entry.breakdown,
        proteinTags: metadata.proteinTags || [],
        dishTypes: metadata.dishTypes || [],
        primaryDishType: metadata.primaryDishType || null,
        isAddon: Boolean(metadata.isAddon),
        isMainDish: Boolean(metadata.isMainDish),
        isSide: Boolean(metadata.isSide),
        restaurantCuisineTypes: metadata.cuisineTypes || [],
      };
    })
    .filter(Boolean);

  const topRestaurantCandidates = restaurantDocuments
    .map((document) => ({
      source: document.source,
      score:
        keywordScore(document.content, query.keywords) +
        (query.cuisines?.some((item) => (document.metadata?.derivedCuisineTypes || []).includes(item)) ? 2 : 0) +
        (query.intent === 'drink' && document.metadata?.supportsDrink ? 1 : 0) +
        (query.intent === 'food' && document.metadata?.supportsFood ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((entry) => ({
      id: String(entry.source._id),
      name: entry.source.name,
      score: Number((entry.score || 0).toFixed(4)),
      mapUrl: entry.source.location?.googleMapsUrl || null,
    }));

  const supportingChunks = chunkResults.slice(0, 8).map((entry) => ({
    id: entry.documentId,
    score: Number(entry.score.toFixed(4)),
    content: entry.content,
    metadata: entry.metadata,
  }));

  return {
    query,
    topMenuCandidates,
    topRestaurantCandidates,
    supportingChunks,
    debug: debug ? {
      parsedQuery: query,
      ragStatus: getRagIndexState(),
      persistedStatus: await readPersistedRagStatus(),
      activeConstraintMode,
      keywordResults: keywordResults.map((entry) => ({ documentId: entry.documentId, score: Number(entry.score.toFixed(4)) })),
      vectorResults: vectorResults.map((entry) => ({ documentId: entry.documentId, score: Number(entry.score.toFixed(4)) })),
      semanticResults: semanticResults.map((entry) => ({ documentId: entry.documentId, score: Number(entry.score.toFixed(4)) })),
      chunkResults: chunkResults.map((entry) => ({ documentId: entry.documentId, score: Number(entry.score.toFixed(4)), blockType: entry.metadata?.blockType || null })),
      fusionBreakdown: fusedMenuResults.map((entry) => ({ documentId: entry.documentId, totalScore: Number(entry.totalScore.toFixed(4)), breakdown: entry.breakdown })),
      finalCandidates: topMenuCandidates.map((item) => ({ id: item.id, name: item.name, score: Number(item.score.toFixed(4)), primaryDishType: item.primaryDishType, proteinTags: item.proteinTags, dishTypes: item.dishTypes, isAddon: item.isAddon })),
    } : undefined,
  };
};

export const getRagStatus = async () => readPersistedRagStatus();
export const reindexRagForDataset = async ({ dataset, logger = console } = {}) => {
  await ensureRagIndex({ dataset, forceReindex: true, logger });
  return getRagIndexState();
};
