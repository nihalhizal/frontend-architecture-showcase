import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/axe.ts';
import { Button } from './Button.tsx';
import { IconButton } from './IconButton.tsx';

describe('Button', () => {
  it('is a non-submitting button by default and handles clicks', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Add to request</Button>);
    const button = screen.getByRole('button', { name: 'Add to request' });

    expect(button).toHaveAttribute('type', 'button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('blocks interaction and reports busy state while loading', async () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Submit
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Submit' });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('respects an explicit disabled prop', () => {
    render(<Button disabled>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});

describe('IconButton', () => {
  it('exposes its label as the accessible name and tooltip', () => {
    render(<IconButton icon="trash" label="Remove line" />);
    const button = screen.getByRole('button', { name: 'Remove line' });
    expect(button).toHaveAttribute('title', 'Remove line');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('has no axe violations alongside a text button', async () => {
    const { container } = render(
      <div>
        <Button variant="primary" leadingIcon="plus">
          New request
        </Button>
        <IconButton icon="menu" label="Open navigation" />
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});
