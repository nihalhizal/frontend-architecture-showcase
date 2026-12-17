import type { FeatureModule, FeatureModuleEntry } from '@procura/contracts';
import { expectNoA11yViolations } from '@procura/ui/testing';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { interact, renderApp } from '../test/render-app.tsx';

function fixtureCatalog(load: FeatureModule['load']): FeatureModule {
  return {
    id: 'catalog',
    displayName: 'Catalog',
    description: 'Fixture module',
    basePath: '/catalog',
    requiredPermissions: [],
    navigation: [{ label: 'Catalog', path: '/catalog', icon: 'catalog' }],
    load,
  };
}

const primaryNav = () => screen.getByRole('navigation', { name: 'Primary' });
const navLinkNames = () =>
  within(primaryNav())
    .getAllByRole('link')
    .map((link) => link.textContent);

describe('overview', () => {
  it('lists every module with the current role’s access', async () => {
    await renderApp({ role: 'requester' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Console overview' }),
    ).toBeInTheDocument();
    const modules = within(screen.getByRole('region', { name: 'Modules' }));
    const admin = modules.getByRole('heading', { name: 'Administration' }).closest('li')!;
    expect(within(admin).getByText('No access')).toBeInTheDocument();
    expect(within(admin).getByText('Needs admin:access.')).toBeInTheDocument();
    const catalog = modules.getByRole('heading', { name: 'Catalog' }).closest('li')!;
    expect(within(catalog).getByRole('link', { name: 'Product catalog' })).toHaveAttribute(
      'href',
      '/catalog',
    );
  });

  it('has no axe violations', async () => {
    const { container } = await renderApp({ role: 'admin' });
    await screen.findByRole('heading', { level: 1, name: 'Console overview' });
    await expectNoA11yViolations(container);
  });
});

describe('navigation from manifests', () => {
  it.each([
    ['requester', ['Overview', 'Product catalog', 'My requests']],
    ['approver', ['Overview', 'Product catalog', 'Approvals']],
    [
      'admin',
      [
        'Overview',
        'Product catalog',
        'My requests',
        'Approvals',
        'Roles & permissions',
        'Feature flags',
        'Event log',
      ],
    ],
  ] as const)('shows the %s only what they may open', async (role, expected) => {
    await renderApp({ role });
    await screen.findByRole('navigation', { name: 'Primary' });
    expect(navLinkNames()).toEqual(expected);
  });

  it('hides a module whose feature flag is off', async () => {
    await renderApp({ role: 'admin', flags: { 'module.requests': false } });
    await screen.findByRole('navigation', { name: 'Primary' });
    expect(navLinkNames()).not.toContain('My requests');
    expect(navLinkNames()).not.toContain('Approvals');
  });

  it('marks the current page', async () => {
    await renderApp({ path: '/requests/approvals', role: 'approver' });
    const link = await within(primaryNav()).findByRole('link', { name: 'Approvals' });
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(within(primaryNav()).getByRole('link', { name: 'Overview' })).not.toHaveAttribute(
      'aria-current',
    );
  });
});

describe('role switching', () => {
  it('updates navigation and announces the new persona', async () => {
    await renderApp({ role: 'requester' });
    const switcher = await screen.findByRole('combobox', { name: 'Signed in as' });

    await userEvent.selectOptions(switcher, 'admin');

    expect(navLinkNames()).toContain('Feature flags');
    expect(await screen.findByText('Now viewing as Jordan Lee')).toBeInTheDocument();
  });

  it('turns an open module into an access page when the role loses permission', async () => {
    await renderApp({ path: '/admin/flags', role: 'admin' });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Feature flags' }),
    ).toBeInTheDocument();

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Signed in as' }),
      'requester',
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'You don’t have access to Administration' }),
    ).toBeInTheDocument();
    expect(screen.getByText('admin:access')).toBeInTheDocument();
  });
});

describe('module gate', () => {
  it('shows a loading state until the module chunk arrives', async () => {
    let finishLoading!: (entry: FeatureModuleEntry) => void;
    const chunk = new Promise<FeatureModuleEntry>((resolve) => {
      finishLoading = resolve;
    });
    await renderApp({ path: '/catalog', modules: [fixtureCatalog(() => chunk)] });

    expect(screen.getByRole('status')).toHaveTextContent('Loading Catalog…');
    await act(async () => {
      finishLoading({ default: () => <h1>Fixture catalog</h1> });
      await chunk;
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Fixture catalog' })).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('loads the real catalog module and titles the page', async () => {
    await renderApp({ path: '/catalog' });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Product catalog' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Catalog · Procura');
  });

  it('blocks a module turned off by a flag and can restore defaults', async () => {
    await renderApp({ path: '/catalog', flags: { 'module.catalog': false } });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Catalog is turned off' }),
    ).toBeInTheDocument();

    await interact(() =>
      userEvent.click(screen.getByRole('button', { name: 'Restore default flags' })),
    );

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Product catalog' }),
    ).toBeInTheDocument();
    expect(navLinkNames()).toContain('Product catalog');
  });

  it('shows a not-found page inside the layout for unknown URLs', async () => {
    await renderApp({ path: '/invoices/42' });
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Page not found' }),
    ).toBeInTheDocument();
    expect(screen.getByText('/invoices/42')).toBeInTheDocument();
    expect(primaryNav()).toBeInTheDocument();
  });
});

describe('module failure isolation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('contains a module that throws while rendering and recovers on retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { platform } = await renderApp({
      path: '/catalog',
      flags: { 'demo.crash-catalog': true },
    });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Catalog stopped working' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/simulated by the demo\.crash-catalog/);
    // The rest of the shell keeps working.
    expect(navLinkNames()).toContain('My requests');

    act(() => {
      platform.flags.setFlag('demo.crash-catalog', false);
    });
    await interact(() => userEvent.click(screen.getByRole('button', { name: 'Try again' })));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Product catalog' }),
    ).toBeInTheDocument();
  });

  it('retries a module chunk that failed to download', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('Failed to fetch dynamically imported module'))
      .mockResolvedValue({ default: () => <h1>Fixture catalog</h1> });

    await renderApp({ path: '/catalog', modules: [fixtureCatalog(load)] });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Failed to fetch dynamically imported module',
    );
    await interact(() => userEvent.click(screen.getByRole('button', { name: 'Try again' })));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fixture catalog' }),
    ).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });
});

describe('layout controls', () => {
  afterEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('opens and closes the mobile navigation with the keyboard', async () => {
    await renderApp();
    const toggle = await screen.findByRole('button', { name: 'Open navigation' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'primary-nav');

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAccessibleName('Close navigation');

    await userEvent.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('closes the mobile navigation after choosing a page', async () => {
    await renderApp();
    const toggle = await screen.findByRole('button', { name: 'Open navigation' });
    await userEvent.click(toggle);
    await interact(() =>
      userEvent.click(within(primaryNav()).getByRole('link', { name: 'My requests' })),
    );

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'My requests' }),
    ).toBeInTheDocument();
  });

  it('moves focus to the main region after navigation', async () => {
    await renderApp();
    const link = await within(primaryNav()).findByRole('link', { name: 'Product catalog' });
    await interact(() => userEvent.click(link));
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('switches and remembers the theme', async () => {
    await renderApp();
    await userEvent.click(await screen.findByRole('button', { name: 'Switch to dark theme' }));

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(localStorage.getItem('procura.theme.v1')).toBe('"dark"');
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument();
  });

  it('offers a skip link to the main content', async () => {
    await renderApp();
    expect(await screen.findByRole('link', { name: 'Skip to content' })).toHaveAttribute(
      'href',
      '#main',
    );
  });
});
