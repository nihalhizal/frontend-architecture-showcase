import type { ReactNode } from 'react';
import type { Platform } from '../platform.ts';
import { PlatformContext } from './context.ts';

export interface PlatformProviderProps {
  platform: Platform;
  children: ReactNode;
}

export function PlatformProvider({ platform, children }: PlatformProviderProps) {
  return <PlatformContext value={platform}>{children}</PlatformContext>;
}
