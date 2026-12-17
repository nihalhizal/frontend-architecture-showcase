import { DEMO_USERS } from '@procura/contracts';
import {
  CATALOG_API,
  CatalogOverviewSchema,
  DEFAULT_PRODUCT_QUERY,
  ProductDetailSchema,
  ProductPageSchema,
} from '@procura/contracts/api';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateCatalog, toSummary } from './catalog-data.ts';
import { queryProducts } from './handlers.ts';
import { createMockServer } from './node.ts';

const catalog = generateCatalog();
const summaries = catalog.products.map(toSummary);

describe('synthetic catalog', () => {
  it('is deterministic for a seed', () => {
    expect(generateCatalog()).toEqual(catalog);
    expect(generateCatalog(7).products).not.toEqual(catalog.products);
  });

  it('produces valid, unique products that satisfy the API contract', () => {
    expect(catalog.products.length).toBeGreaterThan(500);
    for (const product of catalog.products) ProductDetailSchema.parse(product);
    expect(new Set(catalog.products.map((product) => product.sku)).size).toBe(
      catalog.products.length,
    );
  });

  it('counts products per category consistently', () => {
    const total = catalog.categories.reduce((sum, category) => sum + category.productCount, 0);
    expect(total).toBe(catalog.products.length);
  });
});

describe('queryProducts', () => {
  it('pages results and reports totals', () => {
    const page = queryProducts(summaries, { ...DEFAULT_PRODUCT_QUERY, page: 2 });
    expect(page.items).toHaveLength(25);
    expect(page.total).toBe(summaries.length);
    expect(page.totalPages).toBe(Math.ceil(summaries.length / 25));
    expect(page.page).toBe(2);
  });

  it('clamps a page past the end to the last page', () => {
    const page = queryProducts(summaries, { ...DEFAULT_PRODUCT_QUERY, category: 'SAF', page: 99 });
    expect(page.page).toBe(page.totalPages);
    expect(page.items.length).toBeGreaterThan(0);
  });

  it('searches name, SKU and supplier, case-insensitively', () => {
    const byName = queryProducts(summaries, { ...DEFAULT_PRODUCT_QUERY, q: 'NITRILE' });
    expect(byName.total).toBeGreaterThan(0);
    expect(byName.items.every((item) => item.name.includes('Nitrile'))).toBe(true);

    const sku = summaries[10]!.sku;
    expect(queryProducts(summaries, { ...DEFAULT_PRODUCT_QUERY, q: sku }).items[0]?.sku).toBe(sku);

    const bySupplier = queryProducts(summaries, { ...DEFAULT_PRODUCT_QUERY, q: 'bramwell' });
    expect(bySupplier.items.every((item) => item.supplier.name.includes('Bramwell'))).toBe(true);
  });

  it('filters by category and stock', () => {
    const page = queryProducts(summaries, {
      ...DEFAULT_PRODUCT_QUERY,
      category: 'ELE',
      inStock: false,
      pageSize: 100,
    });
    expect(page.items.every((item) => item.category === 'ELE' && item.stock === 0)).toBe(true);
  });

  it('sorts by price in both directions with stable ties', () => {
    const asc = queryProducts(summaries, {
      ...DEFAULT_PRODUCT_QUERY,
      sort: 'price',
      pageSize: 100,
    });
    const prices = asc.items.map((item) => item.unitPrice.amountMinor);
    expect(prices).toEqual(prices.toSorted((a, b) => a - b));

    const desc = queryProducts(summaries, {
      ...DEFAULT_PRODUCT_QUERY,
      sort: 'price',
      dir: 'desc',
      pageSize: 100,
    });
    expect(desc.items[0]!.unitPrice.amountMinor).toBe(
      Math.max(...summaries.map((item) => item.unitPrice.amountMinor)),
    );
  });
});

describe('HTTP handlers', () => {
  const server = createMockServer();
  const base = 'http://procura.test';

  beforeAll(() => {
    server.listen({ onUnhandledFrame: 'error' });
  });
  afterAll(() => {
    server.close();
  });

  const get = (path: string) =>
    fetch(`${base}${path}`, { headers: server.authHeaders(DEMO_USERS.requester.id) });

  it('refuses catalog reads without an access token', async () => {
    expect((await fetch(`${base}${CATALOG_API.overview}`)).status).toBe(401);
  });

  it('serves the overview', async () => {
    const response = await get(CATALOG_API.overview);
    const overview = CatalogOverviewSchema.parse(await response.json());
    expect(overview.productCount).toBe(catalog.products.length);
    expect(overview.supplierCount).toBe(16);
  });

  it('serves a filtered product page that matches the contract', async () => {
    const response = await get(`${CATALOG_API.products}?category=TLS&sort=sku&page=1`);
    const page = ProductPageSchema.parse(await response.json());
    expect(page.items.every((item) => item.category === 'TLS')).toBe(true);
  });

  it('serves product detail and a typed 404', async () => {
    const product = catalog.products[0]!;
    const found = await get(CATALOG_API.product(product.id));
    expect(ProductDetailSchema.parse(await found.json()).sku).toBe(product.sku);

    const missing = await get(CATALOG_API.product('ks-00000'));
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({
      error: { code: 'not_found', message: 'No product with id "ks-00000".' },
    });
  });
});
