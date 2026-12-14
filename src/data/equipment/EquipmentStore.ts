import type { Equipment } from '../../domain/Recipe'

// Remembers which kitchen equipment the user has ticked on the Meals screen. Kept
// behind an interface (like ThemeStore) so the storage can change later, for example
// to a Firestore user document so the choice follows the user across devices.
// It is synchronous on purpose: the Meals screen needs it on first render.
export interface EquipmentStore {
  // The saved list, or null if the user has never saved a choice. An empty list is a
  // real choice ("I have nothing"), which is different from null.
  load(): Equipment[] | null
  save(equipment: readonly Equipment[]): void
}
