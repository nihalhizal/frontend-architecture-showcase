import {
  DECISION_NOTE_MAX,
  DECISION_NOTE_MIN,
  decisionBlocker,
  type PurchaseRequest,
  type RequestLine,
} from '@procura/contracts/api';
import { useSession } from '@procura/platform';
import {
  Button,
  DataTable,
  type DataTableColumn,
  EmptyState,
  ErrorState,
  SectionHeader,
  Skeleton,
  TextAreaField,
  useToast,
} from '@procura/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { ApiRequestError, requestKeys, requestsApi } from './api.ts';
import { formatDate, formatDateTime, formatMoney, plural } from './format.ts';
import styles from './Requests.module.css';
import { StatusBadge } from './StatusBadge.tsx';

const lineColumns: DataTableColumn<RequestLine>[] = [
  {
    id: 'item',
    header: 'Item',
    rowHeader: true,
    cell: (line) => (
      <span className={styles.itemCell}>
        <span className={styles.itemName}>{line.name}</span>
        <span className={styles.sub}>
          {line.sku} · {line.unit}
        </span>
      </span>
    ),
  },
  { id: 'price', header: 'Unit price', align: 'end', cell: (line) => formatMoney(line.unitPrice) },
  { id: 'quantity', header: 'Quantity', align: 'end', cell: (line) => line.quantity },
  { id: 'total', header: 'Line total', align: 'end', cell: (line) => formatMoney(line.lineTotal) },
];

function DecisionPanel({ request, userId }: { request: PurchaseRequest; userId: string }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [note, setNote] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);

  const decide = useMutation({
    mutationFn: (outcome: 'approved' | 'rejected') =>
      requestsApi.decide(userId, request.id, { outcome, note }),
    onSuccess: (updated) => {
      queryClient.setQueryData(requestKeys.detail(userId, updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: [...requestKeys.forUser(userId), 'list'] });
      toast.show({
        tone: updated.status === 'approved' ? 'success' : 'info',
        title: `${updated.id} ${updated.status}`,
        description: `${updated.requester.name} can see the decision now.`,
      });
    },
    onError: (error) => {
      if (error instanceof ApiRequestError && error.fields.note) setNoteError(error.fields.note);
    },
  });

  const reject = () => {
    if (note.trim().length < DECISION_NOTE_MIN) {
      setNoteError('Tell the requester why, in a few words.');
      return;
    }
    setNoteError(null);
    decide.mutate('rejected');
  };

  return (
    <section className={styles.panel} aria-labelledby="decision-title">
      <h2 id="decision-title" className={styles.panelTitle}>
        Your decision
      </h2>
      <TextAreaField
        label="Note to the requester"
        hint="Optional when approving, required when rejecting."
        maxLength={DECISION_NOTE_MAX}
        value={note}
        error={noteError}
        onChange={(event) => {
          setNote(event.target.value);
        }}
      />
      {decide.isError && !noteError && (
        <ErrorState title="The decision was not saved" description={decide.error.message} />
      )}
      <div className={styles.decisionActions}>
        <Button
          variant="primary"
          leadingIcon="check"
          loading={decide.isPending && decide.variables === 'approved'}
          disabled={decide.isPending}
          onClick={() => {
            setNoteError(null);
            decide.mutate('approved');
          }}
        >
          Approve
        </Button>
        <Button
          variant="danger"
          leadingIcon="x"
          loading={decide.isPending && decide.variables === 'rejected'}
          disabled={decide.isPending}
          onClick={reject}
        >
          Reject
        </Button>
      </div>
    </section>
  );
}

function Outcome({ request, viewerId }: { request: PurchaseRequest; viewerId: string }) {
  if (!request.decision) {
    return (
      <p className={styles.muted}>
        {request.requester.id === viewerId
          ? 'Waiting for an approver. You will see the decision here.'
          : 'Waiting for a decision.'}
      </p>
    );
  }
  const { outcome, by, at, note } = request.decision;
  return (
    <section className={styles.panel} aria-labelledby="outcome-title">
      <h2 id="outcome-title" className={styles.panelTitle}>
        {outcome === 'approved' ? 'Approved' : 'Rejected'} by {by.name}
      </h2>
      <p className={styles.muted}>{formatDateTime(at)}</p>
      {note && <p>{note}</p>}
    </section>
  );
}

export function RequestDetailPage() {
  const { id = '' } = useParams();
  const { user, permissions } = useSession();
  const request = useQuery({
    queryKey: requestKeys.detail(user.id, id),
    queryFn: ({ signal }) => requestsApi.detail(user.id, id, signal),
    retry: (count, error) =>
      !(error instanceof ApiRequestError && error.status === 404) && count < 1,
  });

  const canApprove = permissions.has('requests:approve');
  const back =
    canApprove && request.data?.requester.id !== user.id
      ? { to: '/requests/approvals', label: '← Approvals' }
      : { to: '/requests', label: '← My requests' };

  if (request.isPending) {
    return (
      <div className={styles.page} role="status" aria-label={`Loading ${id}`}>
        <Skeleton height="2.5rem" width="40%" />
        <Skeleton height="10rem" />
      </div>
    );
  }
  if (request.isError) {
    const missing = request.error instanceof ApiRequestError && request.error.status === 404;
    return (
      <div className={styles.page}>
        <Link className={styles.backLink} to={back.to}>
          {back.label}
        </Link>
        {missing ? (
          <EmptyState
            icon="search"
            title={`Request ${id} was not found`}
            description="It may not exist, or it belongs to someone whose requests your role cannot see."
          />
        ) : (
          <ErrorState
            title="Could not load this request"
            description={request.error.message}
            retrying={request.isFetching}
            onRetry={() => {
              void request.refetch();
            }}
          />
        )}
      </div>
    );
  }

  const data = request.data;
  const blocker = decisionBlocker(data, {
    id: user.id,
    canApprove,
    isAdmin: permissions.has('admin:access'),
  });
  const showDecision = canApprove && data.status === 'pending' && data.requester.id !== user.id;

  return (
    <div className={styles.page}>
      <Link className={styles.backLink} to={back.to}>
        {back.label}
      </Link>
      <SectionHeader
        tone="requests"
        code={data.id}
        title="Purchase request"
        description={`${plural(data.lineCount, 'item')} for ${formatMoney(data.total)}`}
        aside={<StatusBadge status={data.status} />}
      />
      <dl className={styles.meta}>
        <div>
          <dt>Requester</dt>
          <dd>{data.requester.name}</dd>
        </div>
        <div>
          <dt>Submitted</dt>
          <dd>{formatDateTime(data.submittedAt)}</dd>
        </div>
        <div>
          <dt>Needed by</dt>
          <dd>{formatDate(data.neededBy)}</dd>
        </div>
        <div>
          <dt>Total</dt>
          <dd>{formatMoney(data.total)}</dd>
        </div>
      </dl>
      <section className={styles.panel} aria-labelledby="justification-title">
        <h2 id="justification-title" className={styles.panelTitle}>
          Justification
        </h2>
        <p>{data.justification}</p>
      </section>
      <DataTable
        caption={`Items in ${data.id}`}
        columns={lineColumns}
        rows={data.lines}
        getRowId={(line) => line.productId}
      />
      {showDecision ? (
        blocker ? (
          <section className={styles.panel} aria-labelledby="decision-title">
            <h2 id="decision-title" className={styles.panelTitle}>
              Your decision
            </h2>
            <p>{blocker}</p>
          </section>
        ) : (
          <DecisionPanel request={data} userId={user.id} />
        )
      ) : (
        <Outcome request={data} viewerId={user.id} />
      )}
    </div>
  );
}
