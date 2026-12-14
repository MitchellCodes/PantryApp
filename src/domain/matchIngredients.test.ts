// Tests for matchIngredientId and matchPantryItems, written BEFORE the implementation
// and waiting for the developer's approval (CLAUDE.md: domain/ tests come first).
//
// Pantry item names are free text ("Eggs", "whole milk", "All-Purpose Flour"), while
// recipes refer to ingredients by id. The matcher bridges the two by comparing a
// pantry item's name with each ingredient's name and aliases. It is pure: no React, no
// browser.
//
// Rules being pinned down (first version, deliberately simple):
//   * A name matches when it is the same as an ingredient's name or one of its
//     aliases, ignoring capital letters, spaces at the ends, repeated spaces, and the
//     difference between "-", "_" and a space ("all-purpose" = "all purpose").
//   * Simple plurals are ignored on the LAST word only: "apples" = "apple",
//     "berries" = "berry", "tomatoes" = "tomato", "cookies" = "cookie",
//     "boxes" = "box", "chicken breasts" = "chicken breast". This works in both
//     directions, so it does not matter which side is plural. Words ending in "ss"
//     are not shortened ("glass" is not "glas").
//   * Whole names only. "organic milk" does NOT match "milk" in this version: extra
//     words around a known name are not guessed at. Items that match nothing are
//     reported as unmatched so the screen can say so, rather than guessed wrongly
//     ("almond butter" must never become "butter").
//   * The item's category is ignored; only its name counts.
//   * If bad data lets two ingredients claim the same name, the first one listed wins.
//     (validateRecipeBook rejects such data, so this is only a safety net.)
//
// matchPantryItems groups a whole pantry: items per ingredient id (in the order given,
// and only for ingredients that have at least one item), plus the unmatched items.
import { describe, expect, it } from 'vitest'
import type { Ingredient } from './Recipe'
import type { PantryItem } from './PantryItem'
import { matchIngredientId, matchPantryItems } from './matchIngredients'

function ingredient(
  id: string,
  name: string,
  aliases: string[] = [],
  staple = false,
): Ingredient {
  return { id, name, aliases, staple }
}

const INGREDIENTS: Ingredient[] = [
  ingredient('milk', 'Milk', ['whole milk', '2% milk']),
  ingredient('egg', 'Egg', ['eggs']),
  ingredient('flour', 'Flour', ['all-purpose flour']),
  ingredient('butter', 'Butter'),
  ingredient('peanut-butter', 'Peanut butter'),
  ingredient('salt', 'Salt', [], true),
]

function pantryItem(
  name: string,
  overrides: Partial<PantryItem> = {},
): PantryItem {
  return {
    id: `id-${name}`,
    name,
    category: '',
    quantity: 1,
    unit: 'count',
    location: 'pantry',
    expiryDate: null,
    addedDate: '2026-12-01',
    ...overrides,
  }
}

describe('matchIngredientId: names', () => {
  // The ingredient's own name, whatever the capitals and spacing.
  it.each(['milk', 'Milk', 'MILK', '  milk  '])(
    'matches the ingredient name written as %j',
    (name) => {
      expect(matchIngredientId(name, INGREDIENTS)).toBe('milk')
    },
  )

  // Any alias counts, with the same tolerance.
  it.each(['whole milk', 'Whole   Milk', '2% milk', ' 2% MILK '])(
    'matches the alias written as %j',
    (name) => {
      expect(matchIngredientId(name, INGREDIENTS)).toBe('milk')
    },
  )

  // Hyphens, underscores and spaces are interchangeable.
  it.each(['all-purpose flour', 'All Purpose Flour', 'all_purpose flour'])(
    'treats punctuation between words as a space: %j',
    (name) => {
      expect(matchIngredientId(name, INGREDIENTS)).toBe('flour')
    },
  )

  // A more specific name is its own ingredient: "peanut butter" is not "butter".
  it('prefers the whole name over a shorter ingredient inside it', () => {
    expect(matchIngredientId('peanut butter', INGREDIENTS)).toBe(
      'peanut-butter',
    )
    expect(matchIngredientId('butter', INGREDIENTS)).toBe('butter')
  })

  // Staples are ordinary ingredients as far as matching goes.
  it('matches staples too', () => {
    expect(matchIngredientId('Salt', INGREDIENTS)).toBe('salt')
  })
})

