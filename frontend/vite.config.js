import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Ensure a single React instance even in workspaces
  resolve: {
    dedupe: ['react', 'react-dom']
  }
})
