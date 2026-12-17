import { DEMO_USERS } from '@procura/contracts';
import { REQUESTS_API } from '@procura/contracts/api';
import { expectNoA11yViolations } from '@procura/ui/testing';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderAdmin } from './test/render-admin.tsx';
import { mockServer } from './test/setup.ts';

const switchFor = (label: string) => screen.getByRole('switch', { name: label });

describe('roles & permissions', () => {
  it('shows the permission matrix from the contract and marks the viewer’s role', async () => {
    const { container } = renderAdmin();
    const table = screen.getByRole('table', { name: 'Permissions by role' });
    const row = within(table).getByRole('row', { name: /requests:approve/ });
    expect(
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['Not allowed', 'Allowed', 'Allowed']);
    expect(
      within(table).getByRole('columnheader', { name: /^Administrator\s*\(you\)$/ }),
    ).toBeInTheDocument();
    expect(screen.getByText('Robin Hale')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});

describe('feature flags', () => {
  it('applies a flag at once and restores defaults', async () => {
    const user = userEvent.setup();
    const { platform, container } = renderAdmin('/admin/flags');
    await expectNoA11yViolations(container);

    await user.click(switchFor('Requests module'));
    expect(platform.flags.isEnabled('module.requests')).toBe(false);
    expect(switchFor('Requests module')).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText('Changed')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Restore defaults' }));
    expect(platform.flags.isEnabled('module.requests')).toBe(true);
    expect(screen.getByRole('button', { name: 'Restore defaults' })).toBeDisabled();
  });

  it('asks before switching off its own module, and can be cancelled', async () => {
    const user = userEvent.setup();
    const { platform } = renderAdmin('/admin/flags');

    await user.click(switchFor('Admin module'));
    const dialog = screen.getByRole('dialog', { name: 'Turn off the admin module?' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(platform.flags.isEnabled('module.admin')).toBe(true);

    await user.click(switchFor('Admin module'));
    await user.click(screen.getByRole('button', { name: 'Turn off' }));
    expect(platform.flags.isEnabled('module.admin')).toBe(false);
  });

  it('confirms the crash demo and links to the catalog', async () => {
    const user = userEvent.setup();
    const { platform } = renderAdmin('/admin/flags');
    await user.click(switchFor('Simulate catalog crash'));
    await user.click(screen.getByRole('button', { name: 'Turn on' }));
    expect(platform.flags.isEnabled('demo.crash-catalog')).toBe(true);
    expect(screen.getByRole('link', { name: 'Open the catalog' })).toHaveAttribute(
      'href',
      '/catalog',
    );

    // Turning it off needs no confirmation.
    await user.click(switchFor('Simulate catalog crash'));
    expect(platform.flags.isEnabled('demo.crash-catalog')).toBe(false);
  });

  it('resets the demo data after confirmation', async () => {
    const draft = () =>
      fetch(`http://localhost:3000${REQUESTS_API.draft}`, {
        headers: mockServer.authHeaders(DEMO_USERS.requester.id),
      }).then((response) => response.json() as Promise<{ lines: unknown[] }>);
    await fetch(`http://localhost:3000${REQUESTS_API.draftLines}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...mockServer.authHeaders(DEMO_USERS.requester.id),
      },
      body: JSON.stringify({ productId: 'ks-70001', quantity: 1 }),
    });
    expect((await draft()).lines).toHaveLength(1);

    const user = userEvent.setup();
    renderAdmin('/admin/flags');
    await user.click(screen.getByRole('button', { name: 'Reset demo data' }));
    const dialog = screen.getByRole('dialog', { name: 'Reset the demo data?' });
    await user.click(within(dialog).getByRole('button', { name: 'Reset data' }));

    expect(await screen.findByText('Demo data reset')).toBeInTheDocument();
    expect((await draft()).lines).toHaveLength(0);
  });

  it('is closed to admins without flags:manage', () => {
    renderAdmin('/admin/flags', { role: 'approver' });
    expect(screen.getByText('Your role cannot manage flags')).toBeInTheDocument();
  });
});

describe('event log', () => {
  it('shows events live, filters by type and clears', async () => {
    const user = userEvent.setup();
    const { platform } = renderAdmin('/admin/events');
    expect(screen.getByText('Nothing recorded yet')).toBeInTheDocument();

    act(() => {
      platform.events.emit('requests/item-added', {
        productId: 'ks-70001',
        sku: 'KS-70001',
        name: 'Nitrile gloves, size S',
        unitPrice: { amountMinor: 1229, currency: 'USD' },
        quantity: 2,
      });
      platform.session.switchRole('approver');
    });

    expect(
      screen.getByText('2 × Nitrile gloves, size S (KS-70001) sent to the draft request'),
    ).toBeInTheDocument();
    expect(screen.getByText('Role changed from Administrator to Approver')).toBeInTheDocument();
    expect(screen.getByText('Catalog → Requests')).toBeInTheDocument();

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Event type' }),
      'session/role-changed',
    );
    expect(screen.getByText('Showing 1 of 2, newest first.')).toBeInTheDocument();
    expect(screen.queryByText(/sent to the draft request/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear log' }));
    await waitFor(() => {
      expect(screen.getByText('No events recorded yet.')).toBeInTheDocument();
    });
  });
});
