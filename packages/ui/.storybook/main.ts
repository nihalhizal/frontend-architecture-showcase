import { defineMain } from '@storybook/react-vite/node';

/**
 * Storybook for @procura/ui. The static build goes to the shell's dist so it
 * is published with the demo at /storybook (see vercel.json). It contains
 * only design-system components and synthetic sample data.
 */
export default defineMain({
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
  core: { disableTelemetry: true },
});
