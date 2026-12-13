import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { ThemeChoice, ThemeStore } from '../../data/theme/ThemeStore'
import { ThemeContext, type ThemeContextValue } from './ThemeContext'

interface ThemeProviderProps {
  store: ThemeStore
  children: ReactNode
}

// What the system asks for. Only called while the provider is rendering, never at import.
function systemTheme(): ThemeChoice {
  if (typeof window.matchMedia !== 'function') {
    return 'light'
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

// Holds the current theme and writes it to <html data-theme="...">, which the CSS reads.
// A saved choice wins; on a first visit the system theme is used (and not saved).
export function ThemeProvider({ store, children }: ThemeProviderProps) {
  const [theme, setTheme] = useState<ThemeChoice>(
    () => store.load() ?? systemTheme(),
  )

  // Apply the theme to the document; the cleanup removes it if the provider goes away.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    return () => {
      document.documentElement.removeAttribute('data-theme')
    }
  }, [theme])

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      toggleTheme: () => {
        const next: ThemeChoice = theme === 'dark' ? 'light' : 'dark'
        setTheme(next)
        store.save(next)
      },
    }),
    [theme, store],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
