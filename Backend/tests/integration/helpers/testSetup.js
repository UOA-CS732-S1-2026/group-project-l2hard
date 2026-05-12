import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '../../..');

dotenv.config({ path: path.join(backendRoot, '.env') });
dotenv.config({ path: path.join(backendRoot, '.env.test.integration'), override: true });

process.env.NODE_ENV = process.env.NODE_ENV || 'test';
process.env.TEST_MONGODB_DB_NAME = process.env.TEST_MONGODB_DB_NAME || 'forkcast_vitest_real';
process.env.RAG_DATA_DIR = process.env.RAG_DATA_DIR || '.vitest/rag';
process.env.VITEST_REAL_AI = process.env.VITEST_REAL_AI || 'true';
process.env.FORKCAST_RECOMMEND_OPEN_ONLY = process.env.FORKCAST_RECOMMEND_OPEN_ONLY || 'false';
