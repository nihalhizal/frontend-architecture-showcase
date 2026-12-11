import {
  type DraftRequest,
  JUSTIFICATION_MAX,
  JUSTIFICATION_MIN,
  LINE_QUANTITY_MAX,
  type RequestLine,
} from '@procura/contracts/api';
import { usePlatform, useSession } from '@procura/platform';
import {
  Button,
  buttonClasses,
  DataTable,
  type DataTableColumn,
  EmptyState,
  ErrorState,
  IconButton,
  SectionHeader,
  Skeleton,
  TextAreaField,
  TextField,
  useToast,
  VisuallyHidden,
} from '@procura/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ApiRequestError, requestKeys, requestsApi } from './api.ts';
import { formatMoney, plural } from './format.ts';
import styles from './Requests.module.css';

const todayIso = () => new Date().toISOString().slice(0, 10);

function quantityProblem(line: RequestLine, raw: string): string | null {
  const value = Number(raw);
  if (raw.trim() === '' || !Number.isInteger(value)) return 'Enter a whole number.';
  if (value < line.minOrderQuantity) return `Minimum ${String(line.minOrderQuantity)}.`;
  if (value > LINE_QUANTITY_MAX) return `At most ${String(LINE_QUANTITY_MAX)}.`;
  return null;
}

/** Quantity that saves when the field is left or Enter is pressed. */
function QuantityCell({
  line,
  serverError,
  onCommit,
}: {
  line: RequestLine;
  serverError: string | undefined;
  onCommit: (quantity: number) => void;
}) {
  const [text, setText] = useState(String(line.quantity));
  const [synced, setSynced] = useState(line.quantity);
  const [error, setError] = useState<string | null>(null);
  if (synced !== line.quantity) {
    setSynced(line.quantity);
    setText(String(line.quantity));
  }

  const commit = () => {
    if (text === String(line.quantity)) return;
    const problem = quantityProblem(line, text);
    setError(problem);
    if (!problem) onCommit(Number(text));
  };

  return (
    <TextField
      label={`Quantity of ${line.name}`}
      hideLabel
      size="sm"
      type="number"
      inputMode="numeric"
      min={line.minOrderQuantity}
      max={LINE_QUANTITY_MAX}
      className={styles.quantity}
      value={text}
      error={error ?? serverError}
      onChange={(event) => {
        setText(event.target.value);
      }}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          commit();
        }
      }}
    />
  );
}

