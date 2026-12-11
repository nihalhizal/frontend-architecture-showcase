import { DEMO_USER_HEADER } from '@procura/contracts';

/** Anything with zod's `safeParse` shape; keeps the platform free of a zod dependency. */
export interface ResponseSchema<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false; error: unknown };
}

/** A failed API call. `message` is safe to show; `fields` holds 422 field errors. */
export class ApiRequestError extends Error {
  override readonly name = 'ApiRequestError';
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Readonly<Record<string, string>> = {},
  ) {
    super(message);
  }
}

export interface RequestJsonOptions<T> {
  schema: ResponseSchema<T>;
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Demo persona making the call; the mock API authorizes by it. */
  userId?: string;
  signal?: AbortSignal;
  /** Names the service in user-facing messages, e.g. "catalog". */
  service: string;
}

function readError(body: unknown): { message?: string; fields?: Record<string, string> } {
  if (typeof body !== 'object' || body === null) return {};
  const error = (body as { error?: unknown }).error;
  if (typeof error !== 'object' || error === null) return {};
  const { message, fields } = error as { message?: unknown; fields?: unknown };
  const safeFields: Record<string, string> = {};
  if (typeof fields === 'object' && fields !== null) {
    for (const [key, value] of Object.entries(fields)) {
      if (typeof value === 'string') safeFields[key] = value;
    }
  }
  return { ...(typeof message === 'string' ? { message } : {}), fields: safeFields };
}

/**
 * Fetches JSON and validates it against the API contract. Every failure
 * becomes an ApiRequestError with a message fit for the UI; contract
 * violations are logged, because they are bugs rather than user errors.
 */
export async function requestJson<T>(url: string, options: RequestJsonOptions<T>): Promise<T> {
  const { schema, method = 'GET', body, userId, signal, service } = options;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (userId) headers[DEMO_USER_HEADER] = userId;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      ...(signal ? { signal } : {}),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiRequestError(0, `The ${service} service could not be reached.`);
  }

  const json: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const { message, fields } = readError(json);
    throw new ApiRequestError(
      response.status,
      message ?? `Request failed (${String(response.status)}).`,
      fields,
    );
  }

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    console.error(`[${service}] response did not match the API contract`, url, parsed.error);
    throw new ApiRequestError(
      response.status,
      `The ${service} service sent an unexpected response.`,
    );
  }
  return parsed.data;
}
