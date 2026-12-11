import { defineConfig } from '@playwright/test';
import base from './playwright.config.ts';

/** `npm run screenshots`: writes docs/screenshots from the production build. */
export default defineConfig({
  ...base,
  testDir: './e2e/screenshots',
  testIgnore: [],
  projects: [{ name: 'screenshots', use: { browserName: 'chromium' } }],
  retries: 0,
  reporter: 'list',
});
