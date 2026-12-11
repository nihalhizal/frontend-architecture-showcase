import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PRODUCT_QUERY,
  isCategoryCode,
  isProductSortKey,
  parseProductQuery,
  productQueryToSearchParams,
} from './catalog.ts';

describe('product query', () => {
  it('defaults to the first page, grouped by category', () => {
    expect(DEFAULT_PRODUCT_QUERY).toEqual({
      q: undefined,
      category: undefined,
      inStock: undefined,
      sort: 'category',
      dir: 'asc',
      page: 1,
      pageSize: 25,
    });
  });

  it('parses valid URL parameters', () => {
    const query = parseProductQuery(
      new URLSearchParams(
        'q=gloves&category=SAF&inStock=true&sort=price&dir=desc&page=3&pageSize=50',
      ),
    );
    expect(query).toEqual({
      q: 'gloves',
      category: 'SAF',
      inStock: true,
      sort: 'price',
      dir: 'desc',
      page: 3,
      pageSize: 50,
    });
  });

  it('falls back to defaults for malformed or hostile values instead of failing', () => {
    const query = parseProductQuery(
      new URLSearchParams(
        `q=%20%20&category=XYZ&inStock=maybe&sort=drop&dir=up&page=-4&pageSize=9999&extra=1`,
      ),
    );
    expect(query).toEqual(DEFAULT_PRODUCT_QUERY);
    expect(parseProductQuery(new URLSearchParams(`q=${'x'.repeat(200)}`)).q).toBeUndefined();
  });

  it('round-trips through search params and omits defaults', () => {
    const query = { ...DEFAULT_PRODUCT_QUERY, q: 'tape', inStock: false, page: 2 };
    const params = productQueryToSearchParams(query);
    expect(params.toString()).toBe('q=tape&inStock=false&page=2');
    expect(parseProductQuery(params)).toEqual(query);
    expect(productQueryToSearchParams(DEFAULT_PRODUCT_QUERY).toString()).toBe('');
  });

  it('guards category codes and sort keys', () => {
    expect(isCategoryCode('SAF')).toBe(true);
    expect(isCategoryCode('saf')).toBe(false);
    expect(isProductSortKey('price')).toBe(true);
    expect(isProductSortKey('category; drop')).toBe(false);
  });
});
