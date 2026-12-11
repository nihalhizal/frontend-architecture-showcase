import { defineConfig, devices } from '@playwright/test';

const REMOTE_PORT = 4174;
const HOST_PORT = 4175;

/**
 * Module Federation build: the admin module is built and served on its own
 * origin as a remote, and the shell is built as a host that loads it at
 * runtime. See docs/adr/0001-module-federation.md.
 */
export default defineConfig({
  testDir: './e2e/federation',
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${String(HOST_PORT)}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'federated', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command:
        'npm run build:remote -w @procura/module-admin && npm run preview:remote -w @procura/module-admin',
      port: REMOTE_PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command:
        'npm run build:federated -w @procura/shell && npm run preview:federated -w @procura/shell',
      port: HOST_PORT,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
