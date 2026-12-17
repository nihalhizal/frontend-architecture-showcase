import { DEMO_USERS } from '@procura/contracts';
import { signedInStorage } from '@procura/platform/testing';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { interact, renderApp } from '../test/render-app.tsx';
import { mockServer } from '../test/setup.ts';

const signInAs = async (name: string) => {
  await interact(() =>
    userEvent.click(screen.getByRole('button', { name: new RegExp(`Sign in as ${name}`) })),
  );
};

describe('sign-in and role-based routing', () => {
  it('sends a signed-out visitor to sign in, then back to the page they asked for', async () => {
    const { router } = await renderApp({ role: null, path: '/requests/approvals?status=pending' });

    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toBe(
      `?returnTo=${encodeURIComponent('/requests/approvals?status=pending')}`,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Sign in to the demo' })).toBeVisible();

    await signInAs(DEMO_USERS.approver.name);

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/requests/approvals');
    });
    expect(router.state.location.search).toBe('?status=pending');
  });

  it('lands each role on its own start page', async () => {
    const { router } = await renderApp({ role: null, path: '/login' });
    await signInAs(DEMO_USERS.admin.name);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/admin');
    });
  });

  it('ignores a returnTo the role may not open', async () => {
    const { router } = await renderApp({ role: null, path: '/admin/flags' });
    await signInAs(DEMO_USERS.requester.name);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/catalog');
    });
  });

  it('signs out to the sign-in page without a returnTo', async () => {
    const { router } = await renderApp({ path: '/catalog' });
    await interact(() => userEvent.click(screen.getByRole('button', { name: 'Sign out' })));
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toBe('');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('session expiry', () => {
  it('returns to sign-in, explains why, and comes back after signing in again', async () => {
    // A stored session whose refresh token the server no longer accepts, as after expiry.
    const tokens = mockServer.signIn(DEMO_USERS.requester.id);
    mockServer.auth.logout(tokens.refreshToken);
    const { router } = await renderApp({
      role: null,
      storage: signedInStorage(tokens),
      path: '/catalog?q=gloves',
    });

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/login');
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Your session expired');

    await signInAs(DEMO_USERS.requester.name);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/catalog');
    });
    expect(router.state.location.search).toBe('?q=gloves');
  });
});

describe('inactivity timeout', () => {
  // The dialog is lazy in the app; load it up front so the test times the session, not the transform.
  beforeAll(async () => {
    await import('./SessionTimeoutDialog.tsx');
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('warns in an alertdialog, can be extended, and signs out when ignored', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ['setTimeout', 'setInterval', 'Date'] });
    const { router } = await renderApp({ path: '/', timing: 'fast' });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    // The dialog's code loads on first use.
    const dialog = await screen.findByRole('alertdialog', { name: 'Are you still there?' });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Stay signed in' })).toHaveFocus();
    });
    expect(dialog).toHaveTextContent('Signing you out in 0:30');

    await interact(() => userEvent.click(screen.getByRole('button', { name: 'Stay signed in' })));
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(90_000);
    });
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/login');
    });
    expect(screen.getByRole('status')).toHaveTextContent('signed out after a period of inactivity');
  }, 15_000); // About three simulated minutes with a per-second countdown: slower than the default 5 s under a full parallel run.
});
