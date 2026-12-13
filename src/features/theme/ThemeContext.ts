import { createContext } from 'react'
import type { ThemeChoice } from '../../data/theme/ThemeStore'

export interface ThemeContextValue {
  theme: ThemeChoice
  toggleTheme(): void
}

// Without a provider (for example in tests that render one screen alone) the theme
// reads as light and toggling does nothing, instead of throwing.
export const ThemeContext = createContext<ThemeContextValue>({
  theme: 'light',
  toggleTheme: () => {},
})
