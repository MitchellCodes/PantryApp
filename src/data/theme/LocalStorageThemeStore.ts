import type { ThemeChoice, ThemeStore } from './ThemeStore'

const STORAGE_KEY = 'pantry.theme'

// Keeps the theme choice in the browser's localStorage, so it is per device.
// localStorage is only touched inside the methods (never when this file is imported),
// and every access is guarded because storage can be blocked, for example in private mode.
export class LocalStorageThemeStore implements ThemeStore {
  private readonly getStorage: () => Storage

  constructor(getStorage: () => Storage = () => window.localStorage) {
    this.getStorage = getStorage
  }

  load(): ThemeChoice | null {
    try {
      const value = this.getStorage().getItem(STORAGE_KEY)
      return value === 'light' || value === 'dark' ? value : null
    } catch {
      return null
    }
  }

  save(choice: ThemeChoice): void {
    try {
      this.getStorage().setItem(STORAGE_KEY, choice)
    } catch {
      // The choice still applies for this visit; it just will not be remembered.
    }
  }
}
