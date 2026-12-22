import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    // Starting the whole app and the first queries can be slow on a busy machine or in CI.
    hookTimeout: 60_000,
    testTimeout: 30_000,
    root: './',
    include: ['**/*.e2e-spec.ts'],
  },
});
