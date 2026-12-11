import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/axe.ts';
import { DataTable, type DataTableColumn, type SortState } from './DataTable.tsx';

interface Product {
  sku: string;
  name: string;
  category: 'FAC' | 'SAF';
  price: number;
}

const products: Product[] = [
  { sku: 'KS-10442', name: 'LED shop light', category: 'FAC', price: 38.9 },
  { sku: 'KS-10518', name: 'Cable tray', category: 'FAC', price: 61 },
  { sku: 'KS-20117', name: 'Nitrile gloves', category: 'SAF', price: 14.25 },
];

const columns: DataTableColumn<Product>[] = [
  { id: 'sku', header: 'SKU', cell: (row) => row.sku, rowHeader: true, sortable: true },
  { id: 'name', header: 'Item', cell: (row) => row.name, sortable: true },
  {
    id: 'price',
    header: 'Unit price',
    cell: (row) => `$${row.price.toFixed(2)}`,
    align: 'end',
    sortable: true,
  },
];

describe('DataTable', () => {
  it('renders an accessible table with row headers', () => {
    render(
      <DataTable
        caption="Catalog items"
        columns={columns}
        rows={products}
        getRowId={(r) => r.sku}
      />,
    );
    const table = screen.getByRole('table', { name: 'Catalog items' });
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(within(table).getByRole('rowheader', { name: 'KS-20117' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Catalog items' })).toHaveAttribute('tabindex', '0');
  });

  it('reports sort intent and reflects it with aria-sort (controlled)', async () => {
    const onSortChange = vi.fn();
    function Harness() {
      const [sort, setSort] = useState<SortState | null>(null);
      return (
        <DataTable
          caption="Catalog items"
          columns={columns}
          rows={products}
          getRowId={(r) => r.sku}
          sort={sort}
          onSortChange={(next) => {
            onSortChange(next);
            setSort(next);
          }}
        />
      );
    }
    render(<Harness />);
    const priceHeader = screen.getByRole('columnheader', { name: /Unit price/ });
    expect(priceHeader).toHaveAttribute('aria-sort', 'none');

    await userEvent.click(within(priceHeader).getByRole('button'));
    expect(onSortChange).toHaveBeenLastCalledWith({ columnId: 'price', direction: 'asc' });
    expect(priceHeader).toHaveAttribute('aria-sort', 'ascending');

    await userEvent.click(within(priceHeader).getByRole('button'));
    expect(onSortChange).toHaveBeenLastCalledWith({ columnId: 'price', direction: 'desc' });
    expect(priceHeader).toHaveAttribute('aria-sort', 'descending');

    await userEvent.click(screen.getByRole('button', { name: /Item/ }));
    expect(onSortChange).toHaveBeenLastCalledWith({ columnId: 'name', direction: 'asc' });
    expect(priceHeader).toHaveAttribute('aria-sort', 'none');
  });

  it('shows skeleton rows and a busy table while loading', () => {
    render(
      <DataTable
        caption="Catalog items"
        columns={columns}
        rows={[]}
        getRowId={(r) => r.sku}
        loading
        loadingRowCount={3}
      />,
    );
    const table = screen.getByRole('table', { name: /Catalog items/ });
    expect(table).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('No rows to show.')).not.toBeInTheDocument();
  });

  it('renders the empty state when there are no rows', () => {
    render(
      <DataTable
        caption="Catalog items"
        columns={columns}
        rows={[]}
        getRowId={(r) => r.sku}
        emptyState={<p>No items match “drill”.</p>}
      />,
    );
    expect(screen.getByText('No items match “drill”.')).toBeInTheDocument();
  });

  it('groups consecutive rows under section bands with counts', () => {
    render(
      <DataTable
        caption="Catalog items"
        columns={columns}
        rows={products}
        getRowId={(r) => r.sku}
        getGroup={(row) => ({
          id: row.category,
          code: row.category,
          label: row.category === 'FAC' ? 'Facilities' : 'Safety',
        })}
      />,
    );
    const facilities = screen.getByRole('columnheader', { name: 'FAC Facilities 2 items' });
    expect(facilities).toHaveAttribute('scope', 'colgroup');
    expect(screen.getByRole('columnheader', { name: 'SAF Safety 1 item' })).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <DataTable
        caption="Catalog items"
        columns={columns}
        rows={products}
        getRowId={(r) => r.sku}
        sort={{ columnId: 'sku', direction: 'asc' }}
        onSortChange={() => undefined}
        getGroup={(row) => ({ id: row.category, label: row.category })}
      />,
    );
    await expectNoA11yViolations(container);
  });

  describe('stacked layout on narrow containers', () => {
    const rowCells = (sku: string) => {
      const row = screen.getByRole('rowheader', { name: sku }).closest('tr');
      if (!row) throw new Error('row not found');
      return [...row.children];
    };

    it('labels each value and uses the row header as the title by default', () => {
      const { container } = render(
        <DataTable
          caption="Catalog items"
          columns={columns}
          rows={products}
          getRowId={(r) => r.sku}
        />,
      );
      expect(container.firstElementChild).toHaveClass(/stackable/);
      expect(rowCells('KS-20117').map((cell) => cell.getAttribute('data-label'))).toEqual([
        null,
        'Item',
        'Unit price',
      ]);
    });

    it('can promote another column to the title and label non-text headers', () => {
      render(
        <DataTable
          caption="Catalog items"
          columns={[
            columns[0]!,
            { ...columns[1]!, stackedTitle: true },
            { ...columns[2]!, header: <strong>Unit price</strong>, label: 'Price' },
          ]}
          rows={products}
          getRowId={(r) => r.sku}
        />,
      );
      const cells = rowCells('KS-20117');
      expect(cells.map((cell) => cell.getAttribute('data-label'))).toEqual(['SKU', null, 'Price']);
      expect(cells[1]).toHaveClass(/title/);
    });

    it('keeps table semantics explicit, since stacking changes display', () => {
      render(
        <DataTable
          caption="Catalog items"
          columns={columns}
          rows={products}
          getRowId={(r) => r.sku}
        />,
      );
      const table = screen.getByRole('table', { name: 'Catalog items' });
      expect(table).toHaveAttribute('role', 'table');
      for (const cell of rowCells('KS-10442')) {
        expect(cell).toHaveAttribute('role', cell.tagName === 'TH' ? 'rowheader' : 'cell');
      }
    });

    it('can opt out and scroll sideways instead', () => {
      const { container } = render(
        <DataTable
          caption="Catalog items"
          columns={columns}
          rows={products}
          getRowId={(r) => r.sku}
          stackOnNarrow={false}
        />,
      );
      expect(container.firstElementChild).not.toHaveClass(/stackable/);
    });
  });
});