function DraftEditor({ userId, draft }: { userId: string; draft: DraftRequest }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const { events } = usePlatform();
  const [justification, setJustification] = useState(draft.justification);
  const [neededBy, setNeededBy] = useState(draft.neededBy ?? '');
  const [fieldErrors, setFieldErrors] = useState<Readonly<Record<string, string>>>({});

  const saveDraft = (next: DraftRequest) => {
    queryClient.setQueryData(requestKeys.draft(userId), next);
  };
  const onLineError = (productId: string) => (error: Error) => {
    setFieldErrors((current) => ({
      ...current,
      [`lines.${productId}`]: error.message,
    }));
  };

  const setQuantity = useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      requestsApi.setQuantity(userId, productId, quantity),
    onSuccess: (next, { productId }) => {
      saveDraft(next);
      setFieldErrors(({ [`lines.${productId}`]: _cleared, ...rest }) => rest);
    },
    onError: (error, { productId }) => {
      onLineError(productId)(error);
    },
  });

  const removeLine = useMutation({
    mutationFn: (line: RequestLine) => requestsApi.removeLine(userId, line.productId),
    onSuccess: (next, line) => {
      saveDraft(next);
      toast.show({ tone: 'info', title: `Removed ${line.name} from the draft` });
    },
    onError: (error) => {
      toast.show({
        tone: 'danger',
        title: 'Could not remove the item',
        description: error.message,
      });
    },
  });

  const submit = useMutation({
    mutationFn: async () => {
      // Save the latest text first, so what is submitted is what is on screen.
      await requestsApi.updateDraft(userId, {
        justification,
        neededBy: neededBy === '' ? null : neededBy,
      });
      return requestsApi.submit(userId);
    },
    onSuccess: (request) => {
      queryClient.setQueryData(requestKeys.detail(userId, request.id), request);
      void queryClient.invalidateQueries({ queryKey: requestKeys.forUser(userId) });
      events.emit('requests/submitted', {
        requestId: request.id,
        itemCount: request.lineCount,
        total: request.total,
      });
      toast.show({
        tone: 'success',
        title: `${request.id} submitted for approval`,
        description: `${plural(request.lineCount, 'item')} · ${formatMoney(request.total)}`,
      });
      void navigate(`/requests/${request.id}`);
    },
    onError: (error) => {
      setFieldErrors(error instanceof ApiRequestError ? error.fields : {});
    },
  });

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const errors: Record<string, string> = {};
    if (justification.trim().length < JUSTIFICATION_MIN) {
      errors.justification = `Explain the need in at least ${String(JUSTIFICATION_MIN)} characters.`;
    }
    if (!neededBy) errors.neededBy = 'Choose the date you need the items by.';
    else if (neededBy < todayIso()) errors.neededBy = 'The date cannot be in the past.';
    setFieldErrors(errors);
    if (Object.keys(errors).length === 0) submit.mutate();
  };

  const columns: DataTableColumn<RequestLine>[] = [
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
    {
      id: 'price',
      header: 'Unit price',
      align: 'end',
      cell: (line) => formatMoney(line.unitPrice),
    },
    {
      id: 'quantity',
      header: 'Quantity',
      cell: (line) => (
        <QuantityCell
          line={line}
          serverError={fieldErrors[`lines.${line.productId}`]}
          onCommit={(quantity) => {
            setQuantity.mutate({ productId: line.productId, quantity });
          }}
        />
      ),
    },
    {
      id: 'total',
      header: 'Line total',
      align: 'end',
      cell: (line) => formatMoney(line.lineTotal),
    },
    {
      id: 'remove',
      header: <VisuallyHidden>Remove</VisuallyHidden>,
      align: 'end',
      cell: (line) => (
        <IconButton
          icon="trash"
          label={`Remove ${line.name}`}
          size="sm"
          disabled={removeLine.isPending}
          onClick={() => {
            removeLine.mutate(line);
          }}
        />
      ),
    },
  ];

  const unsubmittable =
    submit.error && !(submit.error instanceof ApiRequestError && submit.error.status === 422);

  return (
    <>
      <DataTable
        caption="Items in your draft request"
        columns={columns}
        rows={draft.lines}
        getRowId={(line) => line.productId}
      />
      <p className={styles.totals}>
        <span>Total</span>
        <span className={styles.totalValue}>{formatMoney(draft.total)}</span>
      </p>

      <form className={styles.form} onSubmit={onSubmit} noValidate aria-label="Submit request">
        <TextAreaField
          label="Why is this needed?"
          required
          rows={4}
          maxLength={JUSTIFICATION_MAX}
          hint={`The approver reads this first. ${String(justification.length)}/${String(JUSTIFICATION_MAX)}`}
          value={justification}
          error={fieldErrors.justification}
          onChange={(event) => {
            setJustification(event.target.value);
          }}
        />
        <TextField
          label="Needed by"
          type="date"
          required
          min={todayIso()}
          value={neededBy}
          error={fieldErrors.neededBy}
          onChange={(event) => {
            setNeededBy(event.target.value);
          }}
        />
        {(fieldErrors.lines ?? unsubmittable) && (
          <ErrorState
            className={styles.formError}
            title="The request was not submitted"
            description={fieldErrors.lines ?? submit.error?.message}
          />
        )}
        <div className={styles.formActions}>
          <Button type="submit" variant="primary" loading={submit.isPending}>
            Submit for approval
          </Button>
          <Link className={buttonClasses({ variant: 'ghost' })} to="/catalog">
            Add more items
          </Link>
        </div>
      </form>
    </>
  );
}

export function DraftPage() {
  const { user, permissions } = useSession();
  const canCreate = permissions.has('requests:create');
  const draft = useQuery({
    queryKey: requestKeys.draft(user.id),
    queryFn: ({ signal }) => requestsApi.draft(user.id, signal),
    staleTime: 0,
    enabled: canCreate,
  });

  return (
    <div className={styles.page}>
      <Link className={styles.backLink} to="/requests">
        ← My requests
      </Link>
      <SectionHeader
        tone="requests"
        title="Draft request"
        description="Check quantities, say why you need the items and when, then submit for approval."
        aside={
          draft.data && draft.data.lines.length > 0
            ? plural(draft.data.lines.length, 'item')
            : undefined
        }
      />
      {!canCreate ? (
        <EmptyState
          icon="requests"
          title="Your role cannot create requests"
          description="Drafting requests needs the requests:create permission."
        />
      ) : draft.isPending ? (
        <div role="status" aria-label="Loading your draft request">
          <Skeleton height="12rem" />
        </div>
      ) : draft.isError ? (
        <ErrorState
          title="Could not load your draft request"
          description={draft.error.message}
          retrying={draft.isFetching}
          onRetry={() => {
            void draft.refetch();
          }}
        />
      ) : draft.data.lines.length === 0 ? (
        <EmptyState
          icon="catalog"
          title="Your draft request is empty"
          description="Open an item in the product catalog and choose “Add to draft request”."
          action={
            <Link className={buttonClasses({ variant: 'primary' })} to="/catalog">
              Browse the catalog
            </Link>
          }
        />
      ) : (
        <DraftEditor key={user.id} userId={user.id} draft={draft.data} />
      )}
    </div>
  );
}
