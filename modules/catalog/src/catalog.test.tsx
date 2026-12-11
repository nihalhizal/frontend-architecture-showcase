import { CATALOG_API } from '@procura/contracts/api';
import { expectNoA11yViolations } from '@procura/ui/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';
import { mockServer } from './test/setup.ts';
import { currentUrl, renderCatalog } from './test/render-catalog.tsx';

const table = () => screen.getByRole('table', { name: /items$/ });
const bodyRows = () =>
  within(table())
    .getAllByRole('row')
    .filter((row) => within(row).queryAllByRole('cell').length > 0);

async function waitForRows() {
  await screen.findByText(/items? matche?s?\./);
}

describe('catalog list', () => {
  it('lists the first page grouped by category with counts', async () => {
    renderCatalog();
    await waitForRows();

    expect(screen.getByRole('heading', { level: 1, name: 'Product catalog' })).toBeInTheDocument();
    expect(screen.getByText(/604 items · 16 suppliers/)).toBeInTheDocument();
    expect(screen.getByText('604 items match.')).toBeInTheDocument();
    expect(bodyRows()).toHaveLength(25);
    expect(
      screen.getByRole('columnheader', { name: /ELE\s+Electrical\s+92 items/ }),
    ).toBeInTheDocument();
    expect(screen.getByText('1–25 of 604 items')).toBeInTheDocument();
  });

  it('has no detectable accessibility violations once loaded', async () => {
    const { container } = renderCatalog();
    await waitForRows();
    await expectNoA11yViolations(container);
  });

  it('restores filters from the URL', async () => {
    renderCatalog('/catalog?category=SAF&inStock=true&sort=price&dir=desc');
    await waitForRows();

    expect(screen.getByRole('heading', { level: 1, name: /Safety/ })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Category' })).toHaveValue('SAF');
    expect(screen.getByRole('checkbox', { name: 'In stock only' })).toBeChecked();
    expect(screen.getByRole('columnheader', { name: /Unit price/ })).toHaveAttribute(
      'aria-sort',
      'descending',
    );
    expect(screen.queryByText('Out of stock')).not.toBeInTheDocument();
  });

  it('debounces search into the URL and resets to page 1', async () => {
    const user = userEvent.setup();
    const { router } = renderCatalog('/catalog?page=3');
    await waitForRows();

    await user.type(screen.getByRole('searchbox', { name: 'Search catalog' }), 'nitrile');
    await waitFor(() => {
      expect(currentUrl(router)).toBe('/catalog?q=nitrile');
    });
    await screen.findByText('12 items match.');
    for (const row of bodyRows()) expect(row).toHaveTextContent(/Nitrile/);
  });

  it('sorts on the server when a column header is pressed', async () => {
    const user = userEvent.setup();
    const { router } = renderCatalog('/catalog?category=TLS');
    await waitForRows();

    await user.click(screen.getByRole('button', { name: 'Unit price' }));
    await waitFor(() => {
      expect(currentUrl(router)).toBe('/catalog?category=TLS&sort=price');
    });
    // Category bands only make sense in category order.
    await waitFor(() => {
      expect(screen.queryByRole('columnheader', { name: /TLS\s+Tools/ })).not.toBeInTheDocument();
    });
    const prices = bodyRows().map((row) =>
      Number(within(row).getAllByRole('cell').at(-1)!.textContent.replace(/[$,]/g, '')),
    );
    expect(prices).toEqual(prices.toSorted((a, b) => a - b));

    await user.click(screen.getByRole('button', { name: 'Group by category' }));
    expect(currentUrl(router)).toBe('/catalog?category=TLS');
  });

  it('pages through results', async () => {
    const user = userEvent.setup();
    const { router } = renderCatalog('/catalog?category=SAF');
    await waitForRows();

    const pager = screen.getByRole('navigation', { name: 'Catalog pages' });
    expect(within(pager).getByRole('button', { name: 'Previous' })).toBeDisabled();
    await user.click(within(pager).getByRole('button', { name: 'Next' }));
    expect(currentUrl(router)).toBe('/catalog?category=SAF&page=2');
    await screen.findByText('26–50 of 84 items');

    await user.selectOptions(within(pager).getByRole('combobox', { name: 'Rows per page' }), '100');
    expect(currentUrl(router)).toBe('/catalog?category=SAF&pageSize=100');
    await screen.findByText('1–84 of 84 items');
    expect(within(pager).getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('shows an empty state that clears the filters', async () => {
    const user = userEvent.setup();
    const { router } = renderCatalog('/catalog?q=zzzz-nothing');
    await screen.findByText('No items match these filters.');

    expect(screen.getByText('No items match “zzzz-nothing”')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Catalog pages' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(currentUrl(router)).toBe('/catalog');
    await screen.findByText('604 items match.');
    expect(screen.getByRole('searchbox', { name: 'Search catalog' })).toHaveValue('');
  });

  it('shows a retryable error when the API fails', async () => {
    const user = userEvent.setup();
    let fail = true;
    mockServer.use(
      http.get(`*${CATALOG_API.products}`, () =>
        fail
          ? HttpResponse.json(
              {
                error: { code: 'unavailable', message: 'Catalog service is down for maintenance.' },
              },
              { status: 503 },
            )
          : undefined,
      ),
    );
    renderCatalog();

    expect(await screen.findByText('Could not load catalog items')).toBeInTheDocument();
    expect(screen.getByText('Catalog service is down for maintenance.')).toBeInTheDocument();
    fail = false;
    await user.click(screen.getByRole('button', { name: /Try again/ }));
    await screen.findByText('604 items match.');
  });

  it('rejects responses that break the API contract', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockServer.use(
      http.get(`*${CATALOG_API.products}`, () => HttpResponse.json({ items: 'not a list' })),
    );
    renderCatalog();

    expect(
      await screen.findByText('The catalog service sent an unexpected response.'),
    ).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledWith(
      '[catalog] response did not match the API contract',
      expect.any(String),
      expect.anything(),
    );
    consoleError.mockRestore();
  });

  it('crashes on purpose when the demo flag is on', async () => {
    // In the console the shell's module boundary catches this; here the router's default one does.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderCatalog('/catalog', { flags: { 'demo.crash-catalog': true } });
    expect(
      (await screen.findAllByText(/simulated by the demo.crash-catalog flag/)).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    consoleError.mockRestore();
  });
});

describe('product detail', () => {
  it('opens from the list as a dialog and closes back to the same filtered list', async () => {
    const user = userEvent.setup();
    const { router } = renderCatalog('/catalog?q=nitrile&sort=price');
    await waitForRows();

    const link = screen.getAllByRole('link', { name: 'Nitrile gloves, size S' })[0]!;
    await user.click(link);
    expect(currentUrl(router)).toBe('/catalog/items/ks-70001?q=nitrile&sort=price');

    const dialog = await screen.findByRole('dialog', { name: 'Nitrile gloves, size S' });
    expect(within(dialog).getByText('KS-70001 · Bramwell Safety Works')).toBeInTheDocument();
    expect(within(dialog).getByText('Minimum order')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(currentUrl(router)).toBe('/catalog?q=nitrile&sort=price');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(link).toHaveFocus();
  });

  it('deep-links to an item', async () => {
    renderCatalog('/catalog/items/ks-70001');
    expect(
      await screen.findByRole('dialog', { name: 'Nitrile gloves, size S' }),
    ).toBeInTheDocument();
  });

  it('explains when an item does not exist', async () => {
    const user = userEvent.setup();
    const { router } = renderCatalog('/catalog/items/ks-99999');
    const dialog = await screen.findByRole('dialog', { name: 'Item not found' });
    expect(within(dialog).getByText(/no longer in the catalog/)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Back to catalog' }));
    expect(currentUrl(router)).toBe('/catalog');
  });
});
