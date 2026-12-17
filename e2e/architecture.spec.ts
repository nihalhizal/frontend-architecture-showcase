import { expect, test } from '@playwright/test';
import { navigateTo, openAs } from './support.ts';

test('each module is a separate chunk, loaded on first visit', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
  });

  // An administrator lands on /admin, so the catalog has not been loaded yet.
  await openAs(page, '/', 'admin');
  await expect(page.getByRole('heading', { level: 1, name: 'Roles & permissions' })).toBeVisible();
  const beforeVisit = scripts.length;

  await navigateTo(page, 'Product catalog');
  await expect(page.getByRole('heading', { level: 1, name: 'Product catalog' })).toBeVisible();
  expect(scripts.length).toBeGreaterThan(beforeVisit);
});

test('a crashing module is contained and the rest of the console keeps working', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('procura.flags.v1', JSON.stringify({ 'demo.crash-catalog': true }));
  });
  await openAs(page, '/catalog', 'requester');
  await expect(page.getByRole('heading', { name: 'Catalog stopped working' })).toBeVisible();

  await navigateTo(page, 'My requests');
  await expect(page.getByRole('heading', { level: 1, name: 'My requests' })).toBeVisible();
});

test('permissions shape navigation and are enforced on direct links', async ({ page }) => {
  // Signing in with a returnTo the role cannot open lands on the role's own start page.
  await openAs(page, '/admin', 'requester');
  await expect(page).toHaveURL(/\/catalog$/);

  // A direct link still reaches the module gate, which explains the missing permission.
  await page.goto('/admin');
  await expect(
    page.getByRole('heading', { name: 'You don’t have access to Administration' }),
  ).toBeVisible();

  await page.goto('/requests/approvals');
  await expect(page.getByText('Your role cannot approve requests')).toBeVisible();
});

test('a switched-off module cannot receive catalog items', async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('procura.flags.v1', JSON.stringify({ 'module.requests': false }));
  });
  await openAs(page, '/catalog/items/ks-70001', 'requester');
  await page.getByRole('button', { name: 'Add to draft request' }).click();
  await expect(page.getByText('Purchase requests are unavailable right now')).toBeVisible();
});
