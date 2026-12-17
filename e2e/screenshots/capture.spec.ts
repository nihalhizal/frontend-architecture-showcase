import { expect, type Page, test } from '@playwright/test';
import { signIn } from '../support.ts';

/**
 * Regenerates the README screenshots from the production build:
 *
 *   npm run screenshots
 *
 * Not part of the test suites. Each screen is opened through the sign-in
 * page, which returns to it; theme comes from the emulated colour scheme.
 */
const OUT = 'docs/screenshots';
const DESKTOP = { width: 1280, height: 800 };
const MOBILE = { width: 390, height: 844 };

async function open(
  page: Page,
  path: string,
  role: 'requester' | 'approver' | 'admin',
  ready = (p: Page) => p.getByRole('heading', { level: 1 }).first(),
) {
  await page.goto(path);
  await signIn(page, role);
  await expect(ready(page)).toBeVisible();
  // Let data and fonts settle.
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
}

const shot = (page: Page, name: string) => page.screenshot({ path: `${OUT}/${name}.png` });

test.describe('desktop', () => {
  test.use({ viewport: DESKTOP });

  test('sign in', async ({ page }) => {
    await page.goto('/login');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Sign in to the demo' }),
    ).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await shot(page, 'sign-in');
  });

  test('catalog', async ({ page }) => {
    await open(page, '/catalog', 'requester');
    await shot(page, 'catalog-desktop');
  });

  test('catalog, dark', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await open(page, '/catalog', 'requester');
    await shot(page, 'catalog-desktop-dark');
  });

  test('product and add to request', async ({ page }) => {
    await open(page, '/catalog/items/ks-70001', 'requester', (p) => p.getByRole('dialog'));
    await expect(page.getByRole('dialog')).toBeVisible();
    await shot(page, 'product-dialog');
  });

  test('draft request', async ({ page }) => {
    await open(page, '/catalog/items/ks-70001', 'requester', (p) => p.getByRole('dialog'));
    await page.getByRole('button', { name: 'Add to draft request' }).click();
    await expect(page.getByText(/to your draft request/)).toBeVisible();
    await page.goto('/catalog/items/ks-10039');
    await page.getByRole('button', { name: 'Add to draft request' }).click();
    await expect(page.getByText(/\(2 items\)/)).toBeVisible();
    await page.goto('/requests/draft');
    await expect(page.getByRole('heading', { level: 1, name: 'Draft request' })).toBeVisible();
    await page.getByLabel(/Why is this needed/).fill('Restock for the Q1 warehouse safety audit.');
    await page.waitForLoadState('networkidle');
    await shot(page, 'draft-request');
  });

  test('approvals queue', async ({ page }) => {
    await open(page, '/requests/approvals', 'approver');
    await shot(page, 'approvals');
  });

  test('request decision', async ({ page }) => {
    await open(page, '/requests/PR-1028', 'approver');
    await shot(page, 'request-decision');
  });

  test('feature flags', async ({ page }) => {
    await open(page, '/admin/flags', 'admin');
    await shot(page, 'feature-flags');
  });

  test('event log', async ({ page }) => {
    await open(page, '/catalog/items/ks-70001', 'requester', (p) => p.getByRole('dialog'));
    await page.getByRole('button', { name: 'Add to draft request' }).click();
    await expect(page.getByText(/to your draft request/)).toBeVisible();
    await page.getByRole('button', { name: 'Back to catalog' }).click();
    await page.getByLabel('Signed in as').selectOption('admin');
    await page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'Event log' })
      .click();
    await expect(page.getByText(/sent to the draft request/)).toBeVisible();
    await page.mouse.move(0, 0);
    // Wait for the role toast to leave.
    await expect(page.getByText('Now viewing as Jordan Lee')).toBeHidden({ timeout: 10_000 });
    await shot(page, 'event-log');
  });

  test('contained module crash', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('procura.flags.v1', JSON.stringify({ 'demo.crash-catalog': true }));
    });
    await open(page, '/catalog', 'admin');
    await expect(page.getByRole('heading', { name: 'Catalog stopped working' })).toBeVisible();
    await shot(page, 'module-crash');
  });
});

test.describe('mobile', () => {
  test.use({ viewport: MOBILE, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });

  test('catalog', async ({ page }) => {
    await open(page, '/catalog', 'requester');
    await page.getByRole('table').scrollIntoViewIfNeeded();
    await shot(page, 'catalog-mobile');
  });

  test('approvals', async ({ page }) => {
    await open(page, '/requests/approvals', 'approver');
    await shot(page, 'approvals-mobile');
  });
});
