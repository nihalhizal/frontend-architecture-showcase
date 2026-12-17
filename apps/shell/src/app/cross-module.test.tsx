import type { FeatureModule, ModuleRuntime } from '@procura/contracts';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { interact, renderApp } from '../test/render-app.tsx';
import { appRegistry } from './modules.ts';

const addButton = () => screen.findByRole('button', { name: 'Add to draft request' });

// Warm the module chunks: a suspended render only resumes if its promise settles
// inside an awaited act, and a first, cold dynamic import can take longer than that.
beforeAll(async () => {
  await Promise.all(appRegistry.modules.map((module) => module.load()));
});

describe('catalog → requests event flow', () => {
  it('adds an item to the draft before the requests screens were ever opened', async () => {
    await renderApp({ path: '/catalog/items/ks-70001', role: 'requester' });
    await interact(async () => userEvent.click(await addButton()));

    expect(
      await screen.findByText('Added 1 × Nitrile gloves, size S to your draft request (1 item).'),
    ).toBeInTheDocument();

    await interact(() => userEvent.keyboard('{Escape}'));
    const nav = screen.getByRole('navigation', { name: 'Primary' });
    await interact(() => userEvent.click(within(nav).getByRole('link', { name: 'My requests' })));
    expect(await screen.findByText('1 item · $12.29 · not submitted yet')).toBeInTheDocument();
  });

  it('only offers adding to roles that can create requests', async () => {
    await renderApp({ path: '/catalog/items/ks-70001', role: 'approver' });
    await screen.findByRole('dialog', { name: 'Nitrile gloves, size S' });
    expect(screen.queryByRole('button', { name: 'Add to draft request' })).not.toBeInTheDocument();
  });

  it('tells the visitor when the requests module is switched off', async () => {
    await renderApp({
      path: '/catalog/items/ks-70001',
      role: 'requester',
      flags: { 'module.requests': false },
    });
    await interact(async () => userEvent.click(await addButton()));
    expect(
      await screen.findByText('Purchase requests are unavailable right now'),
    ).toBeInTheDocument();
  });
});

describe('module background work', () => {
  function fixture(background: FeatureModule['background']): FeatureModule {
    return {
      id: 'requests',
      displayName: 'Requests',
      description: 'Fixture',
      basePath: '/requests',
      requiredPermissions: ['requests:create'],
      navigation: [],
      load: () => Promise.resolve({ default: () => null }),
      ...(background ? { background } : {}),
    };
  }

  it('runs only while the module is available, and stops on role change', async () => {
    const cleanup = vi.fn();
    const runtimes: ModuleRuntime[] = [];
    const background = vi.fn((runtime: ModuleRuntime) => {
      runtimes.push(runtime);
      return cleanup;
    });
    await renderApp({ role: 'requester', modules: [fixture(background)] });

    expect(background).toHaveBeenCalledTimes(1);
    expect(runtimes[0]!.currentUserId()).toBe('usr-req-01');

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Signed in as' }),
      'approver',
    );
    await waitFor(() => {
      expect(cleanup).toHaveBeenCalledTimes(1);
    });
    expect(background).toHaveBeenCalledTimes(1);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Signed in as' }), 'admin');
    await waitFor(() => {
      expect(background).toHaveBeenCalledTimes(2);
    });
    expect(runtimes[1]!.currentUserId()).toBe('usr-adm-01');
  });

  it('keeps the console running when a background hook throws', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await renderApp({
      role: 'requester',
      modules: [
        fixture(() => {
          throw new Error('boom');
        }),
      ],
    });
    expect(screen.getByRole('heading', { level: 1, name: 'Console overview' })).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledWith(
      '[procura] background work of module "requests" failed to start',
      expect.any(Error),
    );
    consoleError.mockRestore();
  });
});
