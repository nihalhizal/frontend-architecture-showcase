import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Badge,
  Button,
  Checkbox,
  DataTable,
  type DataTableColumn,
  Dialog,
  EmptyState,
  ErrorState,
  IconButton,
  SectionHeader,
  SelectField,
  type SortState,
  Spinner,
  Switch,
  TextField,
  ToastProvider,
  useToast,
} from '../src/index.ts';
import '../src/styles/index.css';
import './gallery.css';

interface Item {
  sku: string;
  name: string;
  supplier: string;
  category: 'FAC' | 'SAF' | 'OFF';
  stock: number;
  priceMinor: number;
}

/** Synthetic sample data for the gallery only. */
const ITEMS: Item[] = [
  {
    sku: 'KS-10442',
    name: 'LED shop light, 4 ft, 5000K',
    supplier: 'Harrow Electric',
    category: 'FAC',
    stock: 240,
    priceMinor: 3890,
  },
  {
    sku: 'KS-10518',
    name: 'Cable tray, 12 in, galvanized',
    supplier: 'Harrow Electric',
    category: 'FAC',
    stock: 54,
    priceMinor: 6100,
  },
  {
    sku: 'KS-30089',
    name: 'Pallet wrap, 18 in × 1500 ft',
    supplier: 'Northgate Pack',
    category: 'FAC',
    stock: 0,
    priceMinor: 2460,
  },
  {
    sku: 'KS-20117',
    name: 'Nitrile gloves, L, box of 100',
    supplier: 'Bramwell Safety',
    category: 'SAF',
    stock: 12,
    priceMinor: 1425,
  },
  {
    sku: 'KS-20190',
    name: 'Safety glasses, anti-fog',
    supplier: 'Bramwell Safety',
    category: 'SAF',
    stock: 8,
    priceMinor: 640,
  },
  {
    sku: 'KS-50036',
    name: 'Copy paper, A4, 5000 sheets',
    supplier: 'Quill & Ream',
    category: 'OFF',
    stock: 120,
    priceMinor: 4250,
  },
];

const CATEGORY_LABEL = { FAC: 'Facilities & maintenance', SAF: 'Safety', OFF: 'Office' } as const;
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function stockBadge(stock: number) {
  if (stock === 0) return <Badge tone="danger">Out of stock</Badge>;
  if (stock < 20) return <Badge tone="warning">Low · {stock}</Badge>;
  return <Badge tone="success">In stock · {stock}</Badge>;
}

