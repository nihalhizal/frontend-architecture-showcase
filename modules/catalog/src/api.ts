import {
  ApiErrorSchema,
  CATALOG_API,
  CatalogOverviewSchema,
  ProductDetailSchema,
  ProductPageSchema,
  type ProductQuery,
  productQueryToSearchParams,
} from '@procura/contracts/api';
import type { z } from 'zod';

/** A failed API call with a message that is safe to show to the user. */
export class ApiRequestError extends Error {
  override readonly name = 'ApiRequestError';
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function getJson<T>(url: string, schema: z.ZodType<T>, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal, headers: { Accept: 'application/json' } });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiRequestError(0, 'The catalog service could not be reached.');
  }

  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const parsed = ApiErrorSchema.safeParse(body);
    throw new ApiRequestError(
      response.status,
      parsed.success ? parsed.data.error.message : `Request failed (${String(response.status)}).`,
    );
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    // A contract violation is a bug, not a user error: keep the detail in the console.
    console.error('[catalog] response did not match the API contract', url, parsed.error);
    throw new ApiRequestError(response.status, 'The catalog service sent an unexpected response.');
  }
  return parsed.data;
}

export const catalogKeys = {
  all: ['catalog'] as const,
  overview: () => [...catalogKeys.all, 'overview'] as const,
  products: (query: ProductQuery) => [...catalogKeys.all, 'products', query] as const,
  product: (id: string) => [...catalogKeys.all, 'product', id] as const,
};

export const catalogApi = {
  overview: (signal?: AbortSignal) => getJson(CATALOG_API.overview, CatalogOverviewSchema, signal),
  products: (query: ProductQuery, signal?: AbortSignal) => {
    const params = productQueryToSearchParams(query).toString();
    const url = params ? `${CATALOG_API.products}?${params}` : CATALOG_API.products;
    return getJson(url, ProductPageSchema, signal);
  },
  product: (id: string, signal?: AbortSignal) =>
    getJson(CATALOG_API.product(id), ProductDetailSchema, signal),
};
