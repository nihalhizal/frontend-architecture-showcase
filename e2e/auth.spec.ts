import { expect, type Page, test } from '@playwright/test';
import { navigateTo, openAs, signIn } from './support.ts';

/*
 * Mock sign-in and session handling against the production build. The mock
 * API's handlers run in the page, so page.clock moves both the client's
 * timers and the server's notion of token expiry.
 *
 * Fast demo timing: access token 30 s, refresh token 3 min,
 * idle warning after 60 s, idle sign-out after 90 s.
 */

/** Counts token refreshes and rejected API calls as the page makes them. */
const watchAuth = (page: Page) => {
  const seen = { refreshes: 0, rejected: 0 };
  page.on('request', (request) => {
    if (request.method() === 'POST' && request.url().endsWith('/api/auth/refresh')) {
      seen.refreshes += 1;
    }
  });
  page.on('response', (response) => {
    if (response.status() === 401 && !response.url().includes('/api/auth/')) seen.rejected += 1;
  });
  return seen;
};

test('a signed-out visitor signs in and returns to the page they asked for @mobile', async ({
  page,
}) => {
  await page.goto('/requests/approvals?status=pending');
  await expect(page).toHaveURL(/\/login\?returnTo=/);

  await signIn(page, 'approver');
  await expect(page).toHaveURL(/\/requests\/approvals\?status=pending$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Approvals' })).toBeVisible();
});

test('expired access tokens are refreshed once for concurrent requests', async ({ page }) => {
  await page.clock.install();
  await page.goto('/catalog');
  // Let the catalog's requests finish first, so none is in flight when the clock jumps.
  const catalogLoaded = page.waitForResponse((response) =>
    response.url().endsWith('/api/catalog/overview'),
  );
  await signIn(page, 'requester', { timing: 'fast' });
  await catalogLoaded;
  const auth = watchAuth(page);

  // Past the 30 s access token, still inside the 60 s idle warning.
  await page.clock.fastForward('00:40');
  // My requests loads the draft and the request list at the same time: both are
  // rejected with the expired token, and a single refresh serves both retries.
  const listRetried = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/requests' && response.ok(),
  );
  await navigateTo(page, 'My requests');
  await listRetried;
  await expect(page.getByRole('heading', { level: 1, name: 'My requests' })).toBeVisible();

  expect(auth.rejected).toBeGreaterThanOrEqual(2);
  expect(auth.refreshes).toBe(1);
});

test('a refused refresh token sends the visitor to sign in and back', async ({ page }) => {
  await openAs(page, '/catalog?q=gloves', 'requester');
  await expect(page.getByRole('table').getByRole('row').nth(1)).toBeVisible();

  // The mock server forgets every session, as if the refresh token had expired.
  await page.evaluate(() => {
    localStorage.removeItem('procura.mock-auth.v1');
  });
  await page.reload();

  await expect(page).toHaveURL(/\/login\?returnTo=%2Fcatalog%3Fq%3Dgloves$/);
  await expect(page.getByRole('status')).toHaveText(/Your session expired/);
  await signIn(page, 'requester');
  await expect(page).toHaveURL(/\/catalog\?q=gloves$/);
});

test('inactivity opens a warning that can extend the session, then signs out', async ({ page }) => {
  await page.clock.install();
  await page.goto('/catalog');
  await signIn(page, 'requester', { timing: 'fast' });
  await expect(page.getByRole('heading', { level: 1, name: 'Product catalog' })).toBeVisible();

  await page.clock.fastForward('01:00');
  const warning = page.getByRole('alertdialog', { name: 'Are you still there?' });
  await expect(warning).toBeVisible();
  await expect(warning.getByRole('button', { name: 'Stay signed in' })).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(warning).toBeHidden();

  await page.clock.fastForward('01:00');
  await expect(warning).toBeVisible();
  await page.clock.fastForward('00:31');
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fcatalog$/);
  await expect(page.getByRole('status')).toHaveText(/signed out after a period of inactivity/);
});
