import { DEMO_USERS, type Money } from '@procura/contracts';
import {
  type DraftRequest,
  type PersonRef,
  type ProductDetail,
  PurchaseRequestSchema,
  type PurchaseRequest,
  type RequestLine,
  type RequestSummary,
} from '@procura/contracts/api';
import { z } from 'zod';
import { createRandom } from './random.ts';

/**
 * The requests "database" behind the mock API. Seeded with synthetic history,
 * mutated by the handlers, and optionally persisted (localStorage in the
 * browser) so a demo survives reloads and role switches.
 */

const DAY = 86_400_000;

export const money = (amountMinor: number): Money => ({ amountMinor, currency: 'USD' });

/** Fictional colleagues who file requests alongside the demo requester. */
const OTHER_REQUESTERS: readonly PersonRef[] = [
  { id: 'usr-req-02', name: 'Avery Lund' },
  { id: 'usr-req-03', name: 'Casey Marlow' },
  { id: 'usr-req-04', name: 'Riley Okafor' },
  { id: 'usr-req-05', name: 'Taylor Brandt' },
];

const SITES = ['Harbor Road warehouse', 'North campus', 'Distribution centre 2', 'Head office'];
const JUSTIFICATIONS = [
  (site: string) => `Restock for the ${site}; current stock runs out within two weeks.`,
  (site: string) => `Replacement for worn equipment at the ${site}, flagged in the monthly audit.`,
  (site: string) => `Fit-out for the new team moving into the ${site} next month.`,
  (site: string) => `Quarterly consumables order for the ${site}.`,
];
const APPROVAL_NOTES = ['Approved within the quarterly budget.', 'Approved.', ''];
const REJECTION_NOTES = [
  'Duplicate of an open request; please add these lines to it instead.',
  'Please split this into two requests by cost centre.',
  'Budget for this category is used up until next quarter.',
];

interface StoredDraft {
  lines: { productId: string; quantity: number }[];
  justification: string;
  neededBy: string | null;
  updatedAt: string;
}

const StoredStateSchema = z.object({
  version: z.literal(1),
  nextNumber: z.number().int().min(1),
  requests: z.array(PurchaseRequestSchema),
  drafts: z.record(
    z.string(),
    z.object({
      lines: z.array(z.object({ productId: z.string(), quantity: z.number().int() })),
      justification: z.string(),
      neededBy: z.string().nullable(),
      updatedAt: z.string(),
    }),
  ),
});
type StoredState = z.infer<typeof StoredStateSchema>;

export interface Persistence {
  load(): string | null;
  save(serialized: string): void;
}

export const isoDate = (time: number) => new Date(time).toISOString().slice(0, 10);

export function toLine(product: ProductDetail, quantity: number): RequestLine {
  return {
    productId: product.id,
    sku: product.sku,
    name: product.name,
    unit: product.unit,
    unitPrice: product.unitPrice,
    quantity,
    minOrderQuantity: product.minOrderQuantity,
    lineTotal: money(product.unitPrice.amountMinor * quantity),
  };
}

const sumLines = (lines: readonly RequestLine[]) =>
  money(lines.reduce((sum, line) => sum + line.lineTotal.amountMinor, 0));

function seedRequests(products: readonly ProductDetail[], now: number): StoredState {
  const random = createRandom(4_242);
  const robin: PersonRef = { id: DEMO_USERS.requester.id, name: DEMO_USERS.requester.name };
  const deciders: PersonRef[] = [
    { id: DEMO_USERS.approver.id, name: DEMO_USERS.approver.name },
    { id: DEMO_USERS.admin.id, name: DEMO_USERS.admin.name },
  ];
  const priciest = products.toSorted((a, b) => b.unitPrice.amountMinor - a.unitPrice.amountMinor);
  const count = 28;
  const requests: PurchaseRequest[] = [];

  for (let index = 0; index < count; index += 1) {
    const age = count - index; // oldest first
    const submittedAt = now - age * 1.4 * DAY - random.int(1, 8) * 3_600_000;
    const requester = index % 3 === 0 ? robin : random.pick(OTHER_REQUESTERS);
    const recent = age <= 9;
    const overLimit = index === count - 3;

    const lineCount = overLimit ? 2 : random.int(1, 4);
    const picked = new Map<string, RequestLine>();
    while (picked.size < lineCount) {
      const product = overLimit ? priciest[picked.size]! : random.pick(products);
      const quantity = product.minOrderQuantity * (overLimit ? 6 : random.int(1, 5));
      picked.set(product.id, toLine(product, quantity));
    }
    const lines = [...picked.values()];

    let decision: PurchaseRequest['decision'] = null;
    if (!recent) {
      const rejected = random.next() < 0.25;
      decision = {
        outcome: rejected ? 'rejected' : 'approved',
        by: random.pick(deciders),
        at: new Date(submittedAt + random.int(4, 40) * 3_600_000).toISOString(),
        note: rejected ? random.pick(REJECTION_NOTES) : random.pick(APPROVAL_NOTES),
      };
    }

    requests.push({
      id: `PR-${String(1001 + index)}`,
      status: decision?.outcome ?? 'pending',
      requester,
      submittedAt: new Date(submittedAt).toISOString(),
      neededBy: isoDate(submittedAt + random.int(10, 35) * DAY),
      lineCount: lines.length,
      total: sumLines(lines),
      justification: random.pick(JUSTIFICATIONS)(random.pick(SITES)),
      lines,
      decision,
    });
  }
  return { version: 1, nextNumber: 1001 + count, requests, drafts: {} };
}

