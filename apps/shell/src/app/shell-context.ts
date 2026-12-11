import type { ModuleRegistry } from '@procura/platform';
import { createContext, use } from 'react';
import type { ModuleLoader } from '../modules/module-loader.ts';

export interface ShellServices {
  readonly registry: ModuleRegistry;
  readonly loader: ModuleLoader;
}

export const ShellContext = createContext<ShellServices | null>(null);

export function useShell(): ShellServices {
  const shell = use(ShellContext);
  if (!shell) throw new Error('useShell must be used inside <ShellContext>.');
  return shell;
}
