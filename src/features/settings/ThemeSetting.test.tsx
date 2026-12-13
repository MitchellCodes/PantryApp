import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LocalStorageThemeStore } from '../../data/theme/LocalStorageThemeStore'
import type { ThemeChoice, ThemeStore } from '../../data/theme/ThemeStore'
import { ThemeProvider } from '../theme/ThemeProvider'
import { ThemeSetting } from './ThemeSetting'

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

function renderSetting(store: ThemeStore) {
  return render(
    <ThemeProvider store={store}>
      <ThemeSetting />
    </ThemeProvider>,
  )
}

describe('ThemeSetting', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme')
    window.localStorage.clear()
    vi.unstubAllGlobals()
  })

  // In light mode the button offers to switch to dark.
  it('offers dark mode while the theme is light', () => {
    renderSetting(new FakeThemeStore('light'))
    expect(
      screen.getByRole('button', { name: 'Switch to dark mode' }),
    ).toBeInTheDocument()
  })

  // In dark mode the button offers to switch back to light.
  it('offers light mode while the theme is dark', () => {
    renderSetting(new FakeThemeStore('dark'))
    expect(
      screen.getByRole('button', { name: 'Switch to light mode' }),
    ).toBeInTheDocument()
  })

  // Clicking flips the document theme, saves it, and the label flips too.
  it('toggles the theme and saves it when clicked', async () => {
    const user = userEvent.setup()
    const store = new FakeThemeStore('light')
    renderSetting(store)

    await user.click(
      screen.getByRole('button', { name: 'Switch to dark mode' }),
    )
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(store.saved).toBe('dark')

    await user.click(
      screen.getByRole('button', { name: 'Switch to light mode' }),
    )
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(store.saved).toBe('light')
  })

  // End to end with the real browser storage: click the button, "reload" (unmount and mount a
  // fresh provider with a new store), and the chosen theme is still applied.
  it('keeps the chosen theme after a reload using real localStorage', async () => {
    const user = userEvent.setup()
    const first = renderSetting(new LocalStorageThemeStore())
    await user.click(
      screen.getByRole('button', { name: 'Switch to dark mode' }),
    )
    expect(window.localStorage.getItem('pantry.theme')).toBe('dark')
    first.unmount()
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)

    renderSetting(new LocalStorageThemeStore())
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
    expect(
      screen.getByRole('button', { name: 'Switch to light mode' }),
    ).toBeInTheDocument()
  })
})
