import { expect, test } from '@playwright/test';
import { navigateTo, switchRole } from './support.ts';

test('an administrator crashes the catalog on purpose and restores it', async ({ page }) => {
  await page.goto('/');
  await switchRole(page, 'admin');
  await navigateTo(page, 'Feature flags');

  await page.getByRole('switch', { name: 'Simulate catalog crash' }).click();
  await page.getByRole('button', { name: 'Turn on' }).click();
  await page.getByRole('link', { name: 'Open the catalog' }).click();
  await expect(page.getByRole('heading', { name: 'Catalog stopped working' })).toBeVisible();

  await navigateTo(page, 'Feature flags');
  await page.getByRole('button', { name: 'Restore defaults' }).click();
  await navigateTo(page, 'Product catalog');
  await expect(page.getByRole('heading', { level: 1, name: 'Product catalog' })).toBeVisible();
});

test('the event log shows what modules told each other', async ({ page }) => {
  await page.goto('/catalog/items/ks-70001');
  await page.getByRole('button', { name: 'Add to draft request' }).click();
  await expect(page.getByText(/to your draft request \(1 item\)/)).toBeVisible();
  await page.getByRole('button', { name: 'Back to catalog' }).click();

  // Same page load: the platform recorded the events before the admin module existed.
  await switchRole(page, 'admin');
  await navigateTo(page, 'Event log');
  await expect(
    page.getByText('1 × Nitrile gloves, size S (KS-70001) sent to the draft request'),
  ).toBeVisible();
  await expect(page.getByText('Role changed from Requester to Administrator')).toBeVisible();
});

test('turning a module off removes it everywhere at once', async ({ page }) => {
  await page.goto('/');
  await switchRole(page, 'admin');
  await navigateTo(page, 'Feature flags');
  await page.getByRole('switch', { name: 'Requests module' }).click();

  const nav = page.getByRole('navigation', { name: 'Primary' });
  await expect(nav.getByRole('link', { name: 'My requests', includeHidden: true })).toHaveCount(0);
  await page.goto('/requests');
  await expect(page.getByRole('heading', { name: 'Requests is turned off' })).toBeVisible();
});
