import {
  DEMO_USER_HEADER,
  DEMO_USERS,
  type DemoUser,
  type Permission,
  ROLE_PERMISSIONS,
} from '@procura/contracts';
import {
  AddDraftLineBodySchema,
  DEMO_API,
  type ApiError,
  DECISION_NOTE_MIN,
  DecisionBodySchema,
  decisionBlocker,
  JUSTIFICATION_MIN,
  LINE_QUANTITY_MAX,
  REQUEST_STATUSES,
  REQUESTS_API,
  type RequestStatus,
  UpdateDraftBodySchema,
  UpdateDraftLineBodySchema,
} from '@procura/contracts/api';
import { http, HttpResponse } from 'msw/http';
import type { z } from 'zod';
import { isoDate, type RequestsDb } from './requests-db.ts';

const anyOrigin = (path: string) => `*${path}`;

function apiError(status: number, code: string, message: string, fields?: Record<string, string>) {
  return HttpResponse.json<ApiError>(
    { error: { code, message, ...(fields ? { fields } : {}) } },
    { status },
  );
}

const invalid = (fields: Record<string, string>, message = 'Some fields need attention.') =>
  apiError(422, 'validation_failed', message, fields);

type Caller = DemoUser & { can: (permission: Permission) => boolean };

/** The demo has no real auth: the client names its persona in a header, the server checks roles. */
function authenticate(request: Request): Caller | null {
  const id = request.headers.get(DEMO_USER_HEADER);
  const user = Object.values(DEMO_USERS).find((candidate) => candidate.id === id);
  if (!user) return null;
  const permissions = new Set(ROLE_PERMISSIONS[user.role]);
  return { ...user, can: (permission) => permissions.has(permission) };
}

type Guarded = (
  caller: Caller,
  request: Request,
  params: Record<string, string>,
) => Promise<Response> | Response;

function guard(permission: Permission, handler: Guarded, wait: () => Promise<void>) {
  return async ({ request, params }: { request: Request; params: Record<string, unknown> }) => {
    await wait();
    const caller = authenticate(request);
    if (!caller) return apiError(401, 'unauthenticated', 'Sign in to continue.');
    if (!caller.can(permission)) {
      return apiError(403, 'forbidden', `Your role does not include ${permission}.`);
    }
    return handler(caller, request, params as Record<string, string>);
  };
}

async function readBody<T>(request: Request, schema: z.ZodType<T>) {
  const json: unknown = await request.json().catch(() => undefined);
  const parsed = schema.safeParse(json);
  if (parsed.success) return { ok: true as const, data: parsed.data };
  const fields: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    fields[issue.path.join('.') || 'body'] ??= issue.message;
  }
  return { ok: false as const, response: invalid(fields, 'The request body is not valid.') };
}

const isStatus = (value: string | null): value is RequestStatus =>
  value !== null && (REQUEST_STATUSES as readonly string[]).includes(value);

