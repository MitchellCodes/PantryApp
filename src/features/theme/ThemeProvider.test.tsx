import { act, render, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ThemeChoice, ThemeStore } from '../../data/theme/ThemeStore'
import { ThemeProvider } from './ThemeProvider'
import { useTheme } from './useTheme'

// In-memory stand-in for the real store, so tests never touch localStorage.
class FakeThemeStore implements ThemeStore {
  saved: ThemeChoice | null
  constructor(initial: ThemeChoice | null = null) {
    this.saved = initial
  }
  load() {
    return this.saved
  }
  save(choice: ThemeChoice) {
    this.saved = choice
  }
}

function wrapperFor(store: ThemeStore) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <ThemeProvider store={store}>{children}</ThemeProvider>
  }
}

// jsdom has no matchMedia, so tests pretend the system prefers dark or light.
function mockSystemPrefersDark(prefersDark: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: prefersDark && query.includes('dark'),
  }))
}

describe('ThemeProvider and useTheme', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme')
    vi.unstubAllGlobals()
  })

  // First visit with a dark system: nothing saved, so the theme starts as dark and is not saved yet.
  it('starts from a dark system theme when nothing is saved', () => {
    mockSystemPrefersDark(true)
    const store = new FakeThemeStore()
    const { result } = renderHook(() => useTheme(), {
      wrapper: wrapperFor(store),
    })
    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(store.saved).toBeNull()
  })

  // First visit with a light system (or no matchMedia at all): starts as light.
  it('starts from a light system theme when nothing is saved', () => {
    mockSystemPrefersDark(false)
    const { result } = renderHook(() => useTheme(), {
      wrapper: wrapperFor(new FakeThemeStore()),
    })
    expect(result.current.theme).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })

  // A saved choice beats the system setting.
  it('uses the saved choice over the system theme', () => {
    mockSystemPrefersDark(true)
    const { result } = renderHook(() => useTheme(), {
      wrapper: wrapperFor(new FakeThemeStore('light')),
    })
    expect(result.current.theme).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })

  // Toggling flips light <-> dark, updates the document attribute and saves each result.
  it('toggles the theme, applies it and saves it', () => {
    mockSystemPrefersDark(false)
    const store = new FakeThemeStore()
    const { result } = renderHook(() => useTheme(), {
      wrapper: wrapperFor(store),
    })
    act(() => {
      result.current.toggleTheme()
    })
    expect(result.current.theme).toBe('dark')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(store.saved).toBe('dark')

    act(() => {
      result.current.toggleTheme()
    })
    expect(result.current.theme).toBe('light')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(store.saved).toBe('light')
  })

  // The attribute is a side effect of mounting, not of importing: removing the provider cleans it up.
  it('removes the attribute when the provider unmounts', () => {
    const { unmount } = render(
      <ThemeProvider store={new FakeThemeStore('dark')}>
        <p>child</p>
      </ThemeProvider>,
    )
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    unmount()
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
  })
})