function Gallery() {
  const toast = useToast();
  const [dark, setDark] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sort, setSort] = useState<SortState | null>({ columnId: 'sku', direction: 'asc' });
  const [tableState, setTableState] = useState<'data' | 'loading' | 'empty'>('data');
  const [flag, setFlag] = useState(true);

  // Theme lives on <html> so portalled overlays (dialog, toasts) follow it too.
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);

  const columns: DataTableColumn<Item>[] = [
    {
      id: 'sku',
      header: 'SKU',
      cell: (r) => r.sku,
      sortable: true,
      rowHeader: true,
      width: '8rem',
    },
    { id: 'name', header: 'Item', cell: (r) => r.name, sortable: true },
    { id: 'supplier', header: 'Supplier', cell: (r) => r.supplier },
    { id: 'stock', header: 'Stock', cell: (r) => stockBadge(r.stock) },
    {
      id: 'price',
      header: 'Unit price',
      cell: (r) => usd.format(r.priceMinor / 100),
      align: 'end',
      sortable: true,
    },
    {
      id: 'add',
      header: <span className="sr-only">Actions</span>,
      cell: (r) => (
        <Button
          size="sm"
          disabled={r.stock === 0}
          onClick={() => toast.show({ tone: 'success', title: `${r.sku} added to REQ-0142` })}
        >
          Add
        </Button>
      ),
      align: 'end',
      width: '6rem',
    },
  ];

  return (
    <div className="gallery">
      <div className="toolbar">
        <strong>@procura/ui gallery</strong>
        <Switch label="Dark theme" checked={dark} onCheckedChange={setDark} />
      </div>

      <main className="sheet">
        <SectionHeader
          tone="catalog"
          code="FAC"
          title="Product catalog"
          description="Supplier items available to Kestrel Supply Co. Synthetic demo data."
          aside={<span>1,284 items · 38 suppliers</span>}
        />

        <div className="filters">
          <TextField
            label="Search catalog"
            hideLabel
            leadingIcon="search"
            type="search"
            placeholder="Search SKU, name or supplier"
          />
          <SelectField
            label="Category"
            hideLabel
            options={[
              { value: 'all', label: 'All categories' },
              { value: 'FAC', label: 'Facilities' },
            ]}
          />
          <Checkbox label="In stock only" />
          <div className="segmented" role="group" aria-label="Table state">
            {(['data', 'loading', 'empty'] as const).map((state) => (
              <Button
                key={state}
                size="sm"
                variant={tableState === state ? 'primary' : 'secondary'}
                aria-pressed={tableState === state}
                onClick={() => setTableState(state)}
              >
                {state}
              </Button>
            ))}
          </div>
        </div>

        <DataTable
          caption="Catalog items"
          columns={columns}
          rows={tableState === 'data' ? ITEMS : []}
          loading={tableState === 'loading'}
          getRowId={(r) => r.sku}
          sort={sort}
          onSortChange={setSort}
          getGroup={(r) => ({
            id: r.category,
            code: r.category,
            label: CATEGORY_LABEL[r.category],
          })}
          emptyState={
            <EmptyState
              icon="search"
              title="No items match “drill press”"
              description="Try a different search or clear the category filter."
              action={<Button>Clear filters</Button>}
            />
          }
        />

        <section className="grid">
          <div className="panel">
            <SectionHeader tone="requests" level={2} title="Buttons" />
            <div className="row">
              <Button variant="primary" leadingIcon="plus">
                New request
              </Button>
              <Button>Save draft</Button>
              <Button variant="ghost">Cancel</Button>
              <Button variant="danger" leadingIcon="trash">
                Delete
              </Button>
              <Button variant="primary" loading>
                Submitting
              </Button>
              <Button disabled>Disabled</Button>
              <IconButton icon="menu" label="Open navigation" variant="secondary" />
            </div>
            <div className="row">
              <Badge>Draft</Badge>
              <Badge tone="info" icon="info">
                Submitted
              </Badge>
              <Badge tone="success" icon="check">
                Approved
              </Badge>
              <Badge tone="warning">Needs approval</Badge>
              <Badge tone="danger" icon="x">
                Rejected
              </Badge>
              <Spinner label="Loading requests" />
            </div>
          </div>

          <div className="panel">
            <SectionHeader tone="admin" level={2} title="Form and overlays" />
            <TextField label="Cost centre" required error="Cost centre is required" />
            <TextField label="Quantity" type="number" defaultValue={4} hint="Whole units, 1–999" />
            <Switch
              label="Requests module"
              description="Show the purchase requests module"
              checked={flag}
              onCheckedChange={setFlag}
            />
            <div className="row">
              <Button variant="primary" onClick={() => setDialogOpen(true)}>
                Submit for approval
              </Button>
              <Button
                onClick={() =>
                  toast.show({
                    tone: 'danger',
                    title: 'Could not submit REQ-0142',
                    description: 'The server did not respond. Your draft is saved.',
                  })
                }
              >
                Error toast
              </Button>
            </div>
          </div>
        </section>

        <ErrorState
          title="Could not load the catalog"
          description="The mock API returned 503. Check your connection and try again."
          onRetry={() => toast.show({ title: 'Retrying…' })}
        />
      </main>

      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Submit REQ-0142 for approval?"
        description="Sam Ortiz will be notified. You can't edit the request after submitting."
        actions={
          <>
            <Button onClick={() => setDialogOpen(false)}>Keep editing</Button>
            <Button
              variant="primary"
              onClick={() => {
                setDialogOpen(false);
                toast.show({ tone: 'success', title: 'REQ-0142 submitted' });
              }}
            >
              Submit request
            </Button>
          </>
        }
      />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <Gallery />
    </ToastProvider>
  </StrictMode>,
);