export interface RequestsDbOptions {
  products: readonly ProductDetail[];
  now?: () => number;
  persistence?: Persistence;
}

export function createRequestsDb({ products, now = Date.now, persistence }: RequestsDbOptions) {
  const productById = new Map(products.map((product) => [product.id, product]));

  const restore = (): StoredState => {
    const raw = persistence?.load();
    if (raw) {
      try {
        const parsed = StoredStateSchema.safeParse(JSON.parse(raw));
        if (parsed.success) return parsed.data;
      } catch {
        // Corrupt data: fall through to a fresh seed.
      }
    }
    return seedRequests(products, now());
  };

  let state = restore();
  const save = () => persistence?.save(JSON.stringify(state));

  const draftOf = (userId: string): StoredDraft =>
    state.drafts[userId] ?? {
      lines: [],
      justification: '',
      neededBy: null,
      updatedAt: new Date(0).toISOString(),
    };

  const renderDraft = (draft: StoredDraft): DraftRequest => {
    const lines = draft.lines.flatMap(({ productId, quantity }) => {
      const product = productById.get(productId);
      return product ? [toLine(product, quantity)] : [];
    });
    return {
      lines,
      justification: draft.justification,
      neededBy: draft.neededBy,
      total: sumLines(lines),
      updatedAt: draft.updatedAt,
    };
  };

  const writeDraft = (userId: string, draft: StoredDraft) => {
    state = {
      ...state,
      drafts: { ...state.drafts, [userId]: { ...draft, updatedAt: new Date(now()).toISOString() } },
    };
    save();
    return renderDraft(state.drafts[userId]!);
  };

  return {
    product: (id: string) => productById.get(id),
    now,

    list(filter: (request: PurchaseRequest) => boolean): RequestSummary[] {
      return state.requests
        .filter(filter)
        .map(({ id, status, requester, submittedAt, neededBy, lineCount, total }) => ({
          id,
          status,
          requester,
          submittedAt,
          neededBy,
          lineCount,
          total,
        }));
    },

    find: (id: string) => state.requests.find((request) => request.id === id),

    draft: (userId: string) => renderDraft(draftOf(userId)),

    /** Sets a line's quantity, or adds to it when `mode` is "add". Returns the new quantity. */
    setLine(userId: string, productId: string, quantity: number, mode: 'add' | 'set') {
      const draft = draftOf(userId);
      const existing = draft.lines.find((line) => line.productId === productId);
      const next = mode === 'add' ? (existing?.quantity ?? 0) + quantity : quantity;
      const lines = existing
        ? draft.lines.map((line) =>
            line.productId === productId ? { productId, quantity: next } : line,
          )
        : [...draft.lines, { productId, quantity: next }];
      return writeDraft(userId, { ...draft, lines });
    },

    hasLine: (userId: string, productId: string) =>
      draftOf(userId).lines.some((line) => line.productId === productId),

    lineQuantity: (userId: string, productId: string) =>
      draftOf(userId).lines.find((line) => line.productId === productId)?.quantity ?? 0,

    removeLine(userId: string, productId: string) {
      const draft = draftOf(userId);
      return writeDraft(userId, {
        ...draft,
        lines: draft.lines.filter((line) => line.productId !== productId),
      });
    },

    updateDraft(userId: string, patch: { justification?: string; neededBy?: string | null }) {
      return writeDraft(userId, { ...draftOf(userId), ...patch });
    },

    submit(user: PersonRef): PurchaseRequest {
      const draft = renderDraft(draftOf(user.id));
      const request: PurchaseRequest = {
        id: `PR-${String(state.nextNumber)}`,
        status: 'pending',
        requester: user,
        submittedAt: new Date(now()).toISOString(),
        neededBy: draft.neededBy ?? isoDate(now()),
        lineCount: draft.lines.length,
        total: draft.total,
        justification: draft.justification.trim(),
        lines: draft.lines,
        decision: null,
      };
      const { [user.id]: _submitted, ...drafts } = state.drafts;
      state = {
        ...state,
        nextNumber: state.nextNumber + 1,
        requests: [...state.requests, request],
        drafts,
      };
      save();
      return request;
    },

    decide(id: string, decision: NonNullable<PurchaseRequest['decision']>): PurchaseRequest {
      let updated: PurchaseRequest | undefined;
      state = {
        ...state,
        requests: state.requests.map((request) => {
          if (request.id !== id) return request;
          updated = { ...request, status: decision.outcome, decision };
          return updated;
        }),
      };
      save();
      if (!updated) throw new Error(`No request ${id}`);
      return updated;
    },

    reset() {
      state = seedRequests(products, now());
      save();
    },
  };
}

export type RequestsDb = ReturnType<typeof createRequestsDb>;
