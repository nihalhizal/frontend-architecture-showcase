import * as RadixDialog from '@radix-ui/react-dialog';
import { type ReactNode, useRef } from 'react';
import { cx } from '../../utils/cx.ts';
import { IconButton } from '../Button/IconButton.tsx';
import styles from './Dialog.module.css';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Action buttons, rendered right-aligned in the footer. Put the primary action last. */
  actions?: ReactNode;
  size?: 'sm' | 'md';
  /** Prevents closing by Escape or outside click, e.g. while a request is in flight. */
  dismissible?: boolean;
  /**
   * 'alertdialog' for an urgent message that needs a response, such as a
   * session about to time out. Put `data-autofocus` on the control that
   * should take focus when it opens; otherwise the first control does.
   */
  role?: 'dialog' | 'alertdialog';
}

/**
 * Modal dialog for decisions that need protected focus (confirmations,
 * destructive actions). Radix provides the focus trap, scroll lock, Escape
 * handling and focus return; this component supplies the Procura styling.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  actions,
  size = 'sm',
  dismissible = true,
  role = 'dialog',
}: DialogProps) {
  // Radix only restores focus to its own <Dialog.Trigger>. Controlled dialogs are
  // opened from arbitrary buttons, so remember the opener and return focus to it.
  const returnFocusTo = useRef<HTMLElement | null>(null);

  const block = (event: Event) => {
    if (!dismissible) event.preventDefault();
  };

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={styles.overlay} />
        <RadixDialog.Content
          className={cx(styles.content, styles[size])}
          role={role}
          onOpenAutoFocus={(event) => {
            returnFocusTo.current =
              document.activeElement instanceof HTMLElement ? document.activeElement : null;
            const preferred = (
              event.currentTarget as HTMLElement | null
            )?.querySelector<HTMLElement>('[data-autofocus]');
            if (preferred) {
              event.preventDefault();
              preferred.focus();
            }
          }}
          onCloseAutoFocus={(event) => {
            const target = returnFocusTo.current;
            if (target?.isConnected) {
              event.preventDefault();
              target.focus();
            }
          }}
          onEscapeKeyDown={block}
          onPointerDownOutside={block}
          {...(description ? {} : { 'aria-describedby': undefined })}
        >
          <div className={styles.header}>
            <RadixDialog.Title className={styles.title}>{title}</RadixDialog.Title>
            {dismissible && (
              <RadixDialog.Close asChild>
                <IconButton icon="x" label="Close dialog" size="sm" />
              </RadixDialog.Close>
            )}
          </div>
          {description && (
            <RadixDialog.Description className={styles.description}>
              {description}
            </RadixDialog.Description>
          )}
          {children && <div className={styles.body}>{children}</div>}
          {actions && <div className={styles.actions}>{actions}</div>}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
