import { useState } from 'react';
import { fn } from 'storybook/test';
import preview from '../../../.storybook/preview.tsx';
import { Checkbox } from './Checkbox.tsx';
import { SelectField } from './SelectField.tsx';
import { Switch } from './Switch.tsx';
import { TextAreaField } from './TextAreaField.tsx';
import { TextField } from './TextField.tsx';

const meta = preview.meta({
  title: 'Forms/Fields',
  component: TextField,
  args: { label: 'Supplier', placeholder: 'e.g. Harrow Electric' },
});

export const Default = meta.story({});
export const WithHint = meta.story({ args: { hint: 'As written on the quote.' } });
export const WithError = meta.story({
  args: { label: 'Quantity', defaultValue: '0', error: 'Enter at least 1.' },
});
export const Search = meta.story({
  args: { label: 'Search catalog', hideLabel: true, type: 'search', leadingIcon: 'search' },
});
export const Small = meta.story({ args: { size: 'sm' } });
export const Disabled = meta.story({ args: { disabled: true, defaultValue: 'Harrow Electric' } });

export const TextArea = meta.story({
  render: () => (
    <TextAreaField
      label="Why is this needed?"
      hint="At least 10 characters."
      defaultValue="Gloves for the spring deep clean."
    />
  ),
});

export const TextAreaWithError = meta.story({
  render: () => (
    <TextAreaField
      label="Why is this needed?"
      error="Explain the need in at least 10 characters."
    />
  ),
});

const CATEGORIES = [
  { value: '', label: 'All categories' },
  { value: 'FAC', label: 'Facilities' },
  { value: 'SAF', label: 'Safety' },
  { value: 'OFF', label: 'Office' },
];

export const Select = meta.story({
  render: () => <SelectField label="Category" options={CATEGORIES} defaultValue="SAF" />,
});

export const SelectWithError = meta.story({
  render: () => (
    <SelectField label="Cost centre" options={CATEGORIES} error="Choose a cost centre." />
  ),
});

export const Checkboxes = meta.story({
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
      <Checkbox label="In stock only" defaultChecked />
      <Checkbox label="Preferred suppliers" description="Suppliers with a framework agreement." />
      <Checkbox label="Archived items" disabled />
    </div>
  ),
});

function SwitchDemo({ disabled = false }: { disabled?: boolean }) {
  const [checked, setChecked] = useState(true);
  const onChange = fn();
  return (
    <Switch
      label="Requests module"
      description="Switch the module off for this browser."
      checked={checked}
      disabled={disabled}
      onCheckedChange={(next) => {
        onChange(next);
        setChecked(next);
      }}
    />
  );
}

export const SwitchOnOff = meta.story({ render: () => <SwitchDemo /> });
export const SwitchDisabled = meta.story({ render: () => <SwitchDemo disabled /> });
