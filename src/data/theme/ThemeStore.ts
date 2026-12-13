// The two themes the user can pick between.
export type ThemeChoice = 'light' | 'dark'

// Remembers the user's theme choice. Kept behind an interface (like the pantry
// repository) so the storage can change later, for example to a Firestore user document.
// It is synchronous on purpose: the theme must be known on first render to avoid a flash.
export interface ThemeStore {
  // The saved choice, or null if the user has never picked one.
  load(): ThemeChoice | null
  save(choice: ThemeChoice): void
}
