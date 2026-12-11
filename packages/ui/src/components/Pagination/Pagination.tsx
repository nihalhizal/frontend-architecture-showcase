import { Button } from '../Button/Button.tsx';
import { SelectField } from '../Field/SelectField.tsx';
import styles from './Pagination.module.css';

export interface PaginationProps {
  /** 1-based current page. */
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  pageSizeOptions?: readonly number[];
  onPageSizeChange?: (pageSize: number) => void;
  /** Plural noun for the range text, e.g. "items". */
  itemLabel?: string;
  /** Accessible name of the navigation landmark. */
  label?: string;
  disabled?: boolean;
}

const numberFormat = new Intl.NumberFormat('en-US');

/** Previous/next paging with a range summary; suited to server-side paged tables. */
export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  itemLabel = 'items',
  label = 'Pagination',
  disabled = false,
}: PaginationProps) {
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <nav className={styles.pagination} aria-label={label}>
      <p className={styles.range}>
        {total === 0
          ? `No ${itemLabel}`
          : `${numberFormat.format(first)}–${numberFormat.format(last)} of ${numberFormat.format(total)} ${itemLabel}`}
      </p>
      <div className={styles.controls}>
        {pageSizeOptions && onPageSizeChange && (
          <SelectField
            label="Rows per page"
            size="sm"
            className={styles.pageSize}
            disabled={disabled}
            value={String(pageSize)}
            options={pageSizeOptions.map((size) => ({ value: String(size), label: String(size) }))}
            onChange={(event) => {
              onPageSizeChange(Number(event.target.value));
            }}
          />
        )}
        <Button
          size="sm"
          leadingIcon="chevron-left"
          disabled={disabled || page <= 1}
          onClick={() => {
            onPageChange(page - 1);
          }}
        >
          Previous
        </Button>
        <span className={styles.position}>
          Page {numberFormat.format(Math.min(page, Math.max(totalPages, 1)))} of{' '}
          {numberFormat.format(Math.max(totalPages, 1))}
        </span>
        <Button
          size="sm"
          trailingIcon="chevron-right"
          disabled={disabled || page >= totalPages}
          onClick={() => {
            onPageChange(page + 1);
          }}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
