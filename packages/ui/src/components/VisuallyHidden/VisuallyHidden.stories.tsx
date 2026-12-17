import preview from '../../../.storybook/preview.tsx';
import { VisuallyHidden } from './VisuallyHidden.tsx';

const meta = preview.meta({ title: 'Utilities/VisuallyHidden', component: VisuallyHidden });

/** The text below is hidden on screen but read by screen readers. Inspect the DOM to see it. */
export const Default = meta.story({
  render: () => (
    <p>
      Total <strong aria-hidden="true">$36.87</strong>
      <VisuallyHidden>36 dollars 87 cents</VisuallyHidden>
    </p>
  ),
});