export function createRequestHandlers(db: RequestsDb, wait: () => Promise<void>) {
  const quantityProblem = (productId: string, quantity: number) => {
    const product = db.product(productId);
    if (!product) return 'This product is no longer in the catalog.';
    if (quantity > LINE_QUANTITY_MAX) return `At most ${String(LINE_QUANTITY_MAX)} per line.`;
    if (quantity < product.minOrderQuantity) {
      return `The minimum order is ${String(product.minOrderQuantity)} × ${product.unit}.`;
    }
    return null;
  };

  // Order matters: the literal /draft routes must come before /:id.
  return [
    http.get(
      anyOrigin(REQUESTS_API.draft),
      guard('requests:create', (caller) => HttpResponse.json(db.draft(caller.id)), wait),
    ),

    http.post(
      anyOrigin(REQUESTS_API.draftLines),
      guard(
        'requests:create',
        async (caller, request) => {
          const body = await readBody(request, AddDraftLineBodySchema);
          if (!body.ok) return body.response;
          const { productId, quantity } = body.data;
          const total = db.lineQuantity(caller.id, productId) + quantity;
          const problem = quantityProblem(productId, total);
          if (problem) return invalid({ quantity: problem }, problem);
          return HttpResponse.json(db.setLine(caller.id, productId, quantity, 'add'));
        },
        wait,
      ),
    ),

    http.patch(
      anyOrigin(`${REQUESTS_API.draftLines}/:productId`),
      guard(
        'requests:create',
        async (caller, request, params) => {
          const productId = params.productId!;
          if (!db.hasLine(caller.id, productId)) {
            return apiError(404, 'not_found', 'This item is not in your draft.');
          }
          const body = await readBody(request, UpdateDraftLineBodySchema);
          if (!body.ok) return body.response;
          const problem = quantityProblem(productId, body.data.quantity);
          if (problem) return invalid({ [`lines.${productId}`]: problem }, problem);
          return HttpResponse.json(db.setLine(caller.id, productId, body.data.quantity, 'set'));
        },
        wait,
      ),
    ),

    http.delete(
      anyOrigin(`${REQUESTS_API.draftLines}/:productId`),
      guard(
        'requests:create',
        (caller, _request, params) =>
          HttpResponse.json(db.removeLine(caller.id, params.productId!)),
        wait,
      ),
    ),

    http.patch(
      anyOrigin(REQUESTS_API.draft),
      guard(
        'requests:create',
        async (caller, request) => {
          const body = await readBody(request, UpdateDraftBodySchema);
          if (!body.ok) return body.response;
          const patch: { justification?: string; neededBy?: string | null } = {};
          if (body.data.justification !== undefined) patch.justification = body.data.justification;
          if (body.data.neededBy !== undefined) patch.neededBy = body.data.neededBy;
          return HttpResponse.json(db.updateDraft(caller.id, patch));
        },
        wait,
      ),
    ),

    http.post(
      anyOrigin(REQUESTS_API.submit),
      guard(
        'requests:create',
        (caller) => {
          const draft = db.draft(caller.id);
          const fields: Record<string, string> = {};
          if (draft.lines.length === 0) fields.lines = 'Add at least one item from the catalog.';
          for (const line of draft.lines) {
            const problem = quantityProblem(line.productId, line.quantity);
            if (problem) fields[`lines.${line.productId}`] = problem;
          }
          if (draft.justification.trim().length < JUSTIFICATION_MIN) {
            fields.justification = `Explain the need in at least ${String(JUSTIFICATION_MIN)} characters.`;
          }
          if (!draft.neededBy) fields.neededBy = 'Choose the date you need the items by.';
          else if (draft.neededBy < isoDate(db.now()))
            fields.neededBy = 'The date cannot be in the past.';
          if (Object.keys(fields).length > 0) {
            return invalid(fields, 'The request is not ready to submit.');
          }
          return HttpResponse.json(db.submit({ id: caller.id, name: caller.name }), {
            status: 201,
          });
        },
        wait,
      ),
    ),

    http.post(
      anyOrigin(DEMO_API.reset),
      guard(
        'flags:manage',
        () => {
          db.reset();
          return HttpResponse.json({ reset: true });
        },
        wait,
      ),
    ),

    http.get(
      anyOrigin(REQUESTS_API.list),
      guard(
        'requests:read',
        (caller, request) => {
          const params = new URL(request.url).searchParams;
          const scope = params.get('scope') ?? 'mine';
          const status = params.get('status');
          const byStatus = (value: RequestStatus) => !isStatus(status) || value === status;

          if (scope === 'approvals') {
            if (!caller.can('requests:approve')) {
              return apiError(403, 'forbidden', 'Your role does not include requests:approve.');
            }
            const items = db
              .list((r) => r.requester.id !== caller.id && byStatus(r.status))
              // The queue works oldest-first; decided requests read newest-first.
              .sort((a, b) =>
                status === 'pending'
                  ? a.submittedAt.localeCompare(b.submittedAt)
                  : b.submittedAt.localeCompare(a.submittedAt),
              );
            return HttpResponse.json({ items });
          }
          if (scope !== 'mine') return invalid({ scope: 'Use "mine" or "approvals".' });
          const items = db
            .list((r) => r.requester.id === caller.id && byStatus(r.status))
            .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
          return HttpResponse.json({ items });
        },
        wait,
      ),
    ),

    http.get(
      anyOrigin(`${REQUESTS_API.list}/:id`),
      guard(
        'requests:read',
        (caller, _request, params) => {
          const found = db.find(params.id!);
          // Requests you may not see are reported as missing, so ids do not leak.
          if (!found || (found.requester.id !== caller.id && !caller.can('requests:approve'))) {
            return apiError(404, 'not_found', `No request ${params.id!}.`);
          }
          return HttpResponse.json(found);
        },
        wait,
      ),
    ),

    http.post(
      anyOrigin(`${REQUESTS_API.list}/:id/decision`),
      guard(
        'requests:approve',
        async (caller, request, params) => {
          const found = db.find(params.id!);
          if (!found) return apiError(404, 'not_found', `No request ${params.id!}.`);
          const blocker = decisionBlocker(found, {
            id: caller.id,
            canApprove: true,
            isAdmin: caller.can('admin:access'),
          });
          if (blocker) {
            return apiError(found.status === 'pending' ? 403 : 409, 'not_allowed', blocker);
          }
          const body = await readBody(request, DecisionBodySchema);
          if (!body.ok) return body.response;
          const note = body.data.note.trim();
          if (body.data.outcome === 'rejected' && note.length < DECISION_NOTE_MIN) {
            return invalid({ note: 'Tell the requester why, in a few words.' });
          }
          return HttpResponse.json(
            db.decide(found.id, {
              outcome: body.data.outcome,
              by: { id: caller.id, name: caller.name },
              at: new Date(db.now()).toISOString(),
              note,
            }),
          );
        },
        wait,
      ),
    ),
  ];
}
