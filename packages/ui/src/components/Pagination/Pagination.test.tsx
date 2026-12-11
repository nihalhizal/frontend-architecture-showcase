import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/axe.ts';
import { Pagination } from './Pagination.tsx';

describe('Pagination', () => {
  it('summarises the visible range and moves between pages', async () => {
    const onPageChange = vi.fn();
    const { container } = render(
      <Pagination page={2} totalPages={5} total={1204} pageSize={25} onPageChange={onPageChange} />,
    );

    expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
    expect(screen.getByText('26–50 of 1,204 items')).toBeInTheDocument();
    expect(screen.getByText('Page 2 of 5')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange.mock.calls).toEqual([[1], [3]]);
    await expectNoA11yViolations(container);
  });

  it('disables the buttons at the edges and while disabled', () => {
    const { rerender } = render(
      <Pagination page={1} totalPages={1} total={3} pageSize={25} onPageChange={vi.fn()} />,
    );
    expect(screen.getByText('1–3 of 3 items')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();

    rerender(
      <Pagination
        page={2}
        totalPages={4}
        total={90}
        pageSize={25}
        onPageChange={vi.fn()}
        disabled
      />,
    );
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('offers page sizes and reports empty results', async () => {
    const onPageSizeChange = vi.fn();
    render(
      <Pagination
        page={1}
        totalPages={0}
        total={0}
        pageSize={25}
        itemLabel="products"
        onPageChange={vi.fn()}
        pageSizeOptions={[25, 50]}
        onPageSizeChange={onPageSizeChange}
      />,
    );
    expect(screen.getByText('No products')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Rows per page' }), '50');
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
  });
});
