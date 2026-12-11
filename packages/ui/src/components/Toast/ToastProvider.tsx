import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cx } from '../../utils/cx.ts';
import { IconButton } from '../Button/IconButton.tsx';
import { Icon, type IconName } from '../Icon/Icon.tsx';
import { type ToastApi, ToastContext, type ToastOptions, type ToastTone } from './toast-context.ts';
import styles from './Toast.module.css';

interface ToastItem {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
  duration: number | null;
}

const ICONS: Record<ToastTone, IconName> = {
  info: 'info',
  success: 'check-circle',
  warning: 'alert',
  danger: 'alert',
};

const DEFAULT_DURATION: Record<ToastTone, number | null> = {
  info: 5000,
  success: 5000,
  warning: 8000,
  // Errors stay until the user has read and closed them.
  danger: null,
};

const MAX_VISIBLE = 4;

function Toast({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: string) => void }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(toast.duration);

  useEffect(() => {
    if (remaining.current === null || paused) return;
    const startedAt = Date.now();
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, remaining.current);
    return () => {
      window.clearTimeout(timer);
      if (remaining.current !== null) {
        remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt));
      }
    };
  }, [paused, toast.id, onDismiss]);

  return (
    <li
      className={cx(styles.toast, styles[toast.tone])}
      // Pause auto-dismiss while the user is reading or interacting (WCAG 2.2.1).
      onMouseEnter={() => {
        setPaused(true);
      }}
      onMouseLeave={() => {
        setPaused(false);
      }}
      onFocus={() => {
        setPaused(true);
      }}
      onBlur={() => {
        setPaused(false);
      }}
    >
      <Icon name={ICONS[toast.tone]} className={styles.icon} />
      <div className={styles.text}>
        <p className={styles.title}>{toast.title}</p>
        {toast.description && <p className={styles.description}>{toast.description}</p>}
      </div>
      <IconButton
        icon="x"
        label="Dismiss notification"
        size="sm"
        onClick={() => {
          onDismiss(toast.id);
        }}
      />
    </li>
  );
}

let toastCounter = 0;

/**
 * Notification host. Polite and assertive live regions are always mounted so
 * screen readers announce toasts reliably; errors go to the assertive region.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const show = useCallback((options: ToastOptions) => {
    toastCounter += 1;
    const id = `toast-${toastCounter}`;
    const tone = options.tone ?? 'info';
    const item: ToastItem = {
      id,
      tone,
      title: options.title,
      ...(options.description ? { description: options.description } : {}),
      duration: options.duration === undefined ? DEFAULT_DURATION[tone] : options.duration,
    };
    setToasts((current) => [...current, item].slice(-MAX_VISIBLE));
    return id;
  }, []);

  const api = useMemo<ToastApi>(() => ({ show, dismiss }), [show, dismiss]);
  const polite = toasts.filter((toast) => toast.tone !== 'danger');
  const assertive = toasts.filter((toast) => toast.tone === 'danger');

  return (
    <ToastContext value={api}>
      {children}
      <section className={styles.viewport} aria-label="Notifications">
        <ol className={styles.list} aria-live="assertive" aria-relevant="additions">
          {assertive.map((toast) => (
            <Toast key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </ol>
        <ol className={styles.list} aria-live="polite" aria-relevant="additions">
          {polite.map((toast) => (
            <Toast key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </ol>
      </section>
    </ToastContext>
  );
}
