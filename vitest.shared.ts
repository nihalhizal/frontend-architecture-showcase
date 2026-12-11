import { defineConfig } from 'vitest/config';

/** Shared defaults merged into every workspace's vitest config. */
export default defineConfig({
  test: {
    clearMocks: true,
    restoreMocks: true,
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
