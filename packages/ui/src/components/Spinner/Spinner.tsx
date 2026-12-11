import { cx } from '../../utils/cx.ts';
import styles from './Spinner.module.css';

export interface SpinnerProps {
  /** When set, the spinner announces itself as a status; otherwise it is decorative. */
  label?: string;
  size?: 'sm' | 'md';
  className?: string;
}

export function Spinner({ label, size = 'md', className }: SpinnerProps) {
  const spinner = <span className={cx(styles.spinner, styles[size], className)} aria-hidden />;
  if (!label) return spinner;
  return (
    <span role="status" className={styles.labelled}>
      {spinner}
      <span className={styles.text}>{label}</span>
    </span>
  );
}
