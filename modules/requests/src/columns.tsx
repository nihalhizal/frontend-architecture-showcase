import { APPROVER_LIMIT_MINOR, type RequestSummary } from '@procura/contracts/api';
import { Badge, type DataTableColumn } from '@procura/ui';
import { Link } from 'react-router';
import { formatDate, formatMoney } from './format.ts';
import styles from './Requests.module.css';
import { StatusBadge } from './StatusBadge.tsx';

/**
 * Columns shared by "My requests" and the approval queue. What decides an
 * action (total, status) comes first so it stays visible on narrow screens.
 */
export function summaryColumns(options: {
  requester: boolean;
  /** Mark pending requests the viewer may not approve because of the amount. */
  flagOverLimit?: boolean;
}): DataTableColumn<RequestSummary>[] {
  return [
    {
      id: 'id',
      header: 'Request',
      rowHeader: true,
      width: '7rem',
      cell: (row) => (
        <Link className={styles.idLink} to={`/requests/${row.id}`}>
          {row.id}
        </Link>
      ),
    },
    ...(options.requester
      ? [
          {
            id: 'requester',
            header: 'Requester',
            cell: (row: RequestSummary) => row.requester.name,
          },
        ]
      : []),
    { id: 'total', header: 'Total', align: 'end', cell: (row) => formatMoney(row.total) },
    {
      id: 'status',
      header: 'Status',
      cell: (row) =>
        options.flagOverLimit &&
        row.status === 'pending' &&
        row.total.amountMinor > APPROVER_LIMIT_MINOR ? (
          <Badge tone="info">Needs administrator</Badge>
        ) : (
          <StatusBadge status={row.status} />
        ),
    },
    { id: 'items', header: 'Items', align: 'end', cell: (row) => row.lineCount },
    { id: 'submitted', header: 'Submitted', cell: (row) => formatDate(row.submittedAt) },
    { id: 'needed', header: 'Needed by', cell: (row) => formatDate(row.neededBy) },
  ];
}
