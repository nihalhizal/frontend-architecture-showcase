import type { ReactNode, Ref, TextareaHTMLAttributes } from 'react';
import { FieldShell } from './Field.tsx';
import styles from './Field.module.css';

export interface TextAreaFieldProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'id'
> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  hideLabel?: boolean;
  id?: string;
  ref?: Ref<HTMLTextAreaElement>;
}

export function TextAreaField({
  label,
  hint,
  error,
  hideLabel,
  required,
  id,
  className,
  rows = 3,
  ...textareaProps
}: TextAreaFieldProps) {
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
        <span className={styles.control}>
          <textarea rows={rows} className={styles.textarea} {...a11y} {...textareaProps} />
        </span>
      )}
    </FieldShell>
  );
}
