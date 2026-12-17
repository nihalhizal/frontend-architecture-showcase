import { useMemo, useState } from 'react';
import preview from '../../../.storybook/preview.tsx';
import { Badge } from '../Badge/Badge.tsx';
import { EmptyState } from '../Feedback/Feedback.tsx';
import { DataTable, type DataTableColumn, type SortState } from './DataTable.tsx';

interface Item {
  sku: string;
  name: string;
  supplier: string;
  category: 'FAC' | 'SAF' | 'OFF';
  stock: number;
  priceMinor: number;
}

/** Synthetic sample data for these stories only. */
const ITEMS: readonly Item[] = [
  {
    sku: 'KS-10039',
    name: 'LED panel, 600 × 600',
    supplier: 'Harrow Electric',
    category: 'FAC',
    stock: 48,
    priceMinor: 4_250,
  },
  {
    sku: 'KS-10112',
    name: 'Floor squeegee, 24 in',
    supplier: 'Brackwell Janitorial',
    category: 'FAC',
    stock: 0,
    priceMinor: 1_899,
  },
  {
    sku: 'KS-70001',
    name: 'Nitrile gloves, size S',
    supplier: 'Ostrander Safety',
    category: 'SAF',
    stock: 320,
    priceMinor: 1_229,
  },
  {
    sku: 'KS-70218',
    name: 'Safety glasses, clear',
    supplier: 'Ostrander Safety',
    category: 'SAF',
    stock: 75,
    priceMinor: 649,
  },
  {
    sku: 'KS-30410',
    name: 'Copy paper, A4, 5 reams',
    supplier: 'Linden Office',
    category: 'OFF',
    stock: 12,
    priceMinor: 2_995,
  },
];

const CATEGORY = {
  FAC: { label: 'Facilities', code: 'FAC' },
  SAF: { label: 'Safety', code: 'SAF' },
  OFF: { label: 'Office', code: 'OFF' },
} as const;

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

const COLUMNS: readonly DataTableColumn<Item>[] = [
  {
    id: 'sku',
    header: 'SKU',
    cell: (item) => <code>{item.sku}</code>,
    width: '7rem',
    sortable: true,
  },
  {
    id: 'name',
    header: 'Item',
    cell: (item) => item.name,
    rowHeader: true,
    sortable: true,
    stackedTitle: true,
  },
  { id: 'supplier', header: 'Supplier', cell: (item) => item.supplier },
  {
    id: 'stock',
    header: 'Stock',
    align: 'end',
    sortable: true,
    cell: (item) =>
      item.stock === 0 ? <Badge tone="danger">Out of stock</Badge> : String(item.stock),
  },
  {
    id: 'price',
    header: 'Unit price',
    align: 'end',
    sortable: true,
    cell: (item) => usd.format(item.priceMinor / 100),
  },
];

const sortValue = (item: Item, columnId: string): string | number =>
  columnId === 'price'
    ? item.priceMinor
    : columnId === 'stock'
      ? item.stock
      : columnId === 'sku'
        ? item.sku
        : item.name;

function SortableTable({ grouped = false }: { grouped?: boolean }) {
  const [sort, setSort] = useState<SortState>({ columnId: 'name', direction: 'asc' });
  const rows = useMemo(() => {
    const sorted = [...ITEMS].sort((a, b) => {
      const x = sortValue(a, sort.columnId);
      const y = sortValue(b, sort.columnId);
      const order = x < y ? -1 : x > y ? 1 : 0;
      return sort.direction === 'asc' ? order : -order;
    });
    return grouped ? sorted.sort((a, b) => a.category.localeCompare(b.category)) : sorted;
  }, [sort, grouped]);
  return (
    <DataTable
      caption="Catalog items"
      columns={COLUMNS}
      rows={rows}
      getRowId={(item) => item.sku}
      sort={sort}
      onSortChange={setSort}
      {...(grouped
        ? {
            getGroup: (item: Item) => ({
              id: item.category,
              label: CATEGORY[item.category].label,
              code: CATEGORY[item.category].code,
              count: ITEMS.filter((other) => other.category === item.category).length,
            }),
          }
        : {})}
    />
  );
}

const meta = preview.meta({
  title: 'Data/DataTable',
  component: DataTable,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <div style={{ padding: 'var(--space-4)' }}>
        <Story />
      </div>
    ),
  ],
});

/** Sorting is controlled by the caller; headers are buttons with aria-sort on the column. */
export const Sortable = meta.story({ render: () => <SortableTable /> });
export const Grouped = meta.story({ render: () => <SortableTable grouped /> });

export const Loading = meta.story({
  render: () => (
    <DataTable
      caption="Catalog items"
      columns={COLUMNS}
      rows={[]}
      getRowId={(item) => item.sku}
      loading
    />
  ),
});

export const Empty = meta.story({
  render: () => (
    <DataTable
      caption="Catalog items"
      columns={COLUMNS}
      rows={[]}
      getRowId={(item) => item.sku}
      emptyState={<EmptyState icon="search" title="No items match these filters" />}
    />
  ),
});

export const Comfortable = meta.story({
  render: () => (
    <DataTable
      caption="Catalog items"
      showCaption
      columns={COLUMNS}
      rows={ITEMS}
      getRowId={(item) => item.sku}
      density="comfortable"
    />
  ),
});

/** When the table is narrower than 36rem (a container query), each row becomes a card. */
export const StackedOnNarrow = meta.story({
  globals: { viewport: { value: 'mobile1' } },
  render: () => (
    <DataTable
      caption="Catalog items"
      columns={COLUMNS}
      rows={ITEMS}
      getRowId={(item) => item.sku}
      stackOnNarrow
    />
  ),
});
