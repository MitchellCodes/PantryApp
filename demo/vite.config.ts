import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Serves the demo build of the app (demo/main.tsx) for the video script. It is a
// separate config so the real app's vite.config.ts and entry point stay untouched.
export default defineConfig({
  root: 'demo',
  plugins: [react()],
  server: {
    port: 5199,
    strictPort: true,
    // The demo entry imports the real app code from ../src.
    fs: { allow: ['..'] },
  },
})
