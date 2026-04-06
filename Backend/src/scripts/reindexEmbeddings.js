import path from 'path';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import { loadDataset } from '../services/dataset.service.js';
import { buildRagDocuments } from '../services/rag/ragDocumentBuilder.js';
import { reindexEmbeddings } from '../services/rag/embedding.service.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const persistPath = path.resolve(__dirname, '../data/rag-embeddings.json');

const run = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('Missing MONGO_URI');
  }

  console.info('Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGO_URI);

  console.info('Loading dataset...');
  const dataset = await loadDataset();
  const { restaurantDocuments, menuItemDocuments } = buildRagDocuments(dataset);
  const documents = [...restaurantDocuments, ...menuItemDocuments];

  console.info(`Reindexing ${documents.length} documents...`);
  await reindexEmbeddings({
    documents,
    persistPath,
    batchSize: 50,
    logger: console,
  });

  console.info(`Embeddings saved to ${persistPath}`);
  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error('Failed to reindex embeddings:', error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
