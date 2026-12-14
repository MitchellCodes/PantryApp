// Matches free-text pantry item names to the ingredients recipes refer to by id.
// Pure TypeScript: no React, no browser. See matchIngredients.test.ts for the rules.

import type { PantryItem } from './PantryItem'
import type { Ingredient } from './Recipe'

// Lowercase, "-" and "_" read as spaces, repeated spaces collapsed, ends trimmed.
function normalize(text: string): string {
  return text.toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ').trim()
}

// Every way the last word could be spelled if it is (or is not) a plural: the word
// itself first, then the singular forms it could come from. Two names match when they
// share at least one form, so "berries" ({berries, berry, ...}) meets "berry".
function lastWordForms(word: string): string[] {
  const forms = [word]
  if (word.endsWith('ies') && word.length > 3) {
    forms.push(`${word.slice(0, -3)}y`) // berries -> berry
  }
  if (word.endsWith('es') && word.length > 2) {
    forms.push(word.slice(0, -2)) // tomatoes -> tomato, boxes -> box
  }
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 1) {
    forms.push(word.slice(0, -1)) // apples -> apple, cookies -> cookie
  }
  return forms
}

// The comparison keys for a whole name: the normalized name with each possible form
// of its last word. Blank names have no keys. Only the last word is varied, so
// "eggs benedict" never matches "egg benedict".
function nameKeys(name: string): string[] {
  const normalized = normalize(name)
  if (normalized === '') return []
  const lastSpace = normalized.lastIndexOf(' ')
  const prefix = lastSpace === -1 ? '' : normalized.slice(0, lastSpace + 1)
  const lastWord = normalized.slice(lastSpace + 1)
  return lastWordForms(lastWord).map((form) => prefix + form)
}

// key -> ingredient id, for every name and alias of every ingredient. If two
// ingredients claim the same key, the first one listed keeps it.
function buildIndex(ingredients: readonly Ingredient[]): Map<string, string> {
  const index = new Map<string, string>()
  for (const ingredient of ingredients) {
    for (const text of [ingredient.name, ...ingredient.aliases]) {
      for (const key of nameKeys(text)) {
        if (!index.has(key)) index.set(key, ingredient.id)
      }
    }
  }
  return index
}

function lookup(name: string, index: Map<string, string>): string | null {
  // The exact spelling comes first in nameKeys, so it wins over a plural guess.
  for (const key of nameKeys(name)) {
    const id = index.get(key)
    if (id !== undefined) return id
  }
  return null
}

// The id of the ingredient a pantry item name refers to, or null if none does.
export function matchIngredientId(
  name: string,
  ingredients: readonly Ingredient[],
): string | null {
  return lookup(name, buildIndex(ingredients))
}

export interface PantryMatches {
  // Ingredient id -> the pantry items that match it, in the order given. Ingredients
  // with no items are not listed.
  byIngredient: Record<string, PantryItem[]>
  // Items that match no ingredient, in the order given.
  unmatched: PantryItem[]
}

// Sorts a whole pantry into per-ingredient groups plus the items nothing matched.
export function matchPantryItems(
  items: readonly PantryItem[],
  ingredients: readonly Ingredient[],
): PantryMatches {
  const index = buildIndex(ingredients)
  const byIngredient: Record<string, PantryItem[]> = {}
  const unmatched: PantryItem[] = []

  for (const item of items) {
    const id = lookup(item.name, index)
    if (id === null) {
      unmatched.push(item)
    } else {
      const group = byIngredient[id]
      if (group === undefined) byIngredient[id] = [item]
      else group.push(item)
    }
  }

  return { byIngredient, unmatched }
}
