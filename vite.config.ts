import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  base: './', // relative asset paths, so the build works in any folder (the site serves it at /insights/cargo-load-optimizer/)
  plugins: [react()],
  server: {
    port: 3000,
    open: false,
  },
});
