import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Google only allows origins you added in Cloud Console, e.g. http://localhost:5173
export default defineConfig({ plugins: [react()], server: { port: 5173 } });
