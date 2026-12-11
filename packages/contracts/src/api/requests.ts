import { z } from 'zod';
import { MoneySchema } from './catalog.ts';

export const REQUEST_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

/**
 * Approvers sign off requests up to this total; larger ones need an
 * administrator. Shared so the UI explains exactly what the server enforces.
 */
export const APPROVER_LIMIT_MINOR = 500_000;

export const LINE_QUANTITY_MAX = 9_999;
export const JUSTIFICATION_MIN = 10;
export const JUSTIFICATION_MAX = 500;
export const DECISION_NOTE_MIN = 5;
export const DECISION_NOTE_MAX = 300;

export const PersonRefSchema = z.object({ id: z.string(), name: z.string() });
export type PersonRef = z.infer<typeof PersonRefSchema>;

const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const IsoDateTimeSchema = z.iso.datetime();

export const RequestLineSchema = z.object({
  productId: z.string(),
  sku: z.string(),
  name: z.string(),
  unit: z.string(),
  unitPrice: MoneySchema,
  quantity: z.number().int().min(1).max(LINE_QUANTITY_MAX),
  minOrderQuantity: z.number().int().min(1),
  lineTotal: MoneySchema,
});
export type RequestLine = z.infer<typeof RequestLineSchema>;

export const DraftRequestSchema = z.object({
  lines: z.array(RequestLineSchema),
  justification: z.string(),
  neededBy: IsoDateSchema.nullable(),
  total: MoneySchema,
  updatedAt: IsoDateTimeSchema,
});
export type DraftRequest = z.infer<typeof DraftRequestSchema>;

export const DecisionSchema = z.object({
  outcome: z.enum(['approved', 'rejected']),
  by: PersonRefSchema,
  at: IsoDateTimeSchema,
  note: z.string(),
});
export type Decision = z.infer<typeof DecisionSchema>;

export const RequestSummarySchema = z.object({
  id: z.string().regex(/^PR-\d{4}$/),
  status: z.enum(REQUEST_STATUSES),
  requester: PersonRefSchema,
  submittedAt: IsoDateTimeSchema,
  neededBy: IsoDateSchema,
  lineCount: z.number().int().min(1),
  total: MoneySchema,
});
export type RequestSummary = z.infer<typeof RequestSummarySchema>;

export const PurchaseRequestSchema = RequestSummarySchema.extend({
  justification: z.string(),
  lines: z.array(RequestLineSchema).min(1),
  decision: DecisionSchema.nullable(),
});
export type PurchaseRequest = z.infer<typeof PurchaseRequestSchema>;

/** Which list: the caller's own requests, or the ones waiting on the caller as approver. */
export const REQUEST_SCOPES = ['mine', 'approvals'] as const;
export type RequestScope = (typeof REQUEST_SCOPES)[number];

export const RequestListSchema = z.object({ items: z.array(RequestSummarySchema) });
export type RequestList = z.infer<typeof RequestListSchema>;

// Request bodies. The server re-validates everything; prices always come from the catalog.
export const AddDraftLineBodySchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(LINE_QUANTITY_MAX),
});
export type AddDraftLineBody = z.infer<typeof AddDraftLineBodySchema>;

export const UpdateDraftLineBodySchema = z.object({
  quantity: z.number().int().min(1).max(LINE_QUANTITY_MAX),
});

export const UpdateDraftBodySchema = z.object({
  justification: z.string().max(JUSTIFICATION_MAX).optional(),
  neededBy: IsoDateSchema.nullable().optional(),
});
export type UpdateDraftBody = z.infer<typeof UpdateDraftBodySchema>;

export const DecisionBodySchema = z.object({
  outcome: z.enum(['approved', 'rejected']),
  note: z.string().max(DECISION_NOTE_MAX),
});
export type DecisionBody = z.infer<typeof DecisionBodySchema>;

export const REQUESTS_API = {
  list: '/api/requests',
  detail: (id: string) => `/api/requests/${encodeURIComponent(id)}`,
  decision: (id: string) => `/api/requests/${encodeURIComponent(id)}/decision`,
  draft: '/api/requests/draft',
  draftLines: '/api/requests/draft/lines',
  draftLine: (productId: string) => `/api/requests/draft/lines/${encodeURIComponent(productId)}`,
  submit: '/api/requests/draft/submit',
} as const;

/** What the approver may do with a request, and why not. Shared by UI and server. */
export function decisionBlocker(
  request: Pick<PurchaseRequest, 'status' | 'requester' | 'total'>,
  user: { id: string; canApprove: boolean; isAdmin: boolean },
): string | null {
  if (!user.canApprove) return 'You do not have permission to approve requests.';
  if (request.status !== 'pending') return 'This request has already been decided.';
  if (request.requester.id === user.id) return 'You cannot decide on your own request.';
  if (request.total.amountMinor > APPROVER_LIMIT_MINOR && !user.isAdmin) {
    return 'Requests over $5,000.00 need an administrator.';
  }
  return null;
}
