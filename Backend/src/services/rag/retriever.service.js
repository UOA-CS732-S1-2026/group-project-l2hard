import { generateEmbedding } from './embedding.service.js';
import { fuseRetrievalScores } from './fusion.service.js';
import { parseQuery } from './queryParser.service.js';
import { InMemoryVectorStore } from './vectorStore.service.js';
import { buildDocumentChunks } from './chunking.service.js';
import { buildRagDocuments } from './ragDocumentBuilder.js';

const tokenize = (value = '') =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

const keywordScore = (content = '', keywords = []) => {
  if (!keywords.length) return 0;
  const haystack = new Set(tokenize(content));
  return keywords.reduce((score, keyword) => score + (haystack.has(keyword) ? 1.5 : 0), 0);
};

const semanticScore = (document, query) => {
  let score = 0;
  const metadata = document.metadata || {};

  if (query.intent === 'drink') {
    score += /drink|tea|coffee|smoothie|juice/.test(document.content.toLowerCase()) ? 2 : 0;
  }

  if (query.intent === 'food') {
    score += /meal|rice|pizza|burger|pasta|noodle|bowl/.test(document.content.toLowerCase()) ? 2 : 0;
  }

  if (query.budget != null && Number.isFinite(metadata.price)) {
    score += metadata.price <= query.budget ? 2.5 : Math.max(-2, 1 - (metadata.price - query.budget) / 5);
  }

  if (query.wantsCheap && metadata.priceRange === 'low') score += 1.5;
  if (query.wantsHighRated && Number(metadata.rating) >= 4) score += 1.5;

  return score;
};

const buildDocumentLookup = (documents = []) =>
  new Map(documents.map((document) => [document.id, document]));

const toRankedEntries = (entries = [], lookup) =>
  entries.map((entry) => ({
    ...entry,
    document: lookup.get(entry.documentId),
  }));

export const retrieveCandidates = ({
  dataset,
  latestUserMessage = '',
  debug = false,
} = {}) => {
  const query = parseQuery(latestUserMessage);
  const { restaurantDocuments, menuItemDocuments } = buildRagDocuments(dataset);
  const allDocuments = [...menuItemDocuments, ...restaurantDocuments];
  const chunks = buildDocumentChunks(allDocuments);
  const documentLookup = buildDocumentLookup(allDocuments);

  const queryEmbedding = generateEmbedding(query.raw);
  const documentStore = new InMemoryVectorStore(
    allDocuments.map((document) => ({
      documentId: document.id,
      embedding: generateEmbedding(document.content),
      metadata: document.metadata,
      type: document.type,
      content: document.content,
    }))
  );
  const chunkStore = new InMemoryVectorStore(
    chunks.map((chunk) => ({
      documentId: chunk.id,
      embedding: generateEmbedding(chunk.content),
      metadata: chunk.metadata,
      type: chunk.type,
      content: chunk.content,
      chunk,
    }))
  );

  const keywordResults = menuItemDocuments
    .map((document) => ({
      documentId: document.id,
      score: keywordScore(document.content, query.keywords) + semanticScore(document, query),
      document,
    }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 8);

  const vectorResults = toRankedEntries(
    documentStore.query({
      embedding: queryEmbedding,
      topK: 8,
      filter: (entry) => entry.type === 'menu_item',
    }),
    documentLookup
  );

  const semanticResults = menuItemDocuments
    .map((document) => ({
      documentId: document.id,
      score: semanticScore(document, query),
      document,
    }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 8);

  const chunkResults = chunkStore
    .query({ embedding: queryEmbedding, topK: 10 })
    .map((entry) => ({
      ...entry,
      chunk: entry.chunk,
    }));

  const fusedMenuResults = fuseRetrievalScores({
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
  }).slice(0, 5);

  const topMenuCandidates = fusedMenuResults
    .map((entry) => {
      const source = entry.document?.source;
      if (!source) return null;

      return {
        ...source,
        score: entry.totalScore,
        scoreBreakdown: entry.breakdown,
      };
    })
    .filter(Boolean);

  const topRestaurantCandidates = restaurantDocuments
    .map((document) => ({
      source: document.source,
      score:
        keywordScore(document.content, query.keywords) +
        semanticScore(document, query) +
        documentStore.query({
          embedding: queryEmbedding,
          topK: 1,
          filter: (entry) => entry.documentId === document.id,
        })[0]?.score,
    }))
    .sort((left, right) => right.score - left.score)
    .slice(0, 3)
    .map((entry) => ({
      id: String(entry.source._id),
      name: entry.source.name,
      score: Number((entry.score || 0).toFixed(4)),
      mapUrl: entry.source.location?.googleMapsUrl || null,
    }));

  const supportingChunks = chunkResults
    .slice(0, 6)
    .map((entry) => ({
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
    debug: debug
      ? {
          keywordResults,
          vectorResults: vectorResults.map((entry) => ({
            documentId: entry.documentId,
            score: Number(entry.score.toFixed(4)),
          })),
          semanticResults,
        }
      : undefined,
  };
};