describe('matchIngredientId: plurals', () => {
  // [what the pantry says, what the ingredient is called]. Checked in both
  // directions below, so either side may be the plural one.
  const PAIRS: [string, string][] = [
    ['apples', 'apple'],
    ['berries', 'berry'],
    ['tomatoes', 'tomato'],
    ['potatoes', 'potato'],
    ['cookies', 'cookie'],
    ['pies', 'pie'],
    ['boxes', 'box'],
    ['chicken breasts', 'chicken breast'],
  ]

  it.each(PAIRS)('pantry %j matches ingredient %j', (plural, singular) => {
    expect(matchIngredientId(plural, [ingredient('x', singular)])).toBe('x')
  })

  it.each(PAIRS)('ingredient %j is found by pantry %j', (plural, singular) => {
    expect(matchIngredientId(singular, [ingredient('x', plural)])).toBe('x')
  })

  // Only the last word is treated as a possible plural.
  it('ignores a plural on any word but the last', () => {
    expect(
      matchIngredientId('eggs benedict', [ingredient('x', 'egg benedict')]),
    ).toBeNull()
  })

  // A word ending in "ss" is not a plural.
  it('does not shorten words that end in "ss"', () => {
    expect(matchIngredientId('glas', [ingredient('x', 'glass')])).toBeNull()
  })
})

describe('matchIngredientId: no match', () => {
  it.each(['chocolate', 'peanut', 'almond milk', 'milk chocolate'])(
    'returns null for the unknown name %j',
    (name) => {
      expect(matchIngredientId(name, INGREDIENTS)).toBeNull()
    },
  )

  // Extra words around a known name are not guessed at in this version.
  it('does not match a known name with extra words around it', () => {
    expect(matchIngredientId('organic milk', INGREDIENTS)).toBeNull()
    expect(matchIngredientId('milk 2L', INGREDIENTS)).toBeNull()
  })

  it.each(['', '   '])('returns null for the blank name %j', (name) => {
    expect(matchIngredientId(name, INGREDIENTS)).toBeNull()
  })

  it('returns null when there are no ingredients', () => {
    expect(matchIngredientId('milk', [])).toBeNull()
  })

  // Safety net for bad data: the first ingredient that claims a name wins.
  it('lets the first ingredient win when two claim the same name', () => {
    const clashing = [
      ingredient('first', 'Cream'),
      ingredient('second', 'Dairy', ['cream']),
    ]
    expect(matchIngredientId('cream', clashing)).toBe('first')
  })
})

describe('matchPantryItems', () => {
  // Items go under the ingredient they match, in the order given, and several items
  // for one ingredient (two cartons of milk) stay together.
  it('groups items by ingredient in the given order', () => {
    const carton1 = pantryItem('Milk', { id: 'carton-1' })
    const eggs = pantryItem('Eggs')
    const carton2 = pantryItem('whole milk', { id: 'carton-2' })

    const result = matchPantryItems([carton1, eggs, carton2], INGREDIENTS)

    expect(result.byIngredient).toEqual({
      milk: [carton1, carton2],
      egg: [eggs],
    })
    expect(result.unmatched).toEqual([])
  })

  // Anything that matches nothing is listed as unmatched, in the order given.
  it('lists items that match nothing as unmatched', () => {
    const milk = pantryItem('Milk')
    const mystery = pantryItem('Dragon fruit')
    const other = pantryItem('organic milk')

    const result = matchPantryItems([mystery, milk, other], INGREDIENTS)

    expect(result.byIngredient).toEqual({ milk: [milk] })
    expect(result.unmatched).toEqual([mystery, other])
  })

  // Ingredients with no items in the pantry do not appear at all.
  it('leaves out ingredients that have no items', () => {
    const result = matchPantryItems([pantryItem('Milk')], INGREDIENTS)
    expect(Object.keys(result.byIngredient)).toEqual(['milk'])
  })

  // Only the name counts, never the category.
  it('ignores the category', () => {
    const result = matchPantryItems(
      [pantryItem('Mystery drink', { category: 'milk' })],
      INGREDIENTS,
    )
    expect(result.byIngredient).toEqual({})
    expect(result.unmatched).toHaveLength(1)
  })

  it('handles an empty pantry', () => {
    expect(matchPantryItems([], INGREDIENTS)).toEqual({
      byIngredient: {},
      unmatched: [],
    })
  })

  it('treats everything as unmatched when there are no ingredients', () => {
    const milk = pantryItem('Milk')
    expect(matchPantryItems([milk], [])).toEqual({
      byIngredient: {},
      unmatched: [milk],
    })
  })

  // The result holds the very same item objects, so the screen can show and edit
  // them, and nothing passed in is changed.
  it('returns the same item objects and changes nothing', () => {
    const milk = pantryItem('Milk')
    const items = [milk]
    const ingredients = [...INGREDIENTS]

    const result = matchPantryItems(items, ingredients)

    expect(result.byIngredient.milk?.[0]).toBe(milk)
    expect(items).toEqual([milk])
    expect(ingredients).toEqual(INGREDIENTS)
  })
})
