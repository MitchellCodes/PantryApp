// Ranks recipes by how well the pantry covers them, favouring food that is about to
// expire, and hides recipes that need equipment the user does not have. Pure
// TypeScript: no React, no browser, no clock ("today" is passed in). See
// suggestRecipes.test.ts for the rules.

import { daysUntilExpiry } from './expiry'
import { matchPantryItems } from './matchIngredients'
import type { PantryItem } from './PantryItem'
import type { Equipment, Recipe, RecipeBook } from './Recipe'

// How many days ahead counts as "expiring soon" unless the caller says otherwise;
// the same window as the Use Soon list.
export const DEFAULT_EXPIRING_DAYS = 7

// The score gained by an ingredient that expires today. Ingredients expiring later
// earn a smaller share of it (see urgency below).
export const EXPIRING_BONUS = 0.25

export interface SuggestOptions {
  // Today's date as YYYY-MM-DD.
  today: string
  // The equipment the user has. A recipe needing anything else is left out.
  availableEquipment: readonly Equipment[]
  // Whole days ahead that count as expiring soon. Defaults to 7.
  expiringDays?: number
}

// An ingredient the recipe would use up that is about to expire.
export interface ExpiringUse {
  ingredientId: string
  // The soonest-expiring pantry item for the ingredient.
  item: PantryItem
  daysLeft: number
}

export interface RecipeSuggestion {
  recipe: Recipe
  score: number
  // Share of the recipe's non-staple ingredients on hand, from 0 to 1.
  coverage: number
  // Ingredient ids (non-staples, in recipe order) on hand, and not on hand.
  have: string[]
  missing: string[]
  // Subset of `missing`: the user has some, but not enough.
  short: string[]
  // Subset of `have`: the pantry measures it in a different unit, so the amount
  // could not be compared.
  unknownAmount: string[]
  expiringUsed: ExpiringUse[]
}

// A pantry item with how many days it has left (null = no expiry date).
interface UsableItem {
  item: PantryItem
  daysLeft: number | null
}

// Two scores closer than this are treated as equal when ordering.
const TIE_EPSILON = 1e-9

export function suggestRecipes(
  book: RecipeBook,
  items: readonly PantryItem[],
  options: SuggestOptions,
): RecipeSuggestion[] {
  const expiringDays = options.expiringDays ?? DEFAULT_EXPIRING_DAYS
  if (!Number.isInteger(expiringDays) || expiringDays < 0) {
    throw new RangeError(
      `expiringDays must be a whole number >= 0, got ${expiringDays}`,
    )
  }

  const { byIngredient } = matchPantryItems(items, book.ingredients)
  const staples = new Set(
    book.ingredients.filter((i) => i.staple).map((i) => i.id),
  )

  // The items for an ingredient that are not expired, with their days left.
  function usableItems(ingredientId: string): UsableItem[] {
    const usable: UsableItem[] = []
    for (const item of byIngredient[ingredientId] ?? []) {
      if (item.expiryDate === null) {
        usable.push({ item, daysLeft: null })
        continue
      }
      const daysLeft = daysUntilExpiry(item.expiryDate, options.today)
      if (daysLeft >= 0) usable.push({ item, daysLeft })
    }
    return usable
  }

  const suggestions: RecipeSuggestion[] = []
  for (const recipe of book.recipes) {
    const hasEquipment = recipe.equipment.every((e) =>
      options.availableEquipment.includes(e),
    )
    if (!hasEquipment) continue

    const have: string[] = []
    const missing: string[] = []
    const short: string[] = []
    const unknownAmount: string[] = []
    const expiringUsed: ExpiringUse[] = []
    let urgencySum = 0

    for (const line of recipe.ingredients) {
      if (staples.has(line.ingredientId)) continue

      const usable = usableItems(line.ingredientId)
      if (usable.length === 0) {
        missing.push(line.ingredientId)
        continue
      }

      // Compare amounts only among items measured in the recipe's unit, if any.
      const sameUnit = usable.filter((u) => u.item.unit === line.unit)
      const pool = sameUnit.length > 0 ? sameUnit : usable
      if (sameUnit.length > 0) {
        const total = sameUnit.reduce((sum, u) => sum + u.item.quantity, 0)
        if (total < line.quantity) {
          missing.push(line.ingredientId)
          short.push(line.ingredientId)
          continue
        }
      } else {
        unknownAmount.push(line.ingredientId)
      }
      have.push(line.ingredientId)

      // The soonest-expiring dated item, if it is inside the window.
      let soonest: UsableItem | null = null
      for (const candidate of pool) {
        if (candidate.daysLeft === null) continue
        if (soonest === null || candidate.daysLeft < (soonest.daysLeft ?? 0)) {
          soonest = candidate
        }
      }
      if (
        soonest !== null &&
        soonest.daysLeft !== null &&
        soonest.daysLeft <= expiringDays
      ) {
        expiringUsed.push({
          ingredientId: line.ingredientId,
          item: soonest.item,
          daysLeft: soonest.daysLeft,
        })
        // 1 for today, falling in equal steps across the window.
        urgencySum += (expiringDays + 1 - soonest.daysLeft) / (expiringDays + 1)
      }
    }

    const total = have.length + missing.length
    const coverage = total === 0 ? 1 : have.length / total
    suggestions.push({
      recipe,
      score: coverage + EXPIRING_BONUS * urgencySum,
      coverage,
      have,
      missing,
      short,
      unknownAmount,
      expiringUsed,
    })
  }

  return suggestions.sort(compareSuggestions)
}

// Best first: score, then coverage, then name (ignoring capitals), then id.
function compareSuggestions(a: RecipeSuggestion, b: RecipeSuggestion): number {
  if (Math.abs(a.score - b.score) > TIE_EPSILON) return b.score - a.score
  if (Math.abs(a.coverage - b.coverage) > TIE_EPSILON) {
    return b.coverage - a.coverage
  }
  const nameA = a.recipe.name.toLowerCase()
  const nameB = b.recipe.name.toLowerCase()
  if (nameA !== nameB) return nameA < nameB ? -1 : 1
  if (a.recipe.id !== b.recipe.id) return a.recipe.id < b.recipe.id ? -1 : 1
  return 0
}
