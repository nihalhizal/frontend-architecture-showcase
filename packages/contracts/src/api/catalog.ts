import { z } from 'zod';
import type { Money } from '../events.ts';

/**
 * HTTP contract of the catalog API. The mock server and the catalog module
 * both import these schemas: the server to shape responses, the client to
 * validate them at runtime, so drift between the two fails loudly.
 */

export const CATEGORY_CODES = ['ELE', 'FAC', 'ITA', 'JAN', 'OFF', 'PKG', 'SAF', 'TLS'] as const;
export const CategoryCodeSchema = z.enum(CATEGORY_CODES);
export type CategoryCode = z.infer<typeof CategoryCodeSchema>;

export function isCategoryCode(value: unknown): value is CategoryCode {
  return CategoryCodeSchema.safeParse(value).success;
}

export const MoneySchema = z.object({
  amountMinor: z.number().int().nonnegative(),
  currency: z.literal('USD'),
}) satisfies z.ZodType<Money>;

export const CategorySchema = z.object({
  code: CategoryCodeSchema,
  name: z.string().min(1),
  productCount: z.number().int().nonnegative(),
});
export type Category = z.infer<typeof CategorySchema>;

export const CatalogOverviewSchema = z.object({
  productCount: z.number().int().nonnegative(),
  supplierCount: z.number().int().nonnegative(),
  categories: z.array(CategorySchema),
});
export type CatalogOverview = z.infer<typeof CatalogOverviewSchema>;

export const SupplierRefSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
});

export const ProductSummarySchema = z.object({
  id: z.string().min(1),
  sku: z.string().regex(/^KS-\d{5}$/),
  name: z.string().min(1),
  category: CategoryCodeSchema,
  supplier: SupplierRefSchema,
  /** How the item is sold, e.g. "each" or "box of 100". */
  unit: z.string().min(1),
  unitPrice: MoneySchema,
  stock: z.number().int().nonnegative(),
  leadTimeDays: z.number().int().positive(),
});
export type ProductSummary = z.infer<typeof ProductSummarySchema>;

export const ProductDetailSchema = ProductSummarySchema.extend({
  description: z.string().min(1),
  minOrderQuantity: z.number().int().positive(),
  specs: z.array(z.object({ label: z.string().min(1), value: z.string().min(1) })),
});
export type ProductDetail = z.infer<typeof ProductDetailSchema>;

export const PRODUCT_SORT_KEYS = ['category', 'name', 'price', 'sku', 'stock'] as const;
export type ProductSortKey = (typeof PRODUCT_SORT_KEYS)[number];

export function isProductSortKey(value: unknown): value is ProductSortKey {
  return typeof value === 'string' && (PRODUCT_SORT_KEYS as readonly string[]).includes(value);
}
export const PRODUCT_PAGE_SIZES = [25, 50, 100] as const;

const optionalText = z
  .string()
  .trim()
  .max(80)
  .transform((value) => (value === '' ? undefined : value))
  .optional()
  .catch(undefined);

/**
 * Product list query, parsed leniently from URL search params: unknown or
 * malformed values fall back to defaults instead of failing the request.
 * The catalog UI uses the same parser for its own URL state.
 */
export const ProductQuerySchema = z.object({
  q: optionalText,
  category: CategoryCodeSchema.optional().catch(undefined),
  inStock: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional()
    .catch(undefined),
  sort: z.enum(PRODUCT_SORT_KEYS).default('category').catch('category'),
  dir: z.enum(['asc', 'desc']).default('asc').catch('asc'),
  page: z.coerce.number().int().min(1).max(10_000).default(1).catch(1),
  pageSize: z.coerce
    .number()
    .pipe(z.union(PRODUCT_PAGE_SIZES.map((size) => z.literal(size))))
    .default(25)
    .catch(25),
});
export type ProductQuery = z.infer<typeof ProductQuerySchema>;

export const DEFAULT_PRODUCT_QUERY: ProductQuery = ProductQuerySchema.parse({});

export function parseProductQuery(params: URLSearchParams): ProductQuery {
  return ProductQuerySchema.parse(Object.fromEntries(params));
}

/** Serializes only non-default values, so URLs stay short and shareable. */
export function productQueryToSearchParams(query: ProductQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set('q', query.q);
  if (query.category) params.set('category', query.category);
  if (query.inStock !== undefined) params.set('inStock', String(query.inStock));
  if (query.sort !== DEFAULT_PRODUCT_QUERY.sort) params.set('sort', query.sort);
  if (query.dir !== DEFAULT_PRODUCT_QUERY.dir) params.set('dir', query.dir);
  if (query.page !== DEFAULT_PRODUCT_QUERY.page) params.set('page', String(query.page));
  if (query.pageSize !== DEFAULT_PRODUCT_QUERY.pageSize) {
    params.set('pageSize', String(query.pageSize));
  }
  return params;
}

export const ProductPageSchema = z.object({
  items: z.array(ProductSummarySchema),
  page: z.number().int().min(1),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});
export type ProductPage = z.infer<typeof ProductPageSchema>;

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    /** 422 only: field-level messages keyed by body field, or `lines.<productId>`. */
    fields: z.record(z.string(), z.string()).optional(),
  }),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

export const CATALOG_API = {
  overview: '/api/catalog/overview',
  products: '/api/catalog/products',
  product: (id: string) => `/api/catalog/products/${encodeURIComponent(id)}`,
} as const;
