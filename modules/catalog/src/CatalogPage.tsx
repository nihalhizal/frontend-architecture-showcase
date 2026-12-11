import { PRESERVE_FOCUS_STATE } from '@procura/contracts';
import { useFlag } from '@procura/platform';
import {
  type CategoryCode,
  isCategoryCode,
  isProductSortKey,
  PRODUCT_PAGE_SIZES,
  type ProductSummary,
} from '@procura/contracts/api';
import {
  Button,
  Checkbox,
  DataTable,
  type DataTableColumn,
  EmptyState,
  ErrorState,
  Pagination,
  SectionHeader,
  SelectField,
  type SortState,
} from '@procura/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, Outlet } from 'react-router';
import { catalogApi, catalogKeys } from './api.ts';
import styles from './CatalogPage.module.css';
import { SimulatedCatalogCrash } from './errors.ts';
import { formatCount, formatLeadTime, formatMoney } from './format.ts';
import { SearchBox } from './SearchBox.tsx';
import { StockBadge } from './StockBadge.tsx';
import { useProductQuery } from './use-product-query.ts';

export function CatalogPage() {
  if (useFlag('demo.crash-catalog')) {
    throw new SimulatedCatalogCrash(
      'The catalog module crashed while rendering (simulated by the demo.crash-catalog flag).',
    );
  }

  const { query, update, search } = useProductQuery();
  const overview = useQuery({
    queryKey: catalogKeys.overview(),
    queryFn: ({ signal }) => catalogApi.overview(signal),
    staleTime: Infinity,
  });
  const products = useQuery({
    queryKey: catalogKeys.products(query),
    queryFn: ({ signal }) => catalogApi.products(query, signal),
    placeholderData: keepPreviousData,
  });

  const categoryName = (code: CategoryCode) =>
    overview.data?.categories.find((category) => category.code === code)?.name ?? code;
  const categoryCount = (code: CategoryCode) =>
    overview.data?.categories.find((category) => category.code === code)?.productCount ?? null;
  const activeCategory = query.category
    ? overview.data?.categories.find((category) => category.code === query.category)
    : undefined;
  const hasFilters =
    query.q !== undefined || query.category !== undefined || query.inStock !== undefined;
  const detailSearch = search ? `?${search}` : '';

  const columns: DataTableColumn<ProductSummary>[] = [
    {
      id: 'sku',
      header: 'SKU',
      cell: (row) => row.sku,
      rowHeader: true,
      sortable: true,
      width: '7.5rem',
    },
    {
      id: 'name',
      header: 'Item',
      sortable: true,
      stackedTitle: true,
      cell: (row) => (
        <span className={styles.itemCell}>
          <Link
            className={styles.itemLink}
            to={`items/${row.id}${detailSearch}`}
            state={PRESERVE_FOCUS_STATE}
          >
            {row.name}
          </Link>
          <span className={styles.unit}>{row.unit}</span>
        </span>
      ),
    },
    { id: 'supplier', header: 'Supplier', cell: (row) => row.supplier.name },
    {
      id: 'stock',
      header: 'Stock',
      sortable: true,
      cell: (row) => <StockBadge stock={row.stock} />,
    },
    {
      id: 'lead',
      header: 'Lead time',
      cell: (row) => formatLeadTime(row.leadTimeDays),
      align: 'end',
    },
    {
      id: 'price',
      header: 'Unit price',
      sortable: true,
      align: 'end',
      cell: (row) => formatMoney(row.unitPrice),
    },
  ];

  const sort: SortState | null =
    query.sort === 'category' ? null : { columnId: query.sort, direction: query.dir };

  const page = products.data;
  const showSkeleton = products.isPending;

  return (
    <div className={styles.page}>
      <SectionHeader
        tone="catalog"
        code={activeCategory?.code}
        title={activeCategory?.name ?? 'Product catalog'}
        description="Supplier items for Kestrel Supply Co. Prices are per unit shown. All data is synthetic."
        aside={
          overview.data && (
            <span>
              {formatCount(activeCategory?.productCount ?? overview.data.productCount)} items ·{' '}
              {formatCount(overview.data.supplierCount)} suppliers
            </span>
          )
        }
      />

      <div className={styles.filters} role="search" aria-label="Catalog filters">
        <div className={styles.search}>
          <SearchBox
            value={query.q ?? ''}
            onSearch={(text) => {
              update({ q: text || undefined }, { replace: true });
            }}
          />
        </div>
        <SelectField
          label="Category"
          hideLabel
          className={styles.category}
          value={query.category ?? ''}
          options={[
            { value: '', label: 'All categories' },
            ...(overview.data?.categories ?? []).map((category) => ({
              value: category.code,
              label: `${category.name} (${formatCount(category.productCount)})`,
            })),
          ]}
          onChange={(event) => {
            const value = event.target.value;
            update({ category: isCategoryCode(value) ? value : undefined });
          }}
        />
        <Checkbox
          label="In stock only"
          checked={query.inStock === true}
          onChange={(event) => {
            update({ inStock: event.target.checked ? true : undefined });
          }}
        />
        {sort && (
          <Button
            size="sm"
            variant="ghost"
            leadingIcon="refresh"
            onClick={() => {
              update({ sort: 'category', dir: 'asc' });
            }}
          >
            Group by category
          </Button>
        )}
      </div>

      <p className={styles.status} role="status">
        {page && !products.isPlaceholderData
          ? page.total === 0
            ? 'No items match these filters.'
            : `${formatCount(page.total)} ${page.total === 1 ? 'item matches' : 'items match'}.`
          : 'Loading items…'}
      </p>

      {products.isError && (
        <ErrorState
          title="Could not load catalog items"
          description={products.error.message}
          retrying={products.isFetching}
          onRetry={() => {
            void products.refetch();
          }}
        />
      )}

      {!(products.isError && !page) && (
        <DataTable
          caption={activeCategory ? `${activeCategory.name} items` : 'Catalog items'}
          columns={columns}
          rows={page?.items ?? []}
          getRowId={(row) => row.id}
          loading={showSkeleton}
          loadingRowCount={10}
          refreshing={products.isPlaceholderData}
          sort={sort}
          onSortChange={(next) => {
            const sortKey = next.columnId;
            if (isProductSortKey(sortKey)) update({ sort: sortKey, dir: next.direction });
          }}
          getGroup={
            query.sort === 'category'
              ? (row) => ({
                  id: row.category,
                  code: row.category,
                  label: categoryName(row.category),
                  // Rows are one page of a filtered result, so only the unfiltered total is honest.
                  count: hasFilters ? null : categoryCount(row.category),
                })
              : undefined
          }
          emptyState={
            <EmptyState
              icon="search"
              title={query.q ? `No items match “${query.q}”` : 'No items match these filters'}
              description="Try a different search, another category or include out-of-stock items."
              action={
                hasFilters && (
                  <Button
                    onClick={() => {
                      update({ q: undefined, category: undefined, inStock: undefined });
                    }}
                  >
                    Clear filters
                  </Button>
                )
              }
            />
          }
        />
      )}

      {page && page.total > 0 && (
        <Pagination
          label="Catalog pages"
          page={page.page}
          totalPages={page.totalPages}
          total={page.total}
          pageSize={page.pageSize}
          pageSizeOptions={PRODUCT_PAGE_SIZES}
          disabled={products.isPlaceholderData}
          onPageChange={(next) => {
            update({ page: next });
          }}
          onPageSizeChange={(size) => {
            const pageSize = PRODUCT_PAGE_SIZES.find((option) => option === size);
            if (pageSize) update({ pageSize });
          }}
        />
      )}

      <Outlet />
    </div>
  );
}
