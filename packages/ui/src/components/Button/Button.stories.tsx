import { fn } from 'storybook/test';
import preview from '../../../.storybook/preview.tsx';
import { Button } from './Button.tsx';
import { IconButton } from './IconButton.tsx';

const meta = preview.meta({
  title: 'Actions/Button',
  component: Button,
  args: { children: 'Submit for approval', onClick: fn() },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'ghost', 'danger'] },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
  },
});

export const Primary = meta.story({ args: { variant: 'primary' } });
export const Secondary = meta.story({ args: { variant: 'secondary', children: 'Cancel' } });
export const Ghost = meta.story({ args: { variant: 'ghost', children: 'Restore defaults' } });
export const Danger = meta.story({ args: { variant: 'danger', children: 'Reset demo data' } });
export const Small = meta.story({ args: { size: 'sm', children: 'Clear filters' } });
export const WithIcons = meta.story({
  args: { leadingIcon: 'plus', trailingIcon: 'chevron-right', children: 'Add to draft request' },
});
export const Loading = meta.story({ args: { variant: 'primary', loading: true } });
export const Disabled = meta.story({ args: { variant: 'primary', disabled: true } });
export const FullWidth = meta.story({ args: { variant: 'primary', fullWidth: true } });

export const IconOnly = meta.story({
  render: () => (
    <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
      <IconButton icon="x" label="Close dialog" />
      <IconButton icon="refresh" label="Refresh" variant="secondary" />
      <IconButton icon="trash" label="Remove line" variant="danger" size="sm" />
    </div>
  ),
});
