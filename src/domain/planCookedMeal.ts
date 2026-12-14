// Works out which pantry items a cooked recipe uses up, and by how much. It only
// plans: nothing is changed here, so the screen can preview the changes and let the
// user untick some. Pure TypeScript: no React, no browser, no clock ("today" is
// passed in). See planCookedMeal.test.ts for the rules.

import { daysUntilExpiry } from './expiry'
import { matchPantryItems } from './matchIngredients'
import type { PantryItem } from './PantryItem'
import type { Recipe, RecipeBook } from './Recipe'

// One pantry item that gets used.
export interface PantryChange {
  ingredientId: string
  item: PantryItem
  // How much of the item is used, in the item's unit.
  used: number
  // What is left afterwards. 0 means the item is used up and should be removed.
  remaining: number
}

// An ingredient that could not be handled fully.
export type SkippedIngredient =
  // No usable item for it at all.
  | { ingredientId: string; reason: 'notInPantry' }
  // Items exist, but none is measured in the recipe's unit, so amounts cannot be
  // compared. Nothing was changed.
  | { ingredientId: string; reason: 'unitMismatch' }
  // The user has some, but less than needed. Everything there was is used up.
  | { ingredientId: string; reason: 'notEnough'; shortBy: number }

export interface CookedMealPlan {
  changes: PantryChange[]
  skipped: SkippedIngredient[]
}

// Rounds to 3 decimal places so sums such as 0.3 - 0.1 stay tidy.
function round(value: number): number {
  return Math.round(value * 1000) / 1000
}

// Soonest expiry first, undated last; then older added date; then id.
function compareForUse(a: PantryItem, b: PantryItem): number {
  if (a.expiryDate !== b.expiryDate) {
    if (a.expiryDate === null) return 1
    if (b.expiryDate === null) return -1
    return a.expiryDate < b.expiryDate ? -1 : 1
  }
  if (a.addedDate !== b.addedDate) return a.addedDate < b.addedDate ? -1 : 1
  if (a.id !== b.id) return a.id < b.id ? -1 : 1
  return 0
}

export function planCookedMeal(
  book: RecipeBook,
  recipe: Recipe,
  items: readonly PantryItem[],
  today: string,
): CookedMealPlan {
  const { byIngredient } = matchPantryItems(items, book.ingredients)
  const staples = new Set(
    book.ingredients.filter((i) => i.staple).map((i) => i.id),
  )

  const changes: PantryChange[] = []
  const skipped: SkippedIngredient[] = []

  for (const line of recipe.ingredients) {
    if (staples.has(line.ingredientId)) continue

    // Items that have not expired.
    const usable = (byIngredient[line.ingredientId] ?? []).filter(
      (item) =>
        item.expiryDate === null ||
        daysUntilExpiry(item.expiryDate, today) >= 0,
    )
    if (usable.length === 0) {
      skipped.push({ ingredientId: line.ingredientId, reason: 'notInPantry' })
      continue
    }

    const sameUnit = usable
      .filter((item) => item.unit === line.unit)
      .sort(compareForUse)
    if (sameUnit.length === 0) {
      skipped.push({ ingredientId: line.ingredientId, reason: 'unitMismatch' })
      continue
    }

    let stillNeeded = line.quantity
    for (const item of sameUnit) {
      if (stillNeeded <= 0) break
      const used = Math.min(item.quantity, stillNeeded)
      changes.push({
        ingredientId: line.ingredientId,
        item,
        used: round(used),
        remaining: round(item.quantity - used),
      })
      stillNeeded = round(stillNeeded - used)
    }
    if (stillNeeded > 0) {
      skipped.push({
        ingredientId: line.ingredientId,
        reason: 'notEnough',
        shortBy: stillNeeded,
      })
    }
  }

  return { changes, skipped }
}
