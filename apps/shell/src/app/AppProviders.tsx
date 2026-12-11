import { type Platform, PlatformProvider } from '@procura/platform';
import { ToastProvider } from '@procura/ui';
import type { ReactNode } from 'react';
import { ShellContext, type ShellServices } from './shell-context.ts';

export interface AppProvidersProps {
  platform: Platform;
  shell: ShellServices;
  children: ReactNode;
}

/** Everything the shell and modules read from context, in one place for app and tests. */
export function AppProviders({ platform, shell, children }: AppProvidersProps) {
  return (
    <PlatformProvider platform={platform}>
      <ShellContext value={shell}>
        <ToastProvider>{children}</ToastProvider>
      </ShellContext>
    </PlatformProvider>
  );
}
