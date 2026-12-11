import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/axe.ts';
import { Checkbox } from './Checkbox.tsx';
import { SelectField } from './SelectField.tsx';
import { Switch } from './Switch.tsx';
import { TextField } from './TextField.tsx';

describe('TextField', () => {
  it('associates label, hint and error with the input', () => {
    render(
      <TextField
        label="Quantity"
        hint="Whole units only"
        error="Enter a number between 1 and 999"
        required
      />,
    );
    const input = screen.getByRole('textbox', { name: /Quantity/ });

    expect(input).toBeRequired();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Whole units only Enter a number between 1 and 999');
  });

  it('omits invalid state and description when there is nothing to describe', () => {
    render(<TextField label="Search catalog" />);
    const input = screen.getByRole('textbox', { name: 'Search catalog' });
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('keeps a visually hidden label accessible', async () => {
    const onChange = vi.fn();
    render(
      <TextField label="Search" hideLabel leadingIcon="search" type="search" onChange={onChange} />,
    );
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search' }), 'gloves');
    expect(onChange).toHaveBeenCalledTimes(6);
  });
});

describe('SelectField', () => {
  it('renders options and reports changes', async () => {
    const onChange = vi.fn();
    render(
      <SelectField
        label="Category"
        options={[
          { value: 'all', label: 'All categories' },
          { value: 'FAC', label: 'Facilities' },
        ]}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />,
    );
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Category' }), 'FAC');
    expect(onChange).toHaveBeenCalledWith('FAC');
  });
});

describe('Checkbox', () => {
  it('toggles via its label and exposes its description', async () => {
    render(<Checkbox label="In stock only" description="Hide items with zero stock" />);
    const checkbox = screen.getByRole('checkbox', { name: 'In stock only' });

    await userEvent.click(screen.getByText('In stock only'));
    expect(checkbox).toBeChecked();
    expect(checkbox).toHaveAccessibleDescription('Hide items with zero stock');
  });
});

describe('Switch', () => {
  function ControlledSwitch() {
    const [on, setOn] = useState(false);
    return <Switch label="Admin module" checked={on} onCheckedChange={setOn} />;
  }

  it('toggles aria-checked with mouse and keyboard', async () => {
    render(<ControlledSwitch />);
    const toggle = screen.getByRole('switch', { name: 'Admin module' });
    expect(toggle).toHaveAttribute('aria-checked', 'false');

    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');

    toggle.focus();
    await userEvent.keyboard(' ');
    expect(toggle).toHaveAttribute('aria-checked', 'false');
  });
});

describe('form controls accessibility', () => {
  it('has no axe violations', async () => {
    const { container } = render(
      <form>
        <TextField label="Requester" hint="As shown on the request" defaultValue="Robin Hale" />
        <TextField label="Cost centre" error="Cost centre is required" required />
        <SelectField label="Ship to" options={[{ value: 'B', label: 'Dock B' }]} />
        <Checkbox label="Urgent" />
        <Switch label="Notify approver" checked onCheckedChange={() => undefined} />
      </form>,
    );
    await expectNoA11yViolations(container);
  });
});
