import { Fragment, type ReactNode } from 'react';
import { cx } from '../../utils/cx.ts';
import { Skeleton } from '../Feedback/Feedback.tsx';
import { Icon } from '../Icon/Icon.tsx';
import { VisuallyHidden } from '../VisuallyHidden/VisuallyHidden.tsx';
import styles from './DataTable.module.css';

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  readonly columnId: string;
  readonly direction: SortDirection;
}

export interface DataTableColumn<Row> {
  readonly id: string;
  readonly header: ReactNode;
  readonly cell: (row: Row) => ReactNode;
  readonly align?: 'start' | 'end';
  readonly sortable?: boolean;
  /** CSS width, e.g. '8rem' or '20%'. */
  readonly width?: string;
  /** Render the cell as the row header (`<th scope="row">`) for screen readers. */
  readonly rowHeader?: boolean;
  /**
   * Label shown next to the value in the stacked (narrow) layout. Defaults to
   * the header when it is a string; without one the value spans the line.
   */
  readonly label?: string;
  /**
   * Show this cell as the title of each stacked row. Defaults to the row
   * header column.
   */
  readonly stackedTitle?: boolean;
}

export interface DataTableGroup {
  readonly id: string;
  readonly label: ReactNode;
  /** Optional short code shown on the band, e.g. a category code. */
  readonly code?: string;
  /**
   * Item count shown on the band. Defaults to the rows rendered in the group;
   * pass the true total for paged data, or null to hide it.
   */
  readonly count?: number | null;
}

export interface DataTableProps<Row> {
  /** Accessible name of the table. Visually hidden unless `showCaption`. */
  caption: string;
  showCaption?: boolean;
  columns: readonly DataTableColumn<Row>[];
  rows: readonly Row[];
  getRowId: (row: Row) => string;
  /** Controlled sorting: the table only reports intent; data ordering happens upstream. */
  sort?: SortState | null;
  onSortChange?: (sort: SortState) => void;
  /** Consecutive rows with the same group id are rendered under one section band. */
  getGroup?: (row: Row) => DataTableGroup;
  loading?: boolean;
  loadingRowCount?: number;
  /** Rows shown are stale while newer data loads (e.g. the next page). */
  refreshing?: boolean;
  /** Rendered when not loading and there are no rows. */
  emptyState?: ReactNode;
  density?: 'compact' | 'comfortable';
  /**
   * Below about 36rem of width, show each row as a stacked block of
   * label/value lines instead of scrolling sideways. On by default.
   */
  stackOnNarrow?: boolean;
  className?: string;
}

function nextSort(current: SortState | null | undefined, columnId: string): SortState {
  if (current?.columnId === columnId) {
    return { columnId, direction: current.direction === 'asc' ? 'desc' : 'asc' };
  }
  return { columnId, direction: 'asc' };
}

const labelOf = <Row,>(column: DataTableColumn<Row>) =>
  column.label ?? (typeof column.header === 'string' ? column.header : undefined);

/**
 * Accessible data table in the price-book style: tabular figures, hairline
 * rows, optional section bands. On narrow containers each row stacks into
 * label/value lines (sortable headers stay as a sort bar); with
 * `stackOnNarrow={false}` it scrolls sideways in a focusable region instead.
 *
 * Table roles are set explicitly because the stacked layout changes `display`,
 * which some browsers treat as dropping table semantics.
 */
