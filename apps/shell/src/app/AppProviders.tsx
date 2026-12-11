import { type Platform, PlatformProvider } from '@procura/platform';
import { ToastProvider } from '@procura/ui';
import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ModuleBackgrounds } from '../modules/ModuleBackgrounds.tsx';
import { ShellContext, type ShellServices } from './shell-context.ts';

export interface AppProvidersProps {
  platform: Platform;
  shell: ShellServices;
  queryClient: QueryClient;
  children: ReactNode;
}

/** Everything the shell and modules read from context, in one place for app and tests. */
export function AppProviders({ platform, shell, queryClient, children }: AppProvidersProps) {
  return (
    <PlatformProvider platform={platform}>
      <QueryClientProvider client={queryClient}>
        <ShellContext value={shell}>
          <ModuleBackgrounds />
          <ToastProvider>{children}</ToastProvider>
        </ShellContext>
      </QueryClientProvider>
    </PlatformProvider>
  );
}
