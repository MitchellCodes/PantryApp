import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import eslintConfigPrettier from 'eslint-config-prettier'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

// ESLint "flat config": each entry applies a set of rules to the files it matches.
export default defineConfig([
  // Build output and installed packages are never linted.
  globalIgnores(['dist', 'node_modules']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended, // core JavaScript mistakes
      tseslint.configs.recommended, // TypeScript-aware rules
      reactHooks.configs.flat.recommended, // rules of hooks, exhaustive deps
      reactRefresh.configs.vite, // keep Vite hot reload working
    ],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser,
    },
  },
  // Must stay last: turns off style rules that would clash with Prettier.
  eslintConfigPrettier,
])
