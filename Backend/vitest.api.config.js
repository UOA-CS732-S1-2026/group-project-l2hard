import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'backend-api',
    include: ['tests/api/**/*.test.js'],
    exclude: [
      'tests/api/restaurants.api.test.js',
      'tests/api/menus.api.test.js',
    ],
    environment: 'node',
    globals: true,
    setupFiles: ['./tests/api/helpers/testSetup.js'],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
    maxWorkers: 1,
    minWorkers: 1,
  },
});
