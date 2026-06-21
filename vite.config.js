import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Backend API URL — set VITE_API_URL in .env (defaults to local backend)
export default defineConfig({
    plugins: [react()],
    server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
                
            },
        },
 
      }
    })