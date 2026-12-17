import { type AppEventMap, DEMO_USERS } from '@procura/contracts';
import { REQUESTS_API } from '@procura/contracts/api';
import { createEventBus, setHttpTransport } from '@procura/platform';
import { expectNoA11yViolations } from '@procura/ui/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, onTestFinished } from 'vitest';
import { requestsBackground } from './background.ts';
import { renderRequests } from './test/render-requests.tsx';
import { mockServer } from './test/setup.ts';

const base = 'http://localhost:3000';

async function addToDraft(productId: string, quantity: number, user = DEMO_USERS.requester.id) {
  const response = await fetch(`${base}${REQUESTS_API.draftLines}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...mockServer.authHeaders(user) },
    body: JSON.stringify({ productId, quantity }),
  });
  expect(response.ok).toBe(true);
}

const table = (name: string | RegExp) => screen.getByRole('table', { name });
const rows = (name: string | RegExp) =>
  within(table(name))
    .getAllByRole('row')
    .filter((row) => within(row).queryAllByRole('cell').length > 0);

describe('background listener', () => {
  it('adds catalog items to the current user’s draft and reports back', async () => {
    const events = createEventBus<AppEventMap>();
    const toasts: string[] = [];
    events.on('notifications/toast', ({ message }) => toasts.push(message));
    // Outside a platform, requestJson needs a transport that sends the access token.
    const restore = setHttpTransport((input, init) => {
      const headers = new Headers(init?.headers);
      for (const [name, value] of Object.entries(mockServer.authHeaders(DEMO_USERS.requester.id))) {
        headers.set(name, value);
      }
      return fetch(input, { ...init, headers });
    });
    onTestFinished(restore);
    const stop = requestsBackground({ events, currentUserId: () => DEMO_USERS.requester.id });

    events.emit('requests/item-added', {
      productId: 'ks-70001',
      sku: 'KS-70001',
      name: 'Nitrile gloves, size S',
      unitPrice: { amountMinor: 1229, currency: 'USD' },
      quantity: 2,
    });
    await waitFor(() => {
      expect(toasts).toEqual(['Added 2 × Nitrile gloves, size S to your draft request (1 item).']);
    });

    events.emit('requests/item-added', {
      productId: 'ks-00000',
      sku: 'KS-00000',
      name: 'Missing item',
      unitPrice: { amountMinor: 1, currency: 'USD' },
      quantity: 1,
    });
    await waitFor(() => {
      expect(toasts[1]).toMatch(/^Could not add Missing item: .*no longer in the catalog/);
    });

    stop();
    expect(events.listenerCount('requests/item-added')).toBe(0);
  });
});

describe('my requests', () => {
  it('lists own requests with the draft summary, and filters by status', async () => {
    const user = userEvent.setup();
    const { container, url } = renderRequests();
    expect(
      await screen.findByText(/Empty\. Add items from the product catalog/),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(rows('Your submitted requests').length).toBeGreaterThan(0);
    });
    for (const row of rows('Your submitted requests')) {
      expect(row).toHaveTextContent(/PR-\d{4}/);
    }
    await expectNoA11yViolations(container);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'rejected');
    expect(url()).toBe('/requests?status=rejected');
    await waitFor(() => {
      for (const row of rows('Your submitted requests')) expect(row).toHaveTextContent('Rejected');
    });
  });

  it('sends approvers to their queue', async () => {
    const { url } = renderRequests('/requests', { role: 'approver' });
    await screen.findByRole('heading', { level: 1, name: 'Approvals' });
    expect(url()).toBe('/requests/approvals');
  });
});

describe('draft request', () => {
  it('shows an empty state that points to the catalog', async () => {
    renderRequests('/requests/draft');
    expect(await screen.findByText('Your draft request is empty')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse the catalog' })).toHaveAttribute(
      'href',
      '/catalog',
    );
  });

  it('edits quantities, removes lines, validates and submits', async () => {
    await addToDraft('ks-70001', 1);
    await addToDraft('ks-70004', 2);
    const user = userEvent.setup();
    const { url, submitted, container } = renderRequests('/requests/draft');
    await screen.findByRole('table', { name: 'Items in your draft request' });
    expect(screen.getByText('$39.27')).toBeInTheDocument(); // 12.29 + 2 × 13.49
    await expectNoA11yViolations(container);

    const quantity = screen.getByRole('spinbutton', { name: 'Quantity of Nitrile gloves, size S' });
    await user.clear(quantity);
    await user.type(quantity, '0{Enter}');
    expect(await screen.findByText('Minimum 1.')).toBeInTheDocument();
    await user.clear(quantity);
    await user.type(quantity, '3{Enter}');
    await screen.findByText('$63.85');

    await user.click(screen.getByRole('button', { name: /Remove Nitrile gloves, size M/ }));
    await screen.findByText('Removed Nitrile gloves, size M from the draft');
    expect(rows('Items in your draft request')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Submit for approval' }));
    expect(screen.getByText('Explain the need in at least 10 characters.')).toBeInTheDocument();
    expect(screen.getByText('Choose the date you need the items by.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Why is this needed/ })).toHaveAttribute(
      'aria-invalid',
      'true',
    );

    await user.type(
      screen.getByRole('textbox', { name: /Why is this needed/ }),
      'Gloves for the spring clean.',
    );
    await user.type(screen.getByLabelText(/Needed by/), '2099-01-15');
    await user.click(screen.getByRole('button', { name: 'Submit for approval' }));

    await waitFor(() => {
      expect(url()).toBe('/requests/PR-1029');
    });
    expect(await screen.findByText('PR-1029 submitted for approval')).toBeInTheDocument();
    expect(await screen.findByText('Gloves for the spring clean.')).toBeInTheDocument();
    expect(screen.getByText('Pending approval')).toBeInTheDocument();
    expect(submitted).toEqual([
      { requestId: 'PR-1029', itemCount: 1, total: { amountMinor: 3687, currency: 'USD' } },
    ]);
  });

  it('is closed to roles that cannot create requests', async () => {
    renderRequests('/requests/draft', { role: 'approver' });
    expect(await screen.findByText('Your role cannot create requests')).toBeInTheDocument();
  });
});

describe('approvals', () => {
  it('queues colleagues’ pending requests and flags ones over the limit', async () => {
    const { container } = renderRequests('/requests/approvals', { role: 'approver' });
    await waitFor(() => {
      expect(rows('Requests for approval').length).toBeGreaterThan(0);
    });
    expect(screen.getByText(/requests? waiting/)).toBeInTheDocument();
    expect(screen.getByText('Needs administrator')).toBeInTheDocument();
    expect(screen.getByText(/1 request over your limit/)).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('is closed to requesters', async () => {
    renderRequests('/requests/approvals');
    expect(await screen.findByText('Your role cannot approve requests')).toBeInTheDocument();
  });

  it('approves, and requires a note to reject', async () => {
    const user = userEvent.setup();
    renderRequests('/requests/PR-1020', { role: 'approver' });
    await screen.findByRole('heading', { name: 'Your decision' });

    await user.click(screen.getByRole('button', { name: 'Reject' }));
    expect(screen.getByText('Tell the requester why, in a few words.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Approve' }));
    expect(
      await screen.findByRole('heading', { name: 'Approved by Sam Ortiz' }),
    ).toBeInTheDocument();
    expect(screen.getByText('PR-1020 approved')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  });

  it('rejects with a note the requester can read', async () => {
    const user = userEvent.setup();
    const first = renderRequests('/requests/PR-1022', { role: 'approver' });
    await screen.findByRole('heading', { name: 'Your decision' });
    await user.type(
      screen.getByRole('textbox', { name: /Note to the requester/ }),
      'Please merge with PR-1025.',
    );
    await user.click(screen.getByRole('button', { name: 'Reject' }));
    await screen.findByRole('heading', { name: 'Rejected by Sam Ortiz' });
    first.unmount();

    renderRequests('/requests/PR-1022');
    expect(
      await screen.findByRole('heading', { name: 'Rejected by Sam Ortiz' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Please merge with PR-1025.')).toBeInTheDocument();
  });

  it('explains why an approver cannot decide a large request', async () => {
    renderRequests('/requests/PR-1026', { role: 'approver' });
    expect(
      await screen.findByText('Requests over $5,000.00 need an administrator.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  });

  it('reports requests the viewer may not see as missing', async () => {
    renderRequests('/requests/PR-1021');
    expect(await screen.findByText('Request PR-1021 was not found')).toBeInTheDocument();
  });
});
