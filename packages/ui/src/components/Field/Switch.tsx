import { type ReactNode, useId } from 'react';
import { cx } from '../../utils/cx.ts';
import styles from './Field.module.css';

export interface SwitchProps {
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  className?: string;
}

/** An on/off setting that applies immediately (WAI-ARIA switch pattern). */
export function Switch({
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
  id,
  className,
}: SwitchProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const labelId = `${switchId}-label`;
  const descriptionId = description ? `${switchId}-description` : undefined;

  return (
    <div className={cx(styles.switchRow, className)}>
      <span className={styles.checkText}>
        <span id={labelId} className={styles.checkLabel}>
          {label}
        </span>
        {description && (
          <span id={descriptionId} className={styles.hint}>
            {description}
          </span>
        )}
      </span>
      <button
        type="button"
        role="switch"
        id={switchId}
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={descriptionId}
        disabled={disabled}
        className={styles.switch}
        onClick={() => {
          onCheckedChange(!checked);
        }}
      >
        <span className={styles.thumb} aria-hidden />
        <span className={styles.switchState} aria-hidden>
          {checked ? 'On' : 'Off'}
        </span>
      </button>
    </div>
  );
}
