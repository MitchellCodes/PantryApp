import { afterEach, describe, expect, it } from 'vitest'
import { LocalStorageThemeStore } from './LocalStorageThemeStore'

describe('LocalStorageThemeStore', () => {
  afterEach(() => {
    window.localStorage.clear()
  })

  // Nothing saved yet (a first visit) means "no choice"; the provider then falls back to the system theme.
  it('returns null when nothing has been saved', () => {
    expect(new LocalStorageThemeStore().load()).toBeNull()
  })

  // A saved choice is read back, even by a new store object (as after a page reload).
  it('returns a saved choice, including from a new store instance', () => {
    new LocalStorageThemeStore().save('dark')
    expect(new LocalStorageThemeStore().load()).toBe('dark')
    new LocalStorageThemeStore().save('light')
    expect(new LocalStorageThemeStore().load()).toBe('light')
  })

  // Anything other than "light" or "dark" in storage (corrupted or hand-edited) is ignored.
  it('ignores an unrecognised stored value', () => {
    window.localStorage.setItem('pantry.theme', 'purple')
    expect(new LocalStorageThemeStore().load()).toBeNull()
  })

  // Storage can be unavailable or throw (private mode, blocked cookies): the store must not crash the app.
  it('does not throw when storage fails', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    } as unknown as Storage
    const store = new LocalStorageThemeStore(() => broken)
    expect(store.load()).toBeNull()
    expect(() => store.save('dark')).not.toThrow()
  })
})
