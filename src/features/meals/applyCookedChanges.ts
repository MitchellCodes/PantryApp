import type { PantryItem } from '../../domain/PantryItem'
import type { PantryChange } from '../../domain/planCookedMeal'

// The two pantry calls this needs (usePantry() provides both).
export interface PantryWriter {
  update(item: PantryItem): Promise<void>
  remove(id: string): Promise<void>
}

export interface ApplyResult {
  saved: PantryChange[]
  failed: PantryChange[]
}

// Carries out planned changes one after another: an item with something left gets its
// new quantity, a used-up item is removed. A failure does not stop the rest; the result
// says which changes saved and which did not. It never throws.
export async function applyCookedChanges(
  pantry: PantryWriter,
  changes: readonly PantryChange[],
): Promise<ApplyResult> {
  const saved: PantryChange[] = []
  const failed: PantryChange[] = []
  for (const change of changes) {
    try {
      if (change.remaining > 0) {
        await pantry.update({ ...change.item, quantity: change.remaining })
      } else {
        await pantry.remove(change.item.id)
      }
      saved.push(change)
    } catch {
      failed.push(change)
    }
  }
  return { saved, failed }
}
