import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

// Nama sekolah diambil daripada VITE_SCHOOL_NAME (Netlify > Environment variables).
// Kunci rahsia (DATABASE_URL, ACCESS_CODE, ADMIN_CODE, TELEGRAM_*) hanya digunakan
// oleh Netlify Function dan tidak dimasukkan ke dalam kod browser.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
