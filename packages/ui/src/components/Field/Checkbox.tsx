import { type InputHTMLAttributes, type ReactNode, type Ref, useId } from 'react';
import { cx } from '../../utils/cx.ts';
import styles from './Field.module.css';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  description?: ReactNode;
  ref?: Ref<HTMLInputElement>;
}

export function Checkbox({ label, description, id, className, ...inputProps }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = description ? `${inputId}-description` : undefined;

  return (
    <div className={cx(styles.check, className)}>
      <input
        type="checkbox"
        id={inputId}
        className={styles.checkbox}
        aria-describedby={descriptionId}
        {...inputProps}
      />
      <span className={styles.checkText}>
        <label htmlFor={inputId} className={styles.checkLabel}>
          {label}
        </label>
        {description && (
          <span id={descriptionId} className={styles.hint}>
            {description}
          </span>
        )}
      </span>
    </div>
  );
}
