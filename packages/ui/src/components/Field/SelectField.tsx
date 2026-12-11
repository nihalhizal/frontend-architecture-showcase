import type { ReactNode, Ref, SelectHTMLAttributes } from 'react';
import { cx } from '../../utils/cx.ts';
import { Icon } from '../Icon/Icon.tsx';
import { FieldShell } from './Field.tsx';
import styles from './Field.module.css';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectFieldProps extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'size' | 'id'
> {
  label: ReactNode;
  options: readonly SelectOption[];
  hint?: ReactNode;
  error?: ReactNode;
  hideLabel?: boolean;
  id?: string;
  size?: 'sm' | 'md';
  ref?: Ref<HTMLSelectElement>;
}

/** Native select: keeps platform keyboard behaviour and mobile pickers. */
export function SelectField({
  label,
  options,
  hint,
  error,
  hideLabel,
  required,
  id,
  size = 'md',
  className,
  ...selectProps
}: SelectFieldProps) {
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
        <span className={cx(styles.control, styles[size], styles.select)}>
          <select className={styles.input} {...a11y} {...selectProps}>
            {options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </select>
          <Icon name="chevron-down" className={styles.trailingIcon} />
        </span>
      )}
    </FieldShell>
  );
}
