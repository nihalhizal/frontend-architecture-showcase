import { expect, type Page } from '@playwright/test';

export type DemoRole = 'requester' | 'approver' | 'admin';

/** Switches the demo persona with the header control, as a visitor would. */
const PERSONAS: Record<DemoRole, string> = {
  requester: 'Robin Hale',
  approver: 'Sam Ortiz',
  admin: 'Jordan Lee',
};

export async function switchRole(page: Page, role: DemoRole) {
  await page.getByLabel('Viewing as').selectOption(role);
  await expect(page.getByText(`Now viewing as ${PERSONAS[role]}`)).toBeVisible();
}

/** Opens the primary navigation (a menu on small screens) and follows a link. */
const NAV_MENU_BREAKPOINT = 896; // 56rem: below this the navigation is a menu panel

export async function navigateTo(page: Page, name: string) {
  // Decide by viewport, not by probing the button: right after a dialog closes
  // the page can still be hidden from the accessibility tree for a moment.
  if ((page.viewportSize()?.width ?? NAV_MENU_BREAKPOINT) < NAV_MENU_BREAKPOINT) {
    await page.getByRole('button', { name: 'Open navigation' }).click();
  }
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name }).click();
}
