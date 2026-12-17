import { expect, test } from '@playwright/test';
import { navigateTo, openAs, switchRole } from './support.ts';

test('a request travels from catalog to approval and back @mobile', async ({ page }) => {
  // Requester finds an item and adds it to a draft from the catalog module.
  await openAs(page, '/catalog', 'requester');
  await page.getByRole('searchbox', { name: 'Search catalog' }).fill('nitrile');
  await expect(page).toHaveURL(/q=nitrile/);
  await page.getByRole('link', { name: 'Nitrile gloves, size S' }).first().click();

  const dialog = page.getByRole('dialog', { name: 'Nitrile gloves, size S' });
  await dialog.getByLabel(/Quantity/).fill('3');
  await dialog.getByRole('button', { name: 'Add to draft request' }).click();
  await expect(
    page.getByText('Added 3 × Nitrile gloves, size S to your draft request (1 item).'),
  ).toBeVisible();
  await dialog.getByRole('button', { name: 'Back to catalog' }).click();
  await expect(page).toHaveURL(/\/catalog\?q=nitrile$/);

  // The requests module, loaded for the first time now, already has the line.
  await navigateTo(page, 'My requests');
  await expect(page.getByText('1 item · $36.87 · not submitted yet')).toBeVisible();
  await page.getByRole('link', { name: 'Review and submit' }).click();

  await page.getByRole('button', { name: 'Submit for approval' }).click();
  await expect(page.getByText('Explain the need in at least 10 characters.')).toBeVisible();
  await page.getByLabel(/Why is this needed/).fill('Gloves for the spring deep clean.');
  await page.getByLabel(/Needed by/).fill('2099-03-01');
  await page.getByRole('button', { name: 'Submit for approval' }).click();

  await expect(page).toHaveURL(/\/requests\/PR-1029$/);
  await expect(page.getByText('Pending approval')).toBeVisible();

  // Data lives in the mock backend, and the session, so both survive a reload.
  await page.reload();
  await expect(page.getByText('Gloves for the spring deep clean.')).toBeVisible();

  // The approver finds it in the queue and approves it.
  await switchRole(page, 'approver');
  await navigateTo(page, 'Approvals');
  await page.getByRole('link', { name: 'PR-1029' }).click();
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByRole('heading', { name: 'Approved by Sam Ortiz' })).toBeVisible();

  // Back as the requester, the decision is visible.
  await switchRole(page, 'requester');
  await navigateTo(page, 'My requests');
  const row = page.getByRole('row').filter({ hasText: 'PR-1029' });
  await expect(row.getByText('Approved')).toBeVisible();
});

test('an approver cannot sign off a request above their limit', async ({ page }) => {
  await openAs(page, '/requests/approvals', 'approver');
  const row = page.getByRole('row').filter({ hasText: 'Needs administrator' });
  await row.getByRole('link').click();
  await expect(page.getByText('Requests over $5,000.00 need an administrator.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve' })).toHaveCount(0);

  await switchRole(page, 'admin');
  await page.getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByRole('heading', { name: 'Approved by Jordan Lee' })).toBeVisible();
});
