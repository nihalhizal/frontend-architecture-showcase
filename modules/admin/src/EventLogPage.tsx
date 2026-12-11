import { APP_EVENT_TYPES, type AppEventType } from '@procura/contracts';
import { type LoggedEvent, useEventLog, usePlatform } from '@procura/platform';
import {
  Button,
  DataTable,
  type DataTableColumn,
  EmptyState,
  SectionHeader,
  SelectField,
} from '@procura/ui';
import { useSearchParams } from 'react-router';
import styles from './Admin.module.css';
import { describeEvent, EVENT_ROUTES } from './describe-event.ts';

const time = new Intl.DateTimeFormat('en-US', { timeStyle: 'medium' });

const isEventType = (value: string | null): value is AppEventType =>
  (APP_EVENT_TYPES as readonly (string | null)[]).includes(value);

const columns: DataTableColumn<LoggedEvent>[] = [
  { id: 'time', header: 'Time', cell: (event) => time.format(event.at), width: '7rem' },
  {
    id: 'type',
    header: 'Event',
    rowHeader: true,
    cell: (event) => (
      <span className={styles.permissionCell}>
        <code className={styles.code}>{event.type}</code>
        <span className={styles.muted}>{EVENT_ROUTES[event.type]}</span>
      </span>
    ),
  },
  {
    id: 'summary',
    header: 'What happened',
    cell: (event) => <span className={styles.summary}>{describeEvent(event)}</span>,
  },
  {
    id: 'payload',
    header: 'Payload',
    cell: (event) => (
      <details>
        <summary>JSON</summary>
        <pre className={styles.payload}>{JSON.stringify(event.payload, null, 2)}</pre>
      </details>
    ),
  },
];

export function EventLogPage() {
  const { eventLog } = usePlatform();
  const events = useEventLog();
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get('type');
  const type = isEventType(raw) ? raw : undefined;
  const shown = type ? events.filter((event) => event.type === type) : events;

  return (
    <div className={styles.page}>
      <SectionHeader
        tone="admin"
        title="Event log"
        description="Messages modules sent each other since this page was loaded (kept in memory only). Modules never import each other; this bus is their only line."
        aside={`${String(events.length)} recorded`}
      />
      <div className={styles.toolbar}>
        <SelectField
          label="Event type"
          size="sm"
          className={styles.filter}
          value={type ?? ''}
          options={[
            { value: '', label: 'All events' },
            ...APP_EVENT_TYPES.map((value) => ({ value, label: value })),
          ]}
          onChange={(event) => {
            const next = event.target.value;
            setSearchParams(isEventType(next) ? { type: next } : {}, { replace: true });
          }}
        />
        <Button
          size="sm"
          variant="ghost"
          leadingIcon="trash"
          disabled={events.length === 0}
          onClick={() => {
            eventLog.clear();
          }}
        >
          Clear log
        </Button>
      </div>
      <p className={styles.muted} role="status">
        {shown.length === 0
          ? 'No events recorded yet.'
          : `Showing ${String(shown.length)} of ${String(events.length)}, newest first.`}
      </p>
      <DataTable
        caption="Recorded events"
        columns={columns}
        rows={shown}
        getRowId={(event) => String(event.id)}
        emptyState={
          <EmptyState
            icon="activity"
            title="Nothing recorded yet"
            description="Switch role, or add an item to a draft request from the catalog, then come back."
          />
        }
      />
    </div>
  );
}
