import preview from '../../../.storybook/preview.tsx';
import { Badge } from './Badge.tsx';

const meta = preview.meta({
  title: 'Display/Badge',
  component: Badge,
  args: { children: 'Pending approval' },
  argTypes: {
    tone: { control: 'select', options: ['neutral', 'success', 'warning', 'danger', 'info'] },
  },
});

export const Neutral = meta.story({ args: { tone: 'neutral', children: 'Draft' } });
export const Success = meta.story({
  args: { tone: 'success', icon: 'check', children: 'Approved' },
});
export const Warning = meta.story({ args: { tone: 'warning' } });
export const Danger = meta.story({ args: { tone: 'danger', children: 'Rejected' } });
export const Info = meta.story({ args: { tone: 'info', children: 'Needs administrator' } });
