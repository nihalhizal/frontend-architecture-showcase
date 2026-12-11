import { APPROVER_LIMIT_MINOR } from '@procura/contracts/api';
import { useSession } from '@procura/platform';
import { DataTable, EmptyState, ErrorState, SectionHeader, SelectField } from '@procura/ui';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router';
import { requestKeys, requestsApi } from './api.ts';
import { summaryColumns } from './columns.tsx';
import { formatMoney, plural } from './format.ts';
import styles from './Requests.module.css';
import { parseStatus, STATUS_LABELS } from './status.ts';

export function ApprovalsPage() {
  const { user, permissions } = useSession();
  const canApprove = permissions.has('requests:approve');
  const isAdmin = permissions.has('admin:access');
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('status');
  // The queue defaults to what needs action; "all" is explicit.
  const status = raw === 'all' ? undefined : (parseStatus(raw) ?? 'pending');
  const list = useQuery({
    queryKey: requestKeys.list(user.id, 'approvals', status),
    queryFn: ({ signal }) => requestsApi.list(user.id, 'approvals', status, signal),
    enabled: canApprove,
  });

  if (!canApprove) {
    return (
      <div className={styles.page}>
        <SectionHeader tone="requests" title="Approvals" />
        <EmptyState
          icon="approvals"
          title="Your role cannot approve requests"
          description="The approval queue needs the requests:approve permission. Switch to the approver persona to try it."
        />
      </div>
    );
  }

  const items = list.data?.items ?? [];
  const overLimit = isAdmin
    ? 0
    : items.filter(
        (item) => item.status === 'pending' && item.total.amountMinor > APPROVER_LIMIT_MINOR,
      ).length;

  return (
    <div className={styles.page}>
      <SectionHeader
        tone="requests"
        title="Approvals"
        description={`Requests from your colleagues. Approvers sign off up to ${formatMoney({ amountMinor: APPROVER_LIMIT_MINOR, currency: 'USD' })}; larger requests need an administrator.`}
        aside={
          status === 'pending' && list.data
            ? `${plural(items.length, 'request')} waiting`
            : undefined
        }
      />
      <div className={styles.toolbar}>
        <p className={styles.muted}>
          {status === 'pending'
            ? `Oldest first.${overLimit > 0 ? ` ${plural(overLimit, 'request')} over your limit.` : ''}`
            : 'Newest first.'}
        </p>
        <SelectField
          label="Status"
          size="sm"
          className={styles.filter}
          value={raw === 'all' ? 'all' : (status ?? 'pending')}
          options={[
            ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
            { value: 'all', label: 'All statuses' },
          ]}
          onChange={(event) => {
            const value = event.target.value;
            setSearchParams(value === 'pending' ? {} : { status: value }, { replace: true });
          }}
        />
      </div>
      {list.isError ? (
        <ErrorState
          title="Could not load the approval queue"
          description={list.error.message}
          retrying={list.isFetching}
          onRetry={() => {
            void list.refetch();
          }}
        />
      ) : (
        <DataTable
          caption="Requests for approval"
          columns={summaryColumns({ requester: true, flagOverLimit: !isAdmin })}
          rows={items}
          getRowId={(row) => row.id}
          loading={list.isPending}
          emptyState={
            <EmptyState
              icon="inbox"
              title={status === 'pending' ? 'Nothing waiting for you' : 'No requests here'}
              description={
                status === 'pending'
                  ? 'New requests from your colleagues will appear here.'
                  : 'Choose another status to see the rest.'
              }
            />
          }
        />
      )}
    </div>
  );
}
