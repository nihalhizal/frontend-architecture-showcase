import { cx } from '../../utils/cx.ts';
import styles from './Button.module.css';
import type { ButtonSize, ButtonVariant } from './Button.tsx';

/**
 * Button styling for elements that must stay links (router links that
 * navigate), so they look like buttons without pretending to be one.
 */
export function buttonClasses({
  variant = 'secondary',
  size = 'md',
}: { variant?: ButtonVariant; size?: ButtonSize } = {}): string {
  return cx(styles.button, styles[variant], styles[size], styles.asLink);
}
