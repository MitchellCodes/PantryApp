import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/ and https://vitest.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // jsdom is a fake browser inside Node, so component tests can render React.
    environment: 'jsdom',
    // Runs before every test file (loads the jest-dom matchers, cleans up).
    setupFiles: ['./src/setupTests.ts'],
  },
})
