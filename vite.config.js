import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const apiProxy = {
  '/api': {
    target: 'http://localhost:3000',
    changeOrigin: true,
  },
  '/health': {
    target: 'http://localhost:3000',
    changeOrigin: true,
  },
};

export const PREVIEW_SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
};

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    apply: 'serve',
  },
  server: {
    proxy: apiProxy,
  },
  preview: {
    proxy: apiProxy,
    headers: PREVIEW_SECURITY_HEADERS,
  },
  plugins: [react()],
});
