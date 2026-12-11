import type { InputHTMLAttributes, ReactNode, Ref } from 'react';
import { cx } from '../../utils/cx.ts';
import { Icon, type IconName } from '../Icon/Icon.tsx';
import { FieldShell } from './Field.tsx';
import styles from './Field.module.css';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'id'> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  hideLabel?: boolean;
  leadingIcon?: IconName;
  id?: string;
  size?: 'sm' | 'md';
  ref?: Ref<HTMLInputElement>;
}

export function TextField({
  label,
  hint,
  error,
  hideLabel,
  leadingIcon,
  required,
  id,
  size = 'md',
  className,
  type = 'text',
  ...inputProps
}: TextFieldProps) {
  return (
    <FieldShell
      label={label}
      hint={hint}
      error={error}
      required={required}
      hideLabel={hideLabel}
      id={id}
      className={className}
    >
      {(a11y) => (
        <span className={cx(styles.control, styles[size], leadingIcon && styles.withIcon)}>
          {leadingIcon && <Icon name={leadingIcon} className={styles.leadingIcon} />}
          <input type={type} className={styles.input} {...a11y} {...inputProps} />
        </span>
      )}
    </FieldShell>
  );
}
