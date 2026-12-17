import { useState } from 'react';
import preview from '../../../.storybook/preview.tsx';
import { Button } from '../Button/Button.tsx';
import { Dialog, type DialogProps } from './Dialog.tsx';

function DialogDemo(
  props: Omit<DialogProps, 'open' | 'onOpenChange' | 'actions'> & { confirm: string },
) {
  const { confirm, ...rest } = props;
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
  };
  return (
    <>
      <Button
        onClick={() => {
          setOpen(true);
        }}
      >
        Open dialog
      </Button>
      <Dialog
        {...rest}
        open={open}
        onOpenChange={setOpen}
        actions={
          <>
            <Button onClick={close}>Cancel</Button>
            <Button
              variant={rest.role === 'alertdialog' ? 'primary' : 'danger'}
              data-autofocus={rest.role === 'alertdialog' || undefined}
              onClick={close}
            >
              {confirm}
            </Button>
          </>
        }
      />
    </>
  );
}

const meta = preview.meta({
  title: 'Overlays/Dialog',
  component: Dialog,
  parameters: { layout: 'centered' },
});

/** Opens from a button: focus moves inside, Escape closes, focus returns to the button. */
export const Confirmation = meta.story({
  render: () => (
    <DialogDemo
      title="Reset the demo data?"
      description="Every request submitted in this browser is removed. This cannot be undone."
      confirm="Reset data"
    />
  ),
});

/** Cannot be dismissed with Escape or a click outside, e.g. while a request is in flight. */
export const NotDismissible = meta.story({
  render: () => (
    <DialogDemo
      title="Submitting request"
      description="Wait for the request to finish."
      dismissible={false}
      confirm="Done"
    />
  ),
});

/** An alertdialog with focus on the action marked data-autofocus, as the session timeout uses it. */
export const AlertDialog = meta.story({
  render: () => (
    <DialogDemo
      role="alertdialog"
      dismissible={false}
      title="Are you still there?"
      description="For your security, this demo signs you out after a period of inactivity."
      confirm="Stay signed in"
    />
  ),
});
