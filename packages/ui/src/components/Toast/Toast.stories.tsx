import preview from '../../../.storybook/preview.tsx';
import { Button } from '../Button/Button.tsx';
import { type ToastTone, useToast } from './toast-context.ts';
import { ToastProvider } from './ToastProvider.tsx';

const MESSAGES: Record<ToastTone, { title: string; description?: string }> = {
  info: { title: 'Now viewing as Sam Ortiz', description: 'Approver permissions apply.' },
  success: { title: 'Added 3 × Nitrile gloves, size S to your draft request' },
  warning: { title: 'Requests module off' },
  danger: { title: 'Could not add Missing item to your draft request.' },
};

function ToastButtons() {
  const toast = useToast();
  return (
    <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
      {(Object.keys(MESSAGES) as ToastTone[]).map((tone) => (
        <Button
          key={tone}
          size="sm"
          onClick={() => {
            toast.show({ tone, ...MESSAGES[tone] });
          }}
        >
          Show {tone}
        </Button>
      ))}
    </div>
  );
}

const meta = preview.meta({
  title: 'Feedback/Toast',
  component: ToastProvider,
  decorators: [
    (Story) => (
      <ToastProvider>
        <Story />
      </ToastProvider>
    ),
  ],
});

/** Danger toasts are announced assertively, the others politely. */
export const Tones = meta.story({ render: () => <ToastButtons /> });
