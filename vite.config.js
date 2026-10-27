import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Siempre en 5173: si está ocupado, Vite se detiene con error en vez de
    // saltar a otro puerto sin avisar.
    port: 5173,
    strictPort: true,
    // Las llamadas a /api se reenvían al backend de Spring. Para el navegador
    // todo es el mismo origen, así que en desarrollo no hay CORS ni preflight.
    proxy: {
      '/api': 'https://spring-app-production-baa8.up.railway.app',
    },
  },
})
