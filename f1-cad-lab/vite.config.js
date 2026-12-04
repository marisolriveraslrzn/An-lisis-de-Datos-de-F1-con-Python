import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
     plugins: [react()],
     base: 'An-lisis-de-Datos-de-F1-con-Python', // <-- Nombre exacto de tu repo en GitHub
   })