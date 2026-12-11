import { defineConfig } from 'vitest/config';

// Each workspace owns its test config; the root only discovers them.
export default defineConfig({
  test: {
    projects: [
      'apps/*/vitest.config.ts',
      'packages/*/vitest.config.ts',
      'modules/*/vitest.config.ts',
      'scripts/vitest.config.ts',
    ],
  },
});
