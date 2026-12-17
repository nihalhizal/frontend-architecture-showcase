import preview from '../../../.storybook/preview.tsx';
import { Spinner } from './Spinner.tsx';

const meta = preview.meta({ title: 'Feedback/Spinner', component: Spinner });

export const Default = meta.story({});
export const Small = meta.story({ args: { size: 'sm', label: 'Saving' } });
