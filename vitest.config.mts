import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['test/unit/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['**/node_modules/**'],
      reportsDirectory: '.tmp/coverage',
      reporter: ['html', 'json', 'lcov', 'text', 'clover'],
    },
  },
  resolve: {
    alias: {
      src: '/src',
    },
  },
});
