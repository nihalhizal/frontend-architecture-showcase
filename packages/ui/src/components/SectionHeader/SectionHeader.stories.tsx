import preview from '../../../.storybook/preview.tsx';
import { Badge } from '../Badge/Badge.tsx';
import { SectionHeader } from './SectionHeader.tsx';

const meta = preview.meta({
  title: 'Layout/SectionHeader',
  component: SectionHeader,
  args: {
    tone: 'catalog',
    title: 'Product catalog',
    description: 'Synthetic items from Kestrel Supply Co. suppliers.',
  },
  argTypes: { tone: { control: 'inline-radio', options: ['catalog', 'requests', 'admin'] } },
});

export const Catalog = meta.story({ args: { aside: '1,240 items' } });
export const Requests = meta.story({
  args: { tone: 'requests', title: 'Approvals', aside: <Badge tone="warning">9 waiting</Badge> },
});
export const Admin = meta.story({ args: { tone: 'admin', title: 'Feature flags' } });
export const WithCode = meta.story({
  args: { tone: 'requests', title: 'Office chairs', code: 'PR-1029', level: 2 },
});
