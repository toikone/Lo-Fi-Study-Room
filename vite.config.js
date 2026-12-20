import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' keeps asset paths relative, so the build works on GitHub Pages or any subfolder.
export default defineConfig({
  plugins: [react()],
  base: './',
})
