import { expect, test } from '@playwright/test';
import { navigateTo, openAs, switchRole } from '../support.ts';

const REMOTE = 'http://localhost:4174';

test('the admin screens load from the remote and share the shell’s runtime', async ({ page }) => {
  const remoteFiles: string[] = [];
  page.on('response', (response) => {
    if (response.url().startsWith(REMOTE)) remoteFiles.push(response.url().slice(REMOTE.length));
  });

  await openAs(page, '/', 'requester');
  await switchRole(page, 'admin');
  await navigateTo(page, 'Feature flags');
  await expect(page.getByRole('heading', { level: 1, name: 'Feature flags' })).toBeVisible();
  expect(remoteFiles).toContain('/remoteEntry.js');

  // Same platform instance: a flag switched inside the remote changes the shell's navigation,
  // and the toast appears through the shell's own toast region.
  await page.getByRole('switch', { name: 'Requests module' }).click();
  await expect(page.getByText('Requests module off')).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Primary' });
  await expect(nav.getByRole('link', { name: 'My requests', includeHidden: true })).toHaveCount(0);

  // Same event bus: the remote's event log saw the role change made in the shell.
  await navigateTo(page, 'Event log');
  await expect(page.getByText('Role changed from Requester to Administrator')).toBeVisible();

  // React, the router and react-query came from the shell, not from the remote's fallbacks.
  expect(remoteFiles.filter((file) => /react|router|tanstack/.test(file))).toEqual([]);
});

test('an unreachable remote is contained like any failed module', async ({ page, context }) => {
  await openAs(page, '/', 'requester');
  await switchRole(page, 'admin');
  // Load the catalog while online. Its chunk is part of the shell build, and
  // its data comes from the mock API's service worker, which needs no network.
  await navigateTo(page, 'Product catalog');
  await expect(page.getByRole('table').getByRole('row').nth(1)).toBeVisible();

  // page.route() cannot block the remote: the mock API's service worker
  // fetches it on the page's behalf. Going offline cuts that path too.
  await context.setOffline(true);
  await navigateTo(page, 'Roles & permissions');
  await expect(page.getByRole('heading', { name: 'Administration stopped working' })).toBeVisible();

  // The rest of the console keeps working.
  await navigateTo(page, 'Product catalog');
  await expect(page.getByRole('table').getByRole('row').nth(1)).toBeVisible();

  // Back on the admin page, still offline: the shell retries on navigation and fails again.
  await navigateTo(page, 'Roles & permissions');
  await expect(page.getByRole('heading', { name: 'Administration stopped working' })).toBeVisible();

  // Once the remote is reachable again, "Try again" loads it in place.
  await context.setOffline(false);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('table', { name: 'Permissions by role' })).toBeVisible();
});
