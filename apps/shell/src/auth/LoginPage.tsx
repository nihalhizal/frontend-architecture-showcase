import {
  DEMO_TIMING_IDS,
  DEMO_TIMINGS,
  type DemoTimingId,
  isDemoTimingId,
  type Role,
  ROLE_LABELS,
  ROLES,
} from '@procura/contracts';
import { DEMO_USERS, useAuth, usePlatform, useSession } from '@procura/platform';
import { Icon, SelectField } from '@procura/ui';
import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { useShell } from '../app/shell-context.ts';
import { useDocumentTitle } from '../app/use-document-title.ts';
import { destinationAfterSignIn } from './landing.ts';
import styles from './LoginPage.module.css';

const ROLE_SUMMARY: Readonly<Record<Role, string>> = {
  requester: 'Browses the catalog and raises purchase requests.',
  approver: 'Reviews and decides on requests from the team.',
  admin: 'Manages permissions, feature flags and the event log.',
};

const formatDuration = (ms: number) => {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${String(seconds)} s`;
  const minutes = seconds / 60;
  return `${Number.isInteger(minutes) ? String(minutes) : minutes.toFixed(1)} min`;
};

const timingOptions = DEMO_TIMING_IDS.map((id) => {
  const timing = DEMO_TIMINGS[id];
  return {
    value: id,
    label: `${timing.label}: token ${formatDuration(timing.accessTtlMs)}, idle sign-out ${formatDuration(timing.idleTimeoutMs)}`,
  };
});

const END_MESSAGES = {
  expired: 'Your session expired. Sign in again to continue where you left off.',
  idle: 'You were signed out after a period of inactivity.',
} as const;

/**
 * Mock sign-in: no passwords. The visitor picks one of the fictional users;
 * the mock API issues an access and a refresh token for them.
 */
export function LoginPage() {
  const { auth, flags } = usePlatform();
  const { status, timing, endReason } = useAuth();
  const { registry } = useShell();
  const { user } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [selectedTiming, setSelectedTiming] = useState<DemoTimingId>(timing);
  const [pending, setPending] = useState<Role | null>(null);
  const [error, setError] = useState<string | null>(null);
  useDocumentTitle('Sign in');

  const returnTo = params.get('returnTo');
  const destination = (role: Role) =>
    destinationAfterSignIn(returnTo, role, registry, (flag) => flags.isEnabled(flag));

  // Already signed in (e.g. the back button): go on instead of showing the form.
  if (status === 'signed-in' && pending === null) {
    return <Navigate to={destination(user.role)} replace />;
  }

  const signIn = async (role: Role) => {
    setPending(role);
    setError(null);
    try {
      await auth.signIn(DEMO_USERS[role].id, selectedTiming);
      void navigate(destination(role), { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Signing in failed. Try again.');
      setPending(null);
    }
  };

  const notice = endReason === 'expired' || endReason === 'idle' ? END_MESSAGES[endReason] : null;

  return (
    <div className={styles.page}>
      <main className={styles.panel} aria-labelledby="login-title">
        <p className={styles.brand}>
          Procura <span className={styles.brandSub}>Kestrel Supply Co.</span>
        </p>
        <h1 id="login-title" className={styles.title}>
          Sign in to the demo
        </h1>
        <p className={styles.lead}>
          Choose a fictional user. There is no password: a mock API running in your browser issues
          short-lived tokens so you can see sign-in, token refresh and session timeouts at work.
        </p>

        {notice && (
          <p className={styles.notice} role="status">
            <Icon name="info" size={16} />
            {notice}
          </p>
        )}

        <ul className={styles.users} aria-label="Demo users">
          {ROLES.map((role) => {
            const user = DEMO_USERS[role];
            return (
              <li key={role}>
                <button
                  type="button"
                  className={styles.user}
                  disabled={pending !== null}
                  aria-busy={pending === role || undefined}
                  onClick={() => void signIn(role)}
                >
                  <span className={styles.userName}>Sign in as {user.name}</span>
                  <span className={styles.userRole}>{ROLE_LABELS[role]}</span>
                  <span className={styles.userSummary}>{ROLE_SUMMARY[role]}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <SelectField
          label="Demo timing"
          hint="Fast makes token refresh and the inactivity warning visible within a minute or two."
          options={timingOptions}
          value={selectedTiming}
          disabled={pending !== null}
          onChange={(event) => {
            if (isDemoTimingId(event.target.value)) setSelectedTiming(event.target.value);
          }}
        />

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
      </main>
    </div>
  );
}
