import preview from '../../../.storybook/preview.tsx';
import { Icon } from './Icon.tsx';
import { ICON_NAMES } from './icon-paths.tsx';

const meta = preview.meta({
  title: 'Display/Icon',
  component: Icon,
  args: { name: 'catalog', size: 24 },
  argTypes: { name: { control: 'select', options: ICON_NAMES } },
});

/** Decorative by default (aria-hidden); pass a label when the icon carries meaning alone. */
export const Single = meta.story({});
export const Labelled = meta.story({ args: { name: 'alert', label: 'Warning' } });

export const AllIcons = meta.story({
  render: () => (
    <ul
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(8rem, 1fr))',
        gap: 'var(--space-3)',
        margin: 0,
        padding: 0,
        listStyle: 'none',
      }}
    >
      {ICON_NAMES.map((name) => (
        <li key={name} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <Icon name={name} size={20} />
          <code>{name}</code>
        </li>
      ))}
    </ul>
  ),
});
