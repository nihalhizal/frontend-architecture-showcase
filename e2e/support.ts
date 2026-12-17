import { expect, type Page } from '@playwright/test';

export type DemoRole = 'requester' | 'approver' | 'admin';

export const PERSONAS: Record<DemoRole, string> = {
  requester: 'Robin Hale',
  approver: 'Sam Ortiz',
  admin: 'Jordan Lee',
};

/** On the sign-in page: signs in as a demo user and waits to leave the page. */
export async function signIn(
  page: Page,
  role: DemoRole,
  { timing }: { timing?: 'standard' | 'fast' } = {},
) {
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in to the demo' })).toBeVisible();
  if (timing) await page.getByLabel('Demo timing').selectOption(timing);
  await page.getByRole('button', { name: `Sign in as ${PERSONAS[role]}` }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/**
 * Opens a page as a demo user. Every page needs sign-in, so the visit goes
 * through the sign-in page and comes back (or to the role's landing page
 * when the role cannot open it).
 */
export async function openAs(page: Page, path: string, role: DemoRole = 'requester') {
  await page.goto(path);
  await signIn(page, role);
}

/** Signs in as another demo user with the header control, as a visitor would. */
export async function switchRole(page: Page, role: DemoRole) {
  await page.getByLabel('Signed in as').selectOption(role);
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
