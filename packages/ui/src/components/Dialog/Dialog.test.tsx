import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/axe.ts';
import { Button } from '../Button/Button.tsx';
import { Dialog } from './Dialog.tsx';

function ConfirmHarness({
  dismissible = true,
  onOpenChange,
}: {
  dismissible?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        onClick={() => {
          setOpen(true);
        }}
      >
        Submit request
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange?.(next);
          setOpen(next);
        }}
        title="Submit REQ-0142?"
        description="The approver will be notified. You cannot edit the request afterwards."
        dismissible={dismissible}
        actions={
          <>
            <Button
              onClick={() => {
                setOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button variant="primary">Submit</Button>
          </>
        }
      />
    </>
  );
}

describe('Dialog', () => {
  it('opens as a labelled, described modal and moves focus inside', async () => {
    render(<ConfirmHarness />);
    await userEvent.click(screen.getByRole('button', { name: 'Submit request' }));

    const dialog = screen.getByRole('dialog', { name: 'Submit REQ-0142?' });
    expect(dialog).toHaveAccessibleDescription(
      'The approver will be notified. You cannot edit the request afterwards.',
    );
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });

  it('closes with Escape and returns focus to the trigger', async () => {
    render(<ConfirmHarness />);
    const trigger = screen.getByRole('button', { name: 'Submit request' });
    await userEvent.click(trigger);

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // Radix restores focus on the next tick after unmount.
    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
  });

  it('cannot be dismissed while not dismissible', async () => {
    const onOpenChange = vi.fn();
    render(<ConfirmHarness dismissible={false} onOpenChange={onOpenChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Submit request' }));

    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Close dialog' })).not.toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('has no axe violations when open', async () => {
    render(<ConfirmHarness />);
    await userEvent.click(screen.getByRole('button', { name: 'Submit request' }));
    await expectNoA11yViolations(document.body);
  });

  it('can open as an alertdialog with focus on a chosen action', () => {
    render(
      <Dialog
        open
        onOpenChange={() => undefined}
        role="alertdialog"
        dismissible={false}
        title="Your session is about to end"
        actions={
          <>
            <Button>Sign out</Button>
            <Button variant="primary" data-autofocus>
              Stay signed in
            </Button>
          </>
        }
      />,
    );
    expect(screen.getByRole('alertdialog', { name: 'Your session is about to end' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Stay signed in' })).toHaveFocus();
  });
});
