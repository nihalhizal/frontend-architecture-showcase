import { ApiRequestError, requestJson, type ResponseSchema } from '@procura/platform';
import {
  CATALOG_API,
  CatalogOverviewSchema,
  ProductDetailSchema,
  ProductPageSchema,
  type ProductQuery,
  productQueryToSearchParams,
} from '@procura/contracts/api';

export { ApiRequestError };

const getJson = <T>(url: string, schema: ResponseSchema<T>, signal?: AbortSignal) =>
  requestJson(url, { schema, service: 'catalog', ...(signal ? { signal } : {}) });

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
