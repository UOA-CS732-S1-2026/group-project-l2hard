import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'forkcast-ai-real',
    include: ['tests/integration/**/*.test.js'],
    environment: 'node',
    globals: true,
    setupFiles: ['./tests/integration/helpers/testSetup.js'],
    testTimeout: 120000,
    hookTimeout: 120000,
    fileParallelism: false,
    maxWorkers: 1,
    minWorkers: 1,
  },
});
