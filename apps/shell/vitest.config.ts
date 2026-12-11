import { defineProject, mergeConfig } from 'vitest/config';
import shared from '../../vitest.shared.ts';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  mergeConfig(viteConfig, shared),
  defineProject({
    test: {
      name: 'shell',
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
    },
  }),
);
