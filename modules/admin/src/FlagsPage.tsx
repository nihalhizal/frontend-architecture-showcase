import { FEATURE_FLAGS, type FeatureFlagKey } from '@procura/contracts';
import { useFlags, usePlatform, useSession } from '@procura/platform';
import { Badge, Button, Dialog, EmptyState, SectionHeader, Switch, useToast } from '@procura/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import styles from './Admin.module.css';
import { resetDemoData } from './api.ts';

/** Flags whose change deserves a second look, with what will happen. */
const CONFIRMATIONS: Partial<
  Record<FeatureFlagKey, { title: string; body: string; when: boolean }>
> = {
  'module.admin': {
    when: false,
    title: 'Turn off the admin module?',
    body: 'This screen is part of the admin module, so it will close. To bring it back, use “Restore default flags” on the page that replaces it.',
  },
  'demo.crash-catalog': {
    when: true,
    title: 'Make the catalog crash?',
    body: 'The catalog module will throw while rendering. The shell contains the failure: the rest of the console keeps working. Turn this off again here.',
  },
};

function FlagList() {
  const { flags } = usePlatform();
  const state = useFlags();
  const toast = useToast();
  const [pending, setPending] = useState<{ key: FeatureFlagKey; value: boolean } | null>(null);

  const apply = (key: FeatureFlagKey, value: boolean) => {
    flags.setFlag(key, value);
    const label = FEATURE_FLAGS.find((flag) => flag.key === key)?.label ?? key;
    toast.show({ tone: 'info', title: `${label} ${value ? 'on' : 'off'}` });
  };

  const confirmation = pending ? CONFIRMATIONS[pending.key] : undefined;
  const changed = FEATURE_FLAGS.some((flag) => state[flag.key] !== flag.defaultValue);

  return (
    <section className={styles.panel} aria-labelledby="flags-title">
      <div className={styles.toolbar}>
        <h2 id="flags-title" className={styles.sectionTitle}>
          Flags in this browser
        </h2>
        <Button
          size="sm"
          variant="ghost"
          leadingIcon="refresh"
          disabled={!changed}
          onClick={() => {
            flags.reset();
            toast.show({ tone: 'success', title: 'Feature flags restored to defaults' });
          }}
        >
          Restore defaults
        </Button>
      </div>
      <ul className={styles.flagList}>
        {FEATURE_FLAGS.map((flag) => (
          <li key={flag.key} className={styles.flagItem}>
            <Switch
              label={flag.label}
              description={flag.description}
              checked={state[flag.key]}
              onCheckedChange={(value) => {
                const rule = CONFIRMATIONS[flag.key];
                if (rule?.when === value) setPending({ key: flag.key, value });
                else apply(flag.key, value);
              }}
            />
            <span className={styles.flagMeta}>
              <code className={styles.code}>{flag.key}</code>
              {state[flag.key] !== flag.defaultValue && <Badge tone="warning">Changed</Badge>}
            </span>
          </li>
        ))}
      </ul>
      {state['demo.crash-catalog'] && (
        <p>
          The catalog is set to crash. <Link to="/catalog">Open the catalog</Link> to see the module
          boundary at work.
        </p>
      )}
      <Dialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title={confirmation?.title ?? ''}
        description={confirmation?.body}
        actions={
          <>
            <Button
              onClick={() => {
                setPending(null);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (pending) apply(pending.key, pending.value);
                setPending(null);
              }}
            >
              {pending?.value ? 'Turn on' : 'Turn off'}
            </Button>
          </>
        }
      />
    </section>
  );
}

function DemoData() {
  const { user } = useSession();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const reset = useMutation({
    mutationFn: () => resetDemoData(user.id),
    onSuccess: () => {
      setConfirming(false);
      // Every module's cached requests are now stale.
      void queryClient.invalidateQueries();
      toast.show({
        tone: 'success',
        title: 'Demo data reset',
        description: 'Requests are back to the seeded history and drafts are empty.',
      });
    },
  });

  return (
    <section className={styles.panel} aria-labelledby="demo-data-title">
      <h2 id="demo-data-title" className={styles.sectionTitle}>
        Demo data
      </h2>
      <p className={styles.muted}>
        Requests and drafts are kept by the mock backend in this browser’s storage. Resetting
        restores the seeded history.
      </p>
      <div>
        <Button
          variant="danger"
          leadingIcon="trash"
          onClick={() => {
            reset.reset();
            setConfirming(true);
          }}
        >
          Reset demo data
        </Button>
      </div>
      <Dialog
        open={confirming}
        dismissible={!reset.isPending}
        onOpenChange={setConfirming}
        title="Reset the demo data?"
        description="Every request submitted in this browser and every draft is removed, and the seeded history comes back. This cannot be undone."
        actions={
          <>
            <Button
              disabled={reset.isPending}
              onClick={() => {
                setConfirming(false);
              }}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={reset.isPending}
              onClick={() => {
                reset.mutate();
              }}
            >
              Reset data
            </Button>
          </>
        }
      >
        {reset.isError && <p role="alert">{reset.error.message}</p>}
      </Dialog>
    </section>
  );
}

export function FlagsPage() {
  const { permissions } = useSession();

  return (
    <div className={styles.page}>
      <SectionHeader
        tone="admin"
        title="Feature flags"
        description="Switch modules on or off for this browser. Changes apply at once: navigation, routes and cross-module events follow."
      />
      {permissions.has('flags:manage') ? (
        <>
          <FlagList />
          <DemoData />
        </>
      ) : (
        <EmptyState
          icon="flag"
          title="Your role cannot manage flags"
          description="Feature flags need the flags:manage permission."
        />
      )}
    </div>
  );
}
