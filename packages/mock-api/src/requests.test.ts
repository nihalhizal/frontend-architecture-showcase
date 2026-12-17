import { DEMO_USERS } from '@procura/contracts';
import {
  APPROVER_LIMIT_MINOR,
  DEMO_API,
  DraftRequestSchema,
  PurchaseRequestSchema,
  RequestListSchema,
  REQUESTS_API,
} from '@procura/contracts/api';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { generateCatalog } from './catalog-data.ts';
import { createRequestsDb } from './requests-db.ts';
import { createMockServer } from './node.ts';

const NOW = Date.parse('2026-12-11T10:00:00Z');
const server = createMockServer({ now: () => NOW });
const base = 'http://procura.test';
const requester = DEMO_USERS.requester.id;
const approver = DEMO_USERS.approver.id;
const admin = DEMO_USERS.admin.id;

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterEach(() => {
  server.resetData();
});
afterAll(() => {
  server.close();
});

async function api(
  path: string,
  user: string | null,
  init: { method?: string; body?: unknown } = {},
) {
  const response = await fetch(`${base}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(user ? server.authHeaders(user) : {}),
    },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
  });
  return { status: response.status, body: (await response.json()) as unknown };
}

const fieldsOf = (body: unknown) =>
  (body as { error: { fields?: Record<string, string> } }).error.fields;

async function submitDraft(user = requester, productId = 'ks-70001') {
  await api(REQUESTS_API.draftLines, user, { method: 'POST', body: { productId, quantity: 2 } });
  await api(REQUESTS_API.draft, user, {
    method: 'PATCH',
    body: { justification: 'Restock for the spring clean.', neededBy: '2027-01-15' },
  });
  return api(REQUESTS_API.submit, user, { method: 'POST' });
}

describe('authorization', () => {
  it('requires a valid access token', async () => {
    expect((await api(REQUESTS_API.list, null)).status).toBe(401);
    const forged = await fetch(`${base}${REQUESTS_API.list}`, {
      headers: { Authorization: 'Bearer at_forged' },
    });
    expect(forged.status).toBe(401);
  });

  it('enforces permissions on the server, not only in the UI', async () => {
    expect((await api(`${REQUESTS_API.list}?scope=approvals`, requester)).status).toBe(403);
    expect((await api(REQUESTS_API.draft, approver)).status).toBe(403);
  });

  it('hides other people’s requests from requesters', async () => {
    const queue = RequestListSchema.parse(
      (await api(`${REQUESTS_API.list}?scope=approvals`, approver)).body,
    );
    const someoneElses = queue.items.find((item) => item.requester.id !== requester)!;
    expect((await api(REQUESTS_API.detail(someoneElses.id), requester)).status).toBe(404);
    expect((await api(REQUESTS_API.detail(someoneElses.id), approver)).status).toBe(200);
  });
});

describe('lists', () => {
  it('returns only the caller’s own requests, newest first', async () => {
    const { items } = RequestListSchema.parse((await api(REQUESTS_API.list, requester)).body);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((item) => item.requester.id === requester)).toBe(true);
    const dates = items.map((item) => item.submittedAt);
    expect(dates).toEqual(dates.toSorted().reverse());
  });

  it('queues colleagues’ pending requests oldest first, with status filters', async () => {
    const { items } = RequestListSchema.parse(
      (await api(`${REQUESTS_API.list}?scope=approvals&status=pending`, approver)).body,
    );
    expect(items.every((item) => item.status === 'pending')).toBe(true);
    const dates = items.map((item) => item.submittedAt);
    expect(dates).toEqual(dates.toSorted());
    expect(items.some((item) => item.total.amountMinor > APPROVER_LIMIT_MINOR)).toBe(true);
  });
});

describe('draft and submit', () => {
  it('adds lines with catalog prices, merges repeats and enforces minimum quantities', async () => {
    await api(REQUESTS_API.draftLines, requester, {
      method: 'POST',
      body: { productId: 'ks-70001', quantity: 2 },
    });
    const merged = await api(REQUESTS_API.draftLines, requester, {
      method: 'POST',
      body: { productId: 'ks-70001', quantity: 3 },
    });
    const draft = DraftRequestSchema.parse(merged.body);
    expect(draft.lines).toHaveLength(1);
    expect(draft.lines[0]).toMatchObject({ quantity: 5, unitPrice: { amountMinor: 1229 } });
    expect(draft.total.amountMinor).toBe(5 * 1229);

    const unknown = await api(REQUESTS_API.draftLines, requester, {
      method: 'POST',
      body: { productId: 'ks-00000', quantity: 1 },
    });
    expect(unknown.status).toBe(422);
    const tooMany = await api(REQUESTS_API.draftLine('ks-70001'), requester, {
      method: 'PATCH',
      body: { quantity: 10_000 },
    });
    expect(tooMany.status).toBe(422);
  });

  it('keeps drafts per user', async () => {
    await api(REQUESTS_API.draftLines, requester, {
      method: 'POST',
      body: { productId: 'ks-70001', quantity: 1 },
    });
    const adminDraft = DraftRequestSchema.parse((await api(REQUESTS_API.draft, admin)).body);
    expect(adminDraft.lines).toHaveLength(0);
  });

  it('rejects an incomplete draft with field errors', async () => {
    const empty = await api(REQUESTS_API.submit, requester, { method: 'POST' });
    expect(empty.status).toBe(422);
    expect(Object.keys(fieldsOf(empty.body)!)).toEqual(['lines', 'justification', 'neededBy']);

    await api(REQUESTS_API.draftLines, requester, {
      method: 'POST',
      body: { productId: 'ks-70001', quantity: 1 },
    });
    await api(REQUESTS_API.draft, requester, {
      method: 'PATCH',
      body: { justification: 'A good reason, really.', neededBy: '2026-12-01' },
    });
    const past = await api(REQUESTS_API.submit, requester, { method: 'POST' });
    expect(fieldsOf(past.body)).toEqual({ neededBy: 'The date cannot be in the past.' });
  });

  it('turns the draft into a pending request and clears it', async () => {
    const submitted = await submitDraft();
    expect(submitted.status).toBe(201);
    const request = PurchaseRequestSchema.parse(submitted.body);
    expect(request).toMatchObject({
      id: 'PR-1029',
      status: 'pending',
      requester: { id: requester, name: 'Robin Hale' },
      submittedAt: new Date(NOW).toISOString(),
      neededBy: '2027-01-15',
      lineCount: 1,
    });
    const draft = DraftRequestSchema.parse((await api(REQUESTS_API.draft, requester)).body);
    expect(draft.lines).toHaveLength(0);
  });
});

describe('decisions', () => {
  it('approves and rejects with the rules shared with the UI', async () => {
    const { id } = PurchaseRequestSchema.parse((await submitDraft()).body);

    const noNote = await api(REQUESTS_API.decision(id), approver, {
      method: 'POST',
      body: { outcome: 'rejected', note: '' },
    });
    expect(noNote.status).toBe(422);

    const approved = await api(REQUESTS_API.decision(id), approver, {
      method: 'POST',
      body: { outcome: 'approved', note: '' },
    });
    expect(PurchaseRequestSchema.parse(approved.body)).toMatchObject({
      status: 'approved',
      decision: { outcome: 'approved', by: { name: 'Sam Ortiz' } },
    });

    const again = await api(REQUESTS_API.decision(id), approver, {
      method: 'POST',
      body: { outcome: 'rejected', note: 'Changed my mind.' },
    });
    expect(again.status).toBe(409);
  });

  it('stops self-approval and approvals over the limit', async () => {
    const { id } = PurchaseRequestSchema.parse((await submitDraft(admin)).body);
    const own = await api(REQUESTS_API.decision(id), admin, {
      method: 'POST',
      body: { outcome: 'approved', note: '' },
    });
    expect(own.status).toBe(403);

    const { items } = RequestListSchema.parse(
      (await api(`${REQUESTS_API.list}?scope=approvals&status=pending`, approver)).body,
    );
    const big = items.find((item) => item.total.amountMinor > APPROVER_LIMIT_MINOR)!;
    const blocked = await api(REQUESTS_API.decision(big.id), approver, {
      method: 'POST',
      body: { outcome: 'approved', note: '' },
    });
    expect(blocked.status).toBe(403);
    const byAdmin = await api(REQUESTS_API.decision(big.id), admin, {
      method: 'POST',
      body: { outcome: 'approved', note: 'Signed off by admin.' },
    });
    expect(byAdmin.status).toBe(200);
  });
});

describe('demo reset', () => {
  it('restores the seeded history for administrators only', async () => {
    await submitDraft();
    expect((await api(DEMO_API.reset, requester, { method: 'POST' })).status).toBe(403);
    expect((await api(REQUESTS_API.detail('PR-1029'), requester)).status).toBe(200);

    expect((await api(DEMO_API.reset, admin, { method: 'POST' })).status).toBe(200);
    expect((await api(REQUESTS_API.detail('PR-1029'), requester)).status).toBe(404);
  });
});

describe('persistence', () => {
  const products = generateCatalog().products;

  it('survives a restart and ignores corrupt data', () => {
    let saved: string | null = null;
    const persistence = {
      load: () => saved,
      save: (value: string) => {
        saved = value;
      },
    };
    const db = createRequestsDb({ products, now: () => NOW, persistence });
    db.setLine(requester, 'ks-70001', 3, 'add');
    const restarted = createRequestsDb({ products, now: () => NOW, persistence });
    expect(restarted.draft(requester).lines[0]?.quantity).toBe(3);

    saved = '{"version":1,"requests":"broken"';
    const recovered = createRequestsDb({ products, now: () => NOW, persistence });
    expect(recovered.draft(requester).lines).toHaveLength(0);
    expect(recovered.list(() => true)).toHaveLength(28);
  });
});
