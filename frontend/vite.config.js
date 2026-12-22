import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En développement, les appels à l'API passent par Vite : pas de souci de CORS.
// L'API FastAPI (backend.api.main) doit tourner sur le port 8000.
const API = 'http://localhost:8000'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': API,
      '/health': API,
    },
  },
})
