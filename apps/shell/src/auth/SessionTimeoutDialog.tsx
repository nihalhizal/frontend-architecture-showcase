import type { IdleSession } from '@procura/platform';
import { Button, Dialog, VisuallyHidden } from '@procura/ui';
import { useEffect, useState } from 'react';

/** Seconds left at which the countdown is read out; in between it stays quiet. */
const ANNOUNCE_AT = [60, 30, 10] as const;

const formatClock = (seconds: number) =>
  `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;

function useSecondsLeft(deadline: number, running: boolean) {
  const left = () => Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const [seconds, setSeconds] = useState(left);
  useEffect(() => {
    if (!running) return;
    const update = () => {
      setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    };
    update();
    const interval = setInterval(update, 1000);
    return () => {
      clearInterval(interval);
    };
  }, [deadline, running]);
  return seconds;
}

/**
 * Warns before the inactivity sign-out. An alertdialog, so it is announced
 * when it opens; focus starts on "Stay signed in". The visible countdown
 * ticks every second, but screen readers hear it only at a few thresholds.
 */
export default function SessionTimeoutDialog({ idle }: { idle: IdleSession }) {
  const { state, extend, signOut } = idle;
  const open = state.phase === 'warning';
  const seconds = useSecondsLeft(state.deadline, open);
  const [extending, setExtending] = useState(false);
  const announcement = ANNOUNCE_AT.find(
    (threshold) => seconds <= threshold && seconds > threshold - 1,
  );

  return (
    <Dialog
      open={open}
      onOpenChange={() => undefined}
      role="alertdialog"
      dismissible={false}
      title="Are you still there?"
      description="For your security, this demo signs you out after a period of inactivity."
      actions={
        <>
          <Button
            disabled={extending}
            onClick={() => {
              void signOut();
            }}
          >
            Sign out now
          </Button>
          <Button
            variant="primary"
            data-autofocus
            loading={extending}
            onClick={() => {
              setExtending(true);
              void extend().finally(() => {
                setExtending(false);
              });
            }}
          >
            Stay signed in
          </Button>
        </>
      }
    >
      <p>
        Signing you out in <strong aria-hidden="true">{formatClock(seconds)}</strong>
        <VisuallyHidden>{`${String(seconds)} seconds`}</VisuallyHidden>.
      </p>
      <VisuallyHidden>
        <span aria-live="assertive" aria-atomic="true">
          {announcement ? `${String(announcement)} seconds left before you are signed out.` : ''}
        </span>
      </VisuallyHidden>
    </Dialog>
  );
}
