import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Keep browser API calls simple while forwarding them to the Express server.
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
