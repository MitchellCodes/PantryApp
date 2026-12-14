import { EQUIPMENT, type Equipment } from '../../domain/Recipe'
import type { EquipmentStore } from './EquipmentStore'

const STORAGE_KEY = 'pantry.equipment'

// Keeps the ticked equipment in the browser's localStorage, so it is per device.
// localStorage is only touched inside the methods (never when this file is imported),
// and every access is guarded because storage can be blocked, for example in private mode.
export class LocalStorageEquipmentStore implements EquipmentStore {
  private readonly getStorage: () => Storage

  constructor(getStorage: () => Storage = () => window.localStorage) {
    this.getStorage = getStorage
  }

  load(): Equipment[] | null {
    try {
      const text = this.getStorage().getItem(STORAGE_KEY)
      if (text === null) return null
      const value: unknown = JSON.parse(text)
      if (!Array.isArray(value)) return null
      // Keep only values this version knows (an old or hand-edited list may hold
      // others), in the fixed order, without repeats.
      return EQUIPMENT.filter((known) => value.includes(known))
    } catch {
      return null
    }
  }

  save(equipment: readonly Equipment[]): void {
    try {
      const ordered = EQUIPMENT.filter((known) => equipment.includes(known))
      this.getStorage().setItem(STORAGE_KEY, JSON.stringify(ordered))
    } catch {
      // The choice still applies for this visit; it just will not be remembered.
    }
  }
}
