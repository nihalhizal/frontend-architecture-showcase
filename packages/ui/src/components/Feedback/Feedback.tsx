import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../utils/cx.ts';
import { Button } from '../Button/Button.tsx';
import { Icon, type IconName } from '../Icon/Icon.tsx';
import styles from './Feedback.module.css';

export interface SkeletonProps {
  width?: CSSProperties['width'];
  height?: CSSProperties['height'];
  className?: string;
}

/** Placeholder block while content loads. Decorative: pair it with a status message. */
export function Skeleton({ width = '100%', height = '0.875rem', className }: SkeletonProps) {
  return <span className={cx(styles.skeleton, className)} style={{ width, height }} aria-hidden />;
}

interface StateLayoutProps {
  icon: IconName;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Explains why there is nothing to show and what to do next. */
export function EmptyState({ icon, title, description, action, className }: StateLayoutProps) {
  return (
    <div className={cx(styles.state, className)}>
      <Icon name={icon} size={28} className={styles.stateIcon} />
      <p className={styles.stateTitle}>{title}</p>
      {description && <p className={styles.stateDescription}>{description}</p>}
      {action && <div className={styles.stateAction}>{action}</div>}
    </div>
  );
}

export interface ErrorStateProps {
  title?: ReactNode;
  description?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  retrying?: boolean;
  className?: string;
}

/** A failed load or action, announced to assistive tech, with a way to recover. */
export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
  retryLabel = 'Try again',
  retrying = false,
  className,
}: ErrorStateProps) {
  return (
    <div role="alert" className={cx(styles.state, styles.error, className)}>
      <Icon name="alert" size={28} className={styles.stateIcon} />
      <p className={styles.stateTitle}>{title}</p>
      {description && <p className={styles.stateDescription}>{description}</p>}
      {onRetry && (
        <div className={styles.stateAction}>
          <Button leadingIcon="refresh" onClick={onRetry} loading={retrying}>
            {retryLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
