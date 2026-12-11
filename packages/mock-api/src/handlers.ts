import {
  type ApiError,
  CATALOG_API,
  type CatalogOverview,
  type ProductPage,
  type ProductQuery,
  type ProductSummary,
  parseProductQuery,
} from '@procura/contracts/api';
import { http, HttpResponse } from 'msw/http';
import { delay } from 'msw/utils/delay';
import { type CatalogData, generateCatalog, toSummary } from './catalog-data.ts';

export interface MockApiOptions {
  /** Simulated network latency in ms: a fixed value or a [min, max] range. 0 in tests. */
  latency?: number | readonly [number, number];
  data?: CatalogData;
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

function compare(a: ProductSummary, b: ProductSummary, sort: ProductQuery['sort']): number {
  switch (sort) {
    case 'category':
      return collator.compare(a.category, b.category) || collator.compare(a.name, b.name);
    case 'name':
      return collator.compare(a.name, b.name);
    case 'price':
      return a.unitPrice.amountMinor - b.unitPrice.amountMinor;
    case 'sku':
      return collator.compare(a.sku, b.sku);
    case 'stock':
      return a.stock - b.stock;
  }
}

/** Filtering, sorting and paging as a real backend would do it, in one pure function. */
export function queryProducts(
  products: readonly ProductSummary[],
  query: ProductQuery,
): ProductPage {
  const needle = query.q?.toLocaleLowerCase('en');
  const filtered = products.filter(
    (product) =>
      (!query.category || product.category === query.category) &&
      (query.inStock === undefined || product.stock > 0 === query.inStock) &&
      (!needle ||
        product.name.toLocaleLowerCase('en').includes(needle) ||
        product.sku.toLocaleLowerCase('en').includes(needle) ||
        product.supplier.name.toLocaleLowerCase('en').includes(needle)),
  );
  const direction = query.dir === 'asc' ? 1 : -1;
  // Ties fall back to SKU so paging is stable.
  const sorted = filtered.toSorted(
    (a, b) => direction * compare(a, b, query.sort) || collator.compare(a.sku, b.sku),
  );

  const totalPages = Math.ceil(sorted.length / query.pageSize);
  const page = Math.min(query.page, Math.max(1, totalPages));
  const start = (page - 1) * query.pageSize;
  return {
    items: sorted.slice(start, start + query.pageSize),
    page,
    pageSize: query.pageSize,
    total: sorted.length,
    totalPages,
  };
}

function notFound(message: string) {
  return HttpResponse.json<ApiError>({ error: { code: 'not_found', message } }, { status: 404 });
}

/**
 * Match the path on any origin: the browser serves the app from its own
 * origin, while Node tests have no origin and call absolute URLs.
 */
const anyOrigin = (path: string) => `*${path}`;

export function createHandlers({
  latency = [150, 450],
  data = generateCatalog(),
}: MockApiOptions = {}) {
  const summaries = data.products.map(toSummary);
  const byId = new Map(data.products.map((product) => [product.id, product]));

  const wait = async () => {
    const ms =
      typeof latency === 'number'
        ? latency
        : latency[0] + Math.random() * (latency[1] - latency[0]);
    if (ms > 0) await delay(ms);
  };

  return [
    http.get(anyOrigin(CATALOG_API.overview), async () => {
      await wait();
      return HttpResponse.json<CatalogOverview>({
        productCount: data.products.length,
        supplierCount: data.supplierCount,
        categories: [...data.categories],
      });
    }),
    http.get(anyOrigin(CATALOG_API.products), async ({ request }) => {
      await wait();
      const query = parseProductQuery(new URL(request.url).searchParams);
      return HttpResponse.json<ProductPage>(queryProducts(summaries, query));
    }),
    http.get<{ id: string }>(anyOrigin(`${CATALOG_API.products}/:id`), async ({ params }) => {
      await wait();
      const product = byId.get(params.id);
      return product ? HttpResponse.json(product) : notFound(`No product with id "${params.id}".`);
    }),
  ];
}
