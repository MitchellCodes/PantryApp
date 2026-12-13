import { useContext } from 'react'
import { ThemeContext, type ThemeContextValue } from './ThemeContext'

// Components call useTheme() to read the current theme and toggle it.
export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext)
}
