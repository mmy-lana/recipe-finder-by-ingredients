import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    reporters: ['default'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: ['src/features/recipes/utils/**', 'src/stores/**', 'src/utils/**'],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 80 },
    },
  },
});
