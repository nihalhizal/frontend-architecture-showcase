import type { ButtonHTMLAttributes, Ref } from 'react';
import { cx } from '../../utils/cx.ts';
import { Icon, type IconName } from '../Icon/Icon.tsx';
import type { ButtonSize, ButtonVariant } from './Button.tsx';
import styles from './Button.module.css';

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-label'
> {
  icon: IconName;
  /** Required: an icon-only button needs an accessible name. Also shown as a tooltip. */
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  ref?: Ref<HTMLButtonElement>;
}

export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'md',
  type = 'button',
  className,
  title,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={title ?? label}
      className={cx(styles.button, styles[variant], styles[size], styles.iconOnly, className)}
      {...rest}
    >
      <Icon name={icon} />
    </button>
  );
}