export function DataTable<Row>({
  caption,
  showCaption = false,
  columns,
  rows,
  getRowId,
  sort,
  onSortChange,
  getGroup,
  loading = false,
  loadingRowCount = 6,
  refreshing = false,
  emptyState,
  density = 'comfortable',
  stackOnNarrow = true,
  className,
}: DataTableProps<Row>) {
  const isEmpty = !loading && rows.length === 0;
  const titleColumnId = (
    columns.find((column) => column.stackedTitle) ?? columns.find((column) => column.rowHeader)
  )?.id;

  const renderRow = (row: Row) => (
    <tr key={getRowId(row)} role="row">
      {columns.map((column) => {
        const CellTag = column.rowHeader ? 'th' : 'td';
        const title = column.id === titleColumnId;
        return (
          <CellTag
            key={column.id}
            {...(column.rowHeader ? { scope: 'row', role: 'rowheader' } : { role: 'cell' })}
            data-label={title ? undefined : labelOf(column)}
            className={cx(styles.cell, column.align === 'end' && styles.end, title && styles.title)}
          >
            {column.cell(row)}
          </CellTag>
        );
      })}
    </tr>
  );

  const renderBody = () => {
    if (loading) {
      return Array.from({ length: loadingRowCount }, (_, index) => (
        <tr key={`loading-${String(index)}`} aria-hidden className={styles.loadingRow}>
          {columns.map((column) => (
            <td key={column.id} className={styles.cell}>
              <Skeleton width={column.align === 'end' ? '4rem' : '70%'} />
            </td>
          ))}
        </tr>
      ));
    }
    if (isEmpty) {
      return (
        <tr role="row">
          <td colSpan={columns.length} role="cell" className={styles.emptyCell}>
            {emptyState ?? 'No rows to show.'}
          </td>
        </tr>
      );
    }
    if (!getGroup) return rows.map(renderRow);

    const groups: { group: DataTableGroup; rows: Row[] }[] = [];
    for (const row of rows) {
      const group = getGroup(row);
      const last = groups.at(-1);
      if (last?.group.id === group.id) last.rows.push(row);
      else groups.push({ group, rows: [row] });
    }
    return groups.map(({ group, rows: groupRows }) => (
      <Fragment key={group.id}>
        <tr className={styles.bandRow} role="row">
          <th colSpan={columns.length} scope="colgroup" role="columnheader" className={styles.band}>
            {group.code && <span className={styles.bandCode}>{group.code}</span>} {group.label}{' '}
            {group.count !== null && (
              <span className={styles.bandCount}>
                {(group.count ?? groupRows.length) === 1
                  ? '1 item'
                  : `${String(group.count ?? groupRows.length)} items`}
              </span>
            )}
          </th>
        </tr>
        {groupRows.map(renderRow)}
      </Fragment>
    ));
  };

  return (
    <div
      className={cx(styles.scroller, stackOnNarrow && styles.stackable, className)}
      // Focusable so keyboard users can scroll a wide table (WCAG 2.1.1).
      tabIndex={0}
      role="region"
      aria-label={caption}
    >
      <table
        role="table"
        className={cx(styles.table, styles[density], refreshing && !loading && styles.refreshing)}
        aria-busy={loading || refreshing || undefined}
      >
        <caption className={showCaption ? styles.caption : undefined}>
          {showCaption ? caption : <VisuallyHidden>{caption}</VisuallyHidden>}
          {loading && <VisuallyHidden> (loading)</VisuallyHidden>}
        </caption>
        <thead role="rowgroup">
          <tr role="row">
            {columns.map((column) => {
              const active = sort?.columnId === column.id ? sort.direction : null;
              const ariaSort =
                active === 'asc' ? 'ascending' : active === 'desc' ? 'descending' : undefined;
              return (
                <th
                  key={column.id}
                  scope="col"
                  role="columnheader"
                  aria-sort={column.sortable ? (ariaSort ?? 'none') : undefined}
                  className={cx(styles.headerCell, column.align === 'end' && styles.end)}
                  style={column.width ? { width: column.width } : undefined}
                >
                  {column.sortable && onSortChange ? (
                    <button
                      type="button"
                      className={styles.sortButton}
                      onClick={() => {
                        onSortChange(nextSort(sort, column.id));
                      }}
                    >
                      {column.header}
                      <Icon
                        name={
                          active === 'asc' ? 'sort-asc' : active === 'desc' ? 'sort-desc' : 'sort'
                        }
                        size={14}
                        className={cx(styles.sortIcon, active && styles.sortActive)}
                      />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody role="rowgroup">{renderBody()}</tbody>
      </table>
    </div>
  );
}
