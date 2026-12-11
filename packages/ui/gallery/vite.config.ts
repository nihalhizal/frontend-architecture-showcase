import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Development-only component gallery for @procura/ui (not part of the shipped app).
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
});
