import { createContext } from 'react';
import type { Platform } from '../platform.ts';

export const PlatformContext = createContext<Platform | null>(null);
PlatformContext.displayName = 'PlatformContext';
