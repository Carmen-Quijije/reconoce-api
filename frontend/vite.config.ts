import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    plugins: [react()],
    root: fileURLToPath(new URL('.', import.meta.url)),
    publicDir: 'public',
    build: {
        outDir: '../dist',
        emptyOutDir: true
    },
    server: {
        proxy: {
            '/api': 'http://127.0.0.1:4000'
        }
    }
});
