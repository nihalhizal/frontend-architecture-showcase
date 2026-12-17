import { fn } from 'storybook/test';
import preview from '../../../.storybook/preview.tsx';
import { Button } from '../Button/Button.tsx';
import { EmptyState, ErrorState, Skeleton } from './Feedback.tsx';

const meta = preview.meta({
  title: 'Feedback/States',
  component: EmptyState,
  args: {
    icon: 'search',
    title: 'No items match these filters',
    description: 'Try another search term or clear the filters.',
  },
});

export const Empty = meta.story({});
export const EmptyWithAction = meta.story({
  args: { action: <Button size="sm">Clear filters</Button> },
});

export const LoadFailed = meta.story({
  render: () => (
    <ErrorState
      title="The catalog could not be loaded"
      description="The catalog service could not be reached."
      onRetry={fn()}
    />
  ),
});

export const Retrying = meta.story({
  render: () => <ErrorState title="The catalog could not be loaded" onRetry={fn()} retrying />,
});

export const Loading = meta.story({
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-2)', maxWidth: '24rem' }}>
      <Skeleton width="60%" height="1.5rem" />
      <Skeleton />
      <Skeleton />
      <Skeleton width="80%" />
    </div>
  ),
});
