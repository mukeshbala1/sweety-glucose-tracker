import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['src/**/*.test.js'],
    fileParallelism: false,
    restoreMocks: true,
    clearMocks: true,
  },
});
