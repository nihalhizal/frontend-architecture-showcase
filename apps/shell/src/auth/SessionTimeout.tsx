import { useIdleSession } from '@procura/platform';
import { lazy, Suspense, useState } from 'react';

// The dialog (and the Radix code behind it) is fetched the first time it is needed,
// so it stays out of the shell's first load. The idle timer itself is tiny and eager.
const SessionTimeoutDialog = lazy(() => import('./SessionTimeoutDialog.tsx'));

/** Runs the inactivity timer and shows the warning dialog when it fires. */
export function SessionTimeout() {
  const idle = useIdleSession();
  const [needed, setNeeded] = useState(false);
  // Derived during render: once the warning has shown, keep the dialog mounted so it can close normally.
  if (idle.state.phase === 'warning' && !needed) setNeeded(true);
  if (!needed) return null;
  return (
    <Suspense fallback={null}>
      <SessionTimeoutDialog idle={idle} />
    </Suspense>
  );
}
