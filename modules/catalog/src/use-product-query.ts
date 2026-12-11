import {
  type ProductQuery,
  parseProductQuery,
  productQueryToSearchParams,
} from '@procura/contracts/api';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Catalog filters live in the URL: links are shareable, reload-safe and the
 * back button undoes a filter. Any filter change returns to page 1.
 */
export function useProductQuery() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useMemo(() => parseProductQuery(searchParams), [searchParams]);

  const update = useCallback(
    (patch: Partial<ProductQuery>, { replace = false }: { replace?: boolean } = {}) => {
      setSearchParams(
        (current) => {
          const previous = parseProductQuery(current);
          const pageOnly = Object.keys(patch).every((key) => key === 'page');
          const next = { ...previous, ...patch, ...(pageOnly ? {} : { page: 1 }) };
          return productQueryToSearchParams(next);
        },
        { replace },
      );
    },
    [setSearchParams],
  );

  return { query, update, search: searchParams.toString() };
}
