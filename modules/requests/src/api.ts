import {
  type AddDraftLineBody,
  type DecisionBody,
  DraftRequestSchema,
  PurchaseRequestSchema,
  RequestListSchema,
  REQUESTS_API,
  type RequestScope,
  type RequestStatus,
  type UpdateDraftBody,
} from '@procura/contracts/api';
import { ApiRequestError, requestJson, type ResponseSchema } from '@procura/platform';

export { ApiRequestError };

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

const call = <T>(
  url: string,
  schema: ResponseSchema<T>,
  options: { method?: Method; body?: unknown; signal?: AbortSignal } = {},
) => requestJson(url, { schema, service: 'requests', ...options });

/** Query keys carry the user, so switching persona never shows another user's data. */
export const requestKeys = {
  all: ['requests'] as const,
  forUser: (userId: string) => [...requestKeys.all, userId] as const,
  draft: (userId: string) => [...requestKeys.forUser(userId), 'draft'] as const,
  list: (userId: string, scope: RequestScope, status: RequestStatus | undefined) =>
    [...requestKeys.forUser(userId), 'list', scope, status ?? 'all'] as const,
  detail: (userId: string, id: string) => [...requestKeys.forUser(userId), 'detail', id] as const,
};

export const requestsApi = {
  list: (scope: RequestScope, status?: RequestStatus, signal?: AbortSignal) => {
    const params = new URLSearchParams({ scope });
    if (status) params.set('status', status);
    return call(`${REQUESTS_API.list}?${params.toString()}`, RequestListSchema, {
      ...(signal ? { signal } : {}),
    });
  },
  detail: (id: string, signal?: AbortSignal) =>
    call(REQUESTS_API.detail(id), PurchaseRequestSchema, { ...(signal ? { signal } : {}) }),
  decide: (id: string, body: DecisionBody) =>
    call(REQUESTS_API.decision(id), PurchaseRequestSchema, { method: 'POST', body }),
  draft: (signal?: AbortSignal) =>
    call(REQUESTS_API.draft, DraftRequestSchema, { ...(signal ? { signal } : {}) }),
  addLine: (body: AddDraftLineBody) =>
    call(REQUESTS_API.draftLines, DraftRequestSchema, { method: 'POST', body }),
  setQuantity: (productId: string, quantity: number) =>
    call(REQUESTS_API.draftLine(productId), DraftRequestSchema, {
      method: 'PATCH',
      body: { quantity },
    }),
  removeLine: (productId: string) =>
    call(REQUESTS_API.draftLine(productId), DraftRequestSchema, { method: 'DELETE' }),
  updateDraft: (body: UpdateDraftBody) =>
    call(REQUESTS_API.draft, DraftRequestSchema, { method: 'PATCH', body }),
  submit: () => call(REQUESTS_API.submit, PurchaseRequestSchema, { method: 'POST' }),
};
