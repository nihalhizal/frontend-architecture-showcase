import { defineProject, mergeConfig } from 'vitest/config';
import shared from '../../vitest.shared.ts';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  // Tests use the default (bundled modules) build configuration.
  mergeConfig(viteConfig({ command: 'serve', mode: 'test' }), shared),
  defineProject({
    test: {
      name: 'shell',
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
    },
  }),
);
