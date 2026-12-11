import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    sourcemap: true,
    // Read by scripts/bundle/budget.ts to attribute chunks to the shell and to each module.
    manifest: true,
  },
});
