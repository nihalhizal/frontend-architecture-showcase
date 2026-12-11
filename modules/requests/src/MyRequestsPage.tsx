import { useSession } from '@procura/platform';
import {
  buttonClasses,
  DataTable,
  EmptyState,
  ErrorState,
  SectionHeader,
  SelectField,
  Skeleton,
} from '@procura/ui';
import { useQuery } from '@tanstack/react-query';
import { Link, Navigate, useSearchParams } from 'react-router';
import { requestKeys, requestsApi } from './api.ts';
import { summaryColumns } from './columns.tsx';
import { formatMoney, plural } from './format.ts';
import styles from './Requests.module.css';
import { parseStatus, STATUS_LABELS } from './status.ts';

function DraftBand({ userId }: { userId: string }) {
  const draft = useQuery({
    queryKey: requestKeys.draft(userId),
    queryFn: ({ signal }) => requestsApi.draft(userId, signal),
    // Items may have been added from the catalog since this was cached.
    staleTime: 0,
  });

  if (draft.isPending) return <Skeleton height="4.5rem" />;
  if (draft.isError) {
    return (
      <ErrorState
        title="Could not load your draft request"
        description={draft.error.message}
        onRetry={() => {
          void draft.refetch();
        }}
      />
    );
  }
  const { lines, total } = draft.data;
  return (
    <section className={styles.draftBand} aria-labelledby="draft-band-title">
      <div>
        <h2 id="draft-band-title" className={styles.draftTitle}>
          Draft request
        </h2>
        <p className={styles.muted}>
          {lines.length === 0
            ? 'Empty. Add items from the product catalog, then submit them here.'
            : `${plural(lines.length, 'item')} · ${formatMoney(total)} · not submitted yet`}
        </p>
      </div>
      {lines.length === 0 ? (
        <Link className={buttonClasses()} to="/catalog">
          Browse the catalog
        </Link>
      ) : (
        <Link className={buttonClasses({ variant: 'primary' })} to="/requests/draft">
          Review and submit
        </Link>
      )}
    </section>
  );
}

export function MyRequestsPage() {
  const { user, permissions } = useSession();
  const canCreate = permissions.has('requests:create');
  const [searchParams, setSearchParams] = useSearchParams();
  const status = parseStatus(searchParams.get('status'));
  const list = useQuery({
    queryKey: requestKeys.list(user.id, 'mine', status),
    queryFn: ({ signal }) => requestsApi.list(user.id, 'mine', status, signal),
    enabled: canCreate,
  });

  // Approvers have no requests of their own: their home here is the queue.
  if (!canCreate) return <Navigate to="/requests/approvals" replace />;

  return (
    <div className={styles.page}>
      <SectionHeader
        tone="requests"
        title="My requests"
        description="Purchase requests you have drafted or submitted, and their approval status."
      />
      <DraftBand userId={user.id} />

      <div className={styles.toolbar}>
        <h2 className={styles.panelTitle}>Submitted</h2>
        <SelectField
          label="Status"
          className={styles.filter}
          size="sm"
          value={status ?? ''}
          options={[
            { value: '', label: 'All statuses' },
            ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
          ]}
          onChange={(event) => {
            const next = parseStatus(event.target.value);
            setSearchParams(next ? { status: next } : {}, { replace: true });
          }}
        />
      </div>

      {list.isError ? (
        <ErrorState
          title="Could not load your requests"
          description={list.error.message}
          retrying={list.isFetching}
          onRetry={() => {
            void list.refetch();
          }}
        />
      ) : (
        <DataTable
          caption="Your submitted requests"
          columns={summaryColumns({ requester: false })}
          rows={list.data?.items ?? []}
          getRowId={(row) => row.id}
          loading={list.isPending}
          emptyState={
            <EmptyState
              icon="requests"
              title={
                status ? `No ${STATUS_LABELS[status].toLowerCase()} requests` : 'No requests yet'
              }
              description={
                status
                  ? 'Choose another status to see the rest.'
                  : 'Submit your draft request and it will be listed here.'
              }
            />
          }
        />
      )}
    </div>
  );
}
