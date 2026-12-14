// Tests for suggestRecipes, written BEFORE the implementation and waiting for the
// developer's approval (CLAUDE.md: domain/ tests come first).
//
// suggestRecipes takes the recipe book, the user's pantry, today's date and the
// equipment the user ticked, and returns the recipes they could consider, best first,
// each with a score and the facts behind it. It is pure: no React, no browser, and no
// clock ("today" is passed in). It uses matchPantryItems to link pantry names to
// ingredients.
//
// Rules being pinned down:
//   Equipment  A recipe appears only if every piece of equipment it needs is in
//              `availableEquipment`. A recipe that needs none always appears.
//   Staples    Ingredients flagged `staple` (salt, oil, water) are ignored: never
//              "have", never "missing", never part of the score.
//   Usable     A pantry item is usable unless it has expired (days left below 0).
//              An item that expires today is still usable. Items with no expiry date
//              are always usable. Expired items are ignored as if not in the pantry.
//   Have       An ingredient is on hand when the usable items for it cover the amount
//              the recipe needs:
//                - If any usable item uses the same unit as the recipe line, only
//                  those items are compared, and their quantities are added up.
//                  Enough (equal or more) = have. Not enough = missing, and also
//                  listed in `short` because the user has some.
//                - If items exist but none uses the recipe's unit (200 g of rice
//                  needed, the pantry says "2 count"), the amounts cannot be
//                  compared, so it counts as have and is listed in `unknownAmount`
//                  rather than hiding the recipe.
//                - No usable item = missing.
//   Coverage   have / (have + missing), from 0 to 1. A recipe whose lines are all
//              staples has coverage 1.
//   Expiring   An ingredient that is on hand and whose soonest usable item expires
//              within `expiringDays` days (default 7, the Use Soon window; today
//              counts) is "expiring used" and earns a bonus. Urgency is
//              (window + 1 - daysLeft) / (window + 1): 1 for today, falling in equal
//              steps. Items outside the window, and ingredients that are missing,
//              earn nothing.
//   Score      coverage + 0.25 * (sum of the urgencies). One ingredient expiring
//              today is worth about one extra ingredient on hand in a four-ingredient
//              recipe. It is still not enough for a half-covered recipe to beat a
//              fully covered one on its own, but two or three expiring ingredients
//              can lift a recipe past one that is a little more complete.
//   Order      Highest score first; then higher coverage; then recipe name (A to Z,
//              ignoring capitals); then id. Fully predictable.
import { describe, expect, it } from 'vitest'
import type { PantryItem, PantryUnit } from './PantryItem'
import type { Equipment, Ingredient, Recipe, RecipeBook } from './Recipe'
import { suggestRecipes, type SuggestOptions } from './suggestRecipes'

const TODAY = '2026-12-13'

// The date `days` days from TODAY, as YYYY-MM-DD.
function inDays(days: number): string {
  return new Date(Date.UTC(2026, 11, 13 + days)).toISOString().slice(0, 10)
}

function ingredient(id: string, name: string, staple = false): Ingredient {
  return { id, name, aliases: [], staple }
}

const INGREDIENTS: Ingredient[] = [
  ingredient('rice', 'Rice'),
  ingredient('egg', 'Egg'),
  ingredient('milk', 'Milk'),
  ingredient('spinach', 'Spinach'),
  ingredient('salt', 'Salt', true),
  ingredient('oil', 'Oil', true),
]

type Line = [ingredientId: string, quantity: number, unit: PantryUnit]

function recipe(
  id: string,
  lines: Line[],
  equipment: Equipment[] = [],
  name: string = id,
): Recipe {
  return {
    id,
    name,
    servings: 2,
    ingredients: lines.map(([ingredientId, quantity, unit]) => ({
      ingredientId,
      quantity,
      unit,
    })),
    equipment,
    steps: ['Cook it.'],
  }
}

function book(...recipes: Recipe[]): RecipeBook {
  return { ingredients: INGREDIENTS, recipes }
}

function item(
  name: string,
  quantity: number,
  unit: PantryUnit,
  expiryDate: string | null = null,
): PantryItem {
  return {
    id: `id-${name}-${quantity}-${expiryDate ?? 'none'}`,
    name,
    category: '',
    quantity,
    unit,
    location: 'pantry',
    expiryDate,
    addedDate: '2026-12-01',
  }
}

const ALL_EQUIPMENT: Equipment[] = [
  'stovetop',
  'oven',
  'microwave',
  'air-fryer',
  'rice-cooker',
  'slow-cooker',
  'kettle',
  'toaster',
]

function suggest(
  recipes: Recipe[],
  items: PantryItem[],
  options: Partial<SuggestOptions> = {},
) {
  return suggestRecipes(book(...recipes), items, {
    today: TODAY,
    availableEquipment: ALL_EQUIPMENT,
    ...options,
  })
}

// The recipe ids, in the order returned.
function ids(
  recipes: Recipe[],
  items: PantryItem[],
  options?: Partial<SuggestOptions>,
) {
  return suggest(recipes, items, options).map((s) => s.recipe.id)
}

// The only suggestion for a single recipe.
function only(
  recipeToScore: Recipe,
  items: PantryItem[],
  options?: Partial<SuggestOptions>,
) {
  const result = suggest([recipeToScore], items, options)
  const first = result[0]
  if (result.length !== 1 || first === undefined) {
    throw new Error(`expected one suggestion, got ${result.length}`)
  }
  return first
}

describe('suggestRecipes: equipment', () => {
  // No equipment needed: always offered, even if the user ticked nothing.
  it('always offers a recipe that needs no equipment', () => {
    const noCook = recipe('no-cook', [['milk', 250, 'ml']])
    expect(ids([noCook], [], { availableEquipment: [] })).toEqual(['no-cook'])
  })

  it('hides a recipe whose equipment is not available', () => {
    const baked = recipe('baked', [['egg', 2, 'count']], ['oven'])
    expect(ids([baked], [], { availableEquipment: ['stovetop'] })).toEqual([])
    expect(ids([baked], [], { availableEquipment: ['oven'] })).toEqual([
      'baked',
    ])
  })

  // Every piece must be available, not just one.
  it('needs all of the equipment, not just some', () => {
    const both = recipe('both', [['egg', 2, 'count']], ['stovetop', 'oven'])
    expect(ids([both], [], { availableEquipment: ['stovetop'] })).toEqual([])
    expect(ids([both], [], { availableEquipment: ['oven'] })).toEqual([])
    expect(
      ids([both], [], { availableEquipment: ['oven', 'stovetop'] }),
    ).toEqual(['both'])
  })
})

describe('suggestRecipes: what is on hand', () => {
  const RICE_BOWL = recipe('bowl', [
    ['rice', 200, 'g'],
    ['egg', 2, 'count'],
  ])

  it('has full coverage when everything is on hand', () => {
    const result = only(RICE_BOWL, [
      item('Rice', 500, 'g'),
      item('Eggs', 6, 'count'),
    ])
    expect(result.coverage).toBe(1)
    expect(result.have).toEqual(['rice', 'egg'])
    expect(result.missing).toEqual([])
    expect(result.short).toEqual([])
    expect(result.unknownAmount).toEqual([])
  })

  it('lists what is missing and works out the coverage', () => {
    const result = only(RICE_BOWL, [item('Rice', 500, 'g')])
    expect(result.coverage).toBe(0.5)
    expect(result.have).toEqual(['rice'])
    expect(result.missing).toEqual(['egg'])
    expect(result.short).toEqual([])
  })

  it('has zero coverage for an empty pantry', () => {
    const result = only(RICE_BOWL, [])
    expect(result.coverage).toBe(0)
    expect(result.missing).toEqual(['rice', 'egg'])
  })

  // Pantry names are matched through the matcher, so plurals and case work.
  it('finds items by name the way the matcher does', () => {
    const result = only(RICE_BOWL, [
      item('RICE', 200, 'g'),
      item('eggs', 2, 'count'),
    ])
    expect(result.coverage).toBe(1)
  })

  it('ignores staples completely', () => {
    const withStaples = recipe('plain', [
      ['rice', 200, 'g'],
      ['salt', 5, 'g'],
      ['oil', 15, 'ml'],
    ])
    const result = only(withStaples, [item('Rice', 200, 'g')])
    expect(result.coverage).toBe(1)
    expect(result.have).toEqual(['rice'])
    expect(result.missing).toEqual([])
  })

  it('treats a recipe made only of staples as fully covered', () => {
    const result = only(recipe('salty', [['salt', 5, 'g']]), [])
    expect(result.coverage).toBe(1)
    expect(result.have).toEqual([])
    expect(result.missing).toEqual([])
  })
})

describe('suggestRecipes: quantities', () => {
  const NEEDS_RICE = recipe('rice', [['rice', 200, 'g']])

  // Exactly enough counts as enough.
  it('counts an exact amount as enough', () => {
    expect(only(NEEDS_RICE, [item('Rice', 200, 'g')]).coverage).toBe(1)
  })

  // Some, but not enough: missing, and flagged as short so the screen can say
  // "you have some".
  it('counts too little as missing and short', () => {
    const result = only(NEEDS_RICE, [item('Rice', 150, 'g')])
    expect(result.coverage).toBe(0)
    expect(result.missing).toEqual(['rice'])
    expect(result.short).toEqual(['rice'])
  })

  // Two cartons of milk can add up to what the recipe needs.
  it('adds up several items for one ingredient', () => {
    const milkRecipe = recipe('milky', [['milk', 500, 'ml']])
    const result = only(milkRecipe, [
      item('Milk', 300, 'ml'),
      item('milk', 300, 'ml'),
    ])
    expect(result.coverage).toBe(1)
  })

  // Different unit from the recipe: the amounts cannot be compared, so the recipe is
  // not hidden. It counts as on hand and is flagged.
  it('counts a different unit as on hand with an unknown amount', () => {
    const result = only(NEEDS_RICE, [item('Rice', 2, 'count')])
    expect(result.coverage).toBe(1)
    expect(result.have).toEqual(['rice'])
    expect(result.unknownAmount).toEqual(['rice'])
  })

  // If any item uses the recipe's unit, only those are compared; a differently
  // measured one does not rescue a shortfall.
  it('compares only same-unit items when there are some', () => {
    const result = only(NEEDS_RICE, [
      item('Rice', 100, 'g'),
      item('Rice', 1, 'count'),
    ])
    expect(result.missing).toEqual(['rice'])
    expect(result.short).toEqual(['rice'])
    expect(result.unknownAmount).toEqual([])
  })

  it('does not flag the amount as unknown when the units agree', () => {
    expect(only(NEEDS_RICE, [item('Rice', 500, 'g')]).unknownAmount).toEqual([])
  })
})

describe('suggestRecipes: expired and undated items', () => {
  const NEEDS_MILK = recipe('milky', [['milk', 250, 'ml']])

  // Expired food is ignored, as if it were not in the pantry.
  it('ignores items that have expired', () => {
    const result = only(NEEDS_MILK, [item('Milk', 1000, 'ml', inDays(-1))])
    expect(result.coverage).toBe(0)
    expect(result.short).toEqual([])
  })

  it('still uses an item that expires today', () => {
    expect(
      only(NEEDS_MILK, [item('Milk', 1000, 'ml', inDays(0))]).coverage,
    ).toBe(1)
  })

  it('uses items that have no expiry date', () => {
    expect(only(NEEDS_MILK, [item('Milk', 1000, 'ml', null)]).coverage).toBe(1)
  })

  // An expired item does not top up a usable one.
  it('does not count expired quantity towards the total', () => {
    const result = only(NEEDS_MILK, [
      item('Milk', 200, 'ml', inDays(2)),
      item('Milk', 1000, 'ml', inDays(-3)),
    ])
    expect(result.missing).toEqual(['milk'])
    expect(result.short).toEqual(['milk'])
  })
})

describe('suggestRecipes: expiring ingredients', () => {
  const NEEDS_EGGS = recipe('eggy', [['egg', 2, 'count']])

  it('reports the soonest usable item for an expiring ingredient', () => {
    const later = item('Eggs', 6, 'count', inDays(5))
    const sooner = item('Eggs', 4, 'count', inDays(2))
    const result = only(NEEDS_EGGS, [later, sooner])
    expect(result.expiringUsed).toEqual([
      { ingredientId: 'egg', item: sooner, daysLeft: 2 },
    ])
  })

  // The default window is the Use Soon window: 7 days, today included.
  it('counts items up to 7 days away by default, and not 8', () => {
    expect(
      only(NEEDS_EGGS, [item('Eggs', 2, 'count', inDays(7))]).expiringUsed,
    ).toHaveLength(1)
    expect(
      only(NEEDS_EGGS, [item('Eggs', 2, 'count', inDays(8))]).expiringUsed,
    ).toHaveLength(0)
  })

  it('honours a custom window', () => {
    const eggs = item('Eggs', 2, 'count', inDays(5))
    expect(only(NEEDS_EGGS, [eggs], { expiringDays: 3 }).expiringUsed).toEqual(
      [],
    )
    expect(
      only(NEEDS_EGGS, [eggs], { expiringDays: 5 }).expiringUsed,
    ).toHaveLength(1)
  })

  it('does not list items that have no expiry date or have expired', () => {
    expect(
      only(NEEDS_EGGS, [item('Eggs', 2, 'count', null)]).expiringUsed,
    ).toEqual([])
    expect(
      only(NEEDS_EGGS, [item('Eggs', 2, 'count', inDays(-1))]).expiringUsed,
    ).toEqual([])
  })

  // The expiring item must be part of something the user can actually make: if there
  // is not enough of the ingredient, there is no bonus for it.
  it('gives no credit for an ingredient that is short', () => {
    const result = only(NEEDS_EGGS, [item('Eggs', 1, 'count', inDays(1))])
    expect(result.expiringUsed).toEqual([])
  })

  it('does not count expiring staples', () => {
    const salty = recipe('salty-eggs', [
      ['egg', 2, 'count'],
      ['salt', 1, 'g'],
    ])
    const result = only(salty, [
      item('Eggs', 2, 'count', null),
      item('Salt', 100, 'g', inDays(1)),
    ])
    expect(result.expiringUsed).toEqual([])
  })

  it('rejects an invalid window like the Use Soon list does', () => {
    expect(() => suggest([NEEDS_EGGS], [], { expiringDays: -1 })).toThrow(
      RangeError,
    )
    expect(() => suggest([NEEDS_EGGS], [], { expiringDays: 1.5 })).toThrow(
      RangeError,
    )
  })
})

describe('suggestRecipes: score', () => {
  const NEEDS_EGGS = recipe('eggy', [['egg', 2, 'count']])

  // Fixed numbers, so the formula is written down: coverage + 0.25 * urgency, where
  // urgency = (7 + 1 - daysLeft) / 8.
  it('scores coverage alone when nothing is expiring', () => {
    expect(
      only(NEEDS_EGGS, [item('Eggs', 2, 'count', null)]).score,
    ).toBeCloseTo(1)
    expect(only(NEEDS_EGGS, []).score).toBeCloseTo(0)
  })

  it.each([
    [0, 1.25],
    [3, 1.15625],
    [7, 1.03125],
  ])('adds the bonus for an ingredient with %j days left', (days, expected) => {
    const result = only(NEEDS_EGGS, [item('Eggs', 2, 'count', inDays(days))])
    expect(result.score).toBeCloseTo(expected)
  })

  it('adds up the bonus for each expiring ingredient', () => {
    const twoThings = recipe('two', [
      ['egg', 2, 'count'],
      ['milk', 200, 'ml'],
    ])
    const result = only(twoThings, [
      item('Eggs', 2, 'count', inDays(0)),
      item('Milk', 500, 'ml', inDays(0)),
    ])
    expect(result.score).toBeCloseTo(1.5)
  })

  it('scores partial coverage', () => {
    const result = only(
      recipe('half', [
        ['egg', 2, 'count'],
        ['milk', 200, 'ml'],
      ]),
      [item('Eggs', 2, 'count', null)],
    )
    expect(result.score).toBeCloseTo(0.5)
  })
})

describe('suggestRecipes: order', () => {
  const FULL = recipe('full', [['egg', 2, 'count']])
  const HALF = recipe('half', [
    ['milk', 200, 'ml'],
    ['rice', 100, 'g'],
  ])

  // One expiring ingredient does not make up for half the recipe missing: a recipe you
  // can make beats a half-covered one even when that one uses something that expires
  // today (0.5 + 0.25 is less than 1).
  it('ranks full coverage above a half-covered recipe with an expiring ingredient', () => {
    const items = [
      item('Eggs', 2, 'count', null),
      item('Milk', 200, 'ml', inDays(0)),
    ]
    expect(ids([HALF, FULL], items)).toEqual(['full', 'half'])
  })

  // Several expiring ingredients can lift a recipe past one that is a little more
  // complete: 3 of 4 on hand with two expiring today (0.75 + 0.5 = 1.25) beats a
  // recipe that is fully covered with nothing expiring (1.0).
  it('lets several expiring ingredients outweigh a small gap in coverage', () => {
    const useItUp = recipe('use-it-up', [
      ['egg', 2, 'count'],
      ['milk', 200, 'ml'],
      ['rice', 100, 'g'],
      ['spinach', 50, 'g'],
    ])
    const plain = recipe('plain', [['rice', 100, 'g']])
    const items = [
      item('Eggs', 2, 'count', inDays(0)),
      item('Milk', 200, 'ml', inDays(0)),
      item('Rice', 100, 'g', null),
    ]
    expect(ids([plain, useItUp], items)).toEqual(['use-it-up', 'plain'])
  })

  // Same coverage: the one that uses an expiring ingredient wins.
  it('ranks a recipe that uses expiring food above an equal one that does not', () => {
    const eggy = recipe('eggy', [['egg', 2, 'count']])
    const milky = recipe('milky', [['milk', 200, 'ml']])
    const items = [
      item('Eggs', 2, 'count', null),
      item('Milk', 200, 'ml', inDays(2)),
    ]
    expect(ids([eggy, milky], items)).toEqual(['milky', 'eggy'])
  })

  // Both use expiring food: the sooner expiry wins.
  it('ranks sooner expiry above later expiry', () => {
    const eggy = recipe('eggy', [['egg', 2, 'count']])
    const milky = recipe('milky', [['milk', 200, 'ml']])
    const items = [
      item('Eggs', 2, 'count', inDays(5)),
      item('Milk', 200, 'ml', inDays(0)),
    ]
    expect(ids([eggy, milky], items)).toEqual(['milky', 'eggy'])
  })

  // Equal scores: higher coverage first, then name, then id, so the order never
  // changes between runs.
  it('breaks ties by coverage, then name, then id', () => {
    const zebra = recipe('a-id', [['egg', 2, 'count']], [], 'Zebra eggs')
    const apple = recipe('z-id', [['egg', 2, 'count']], [], 'apple eggs')
    const apple2 = recipe('b-id', [['egg', 2, 'count']], [], 'Apple eggs')
    const items = [item('Eggs', 2, 'count', null)]
    expect(ids([zebra, apple, apple2], items)).toEqual(['b-id', 'z-id', 'a-id'])
  })

  it('returns nothing for an empty recipe list', () => {
    expect(suggest([], [item('Eggs', 2, 'count')])).toEqual([])
  })

  // The recipe itself comes back untouched, so the screen can show its steps.
  it('returns the recipe object itself', () => {
    const only1 = only(FULL, [])
    expect(only1.recipe).toBe(FULL)
  })

  it('does not change what it is given', () => {
    const items = [item('Eggs', 2, 'count', inDays(1))]
    const recipes = [FULL, HALF]
    const itemsBefore = JSON.stringify(items)
    const bookBefore = JSON.stringify(book(...recipes))
    suggest(recipes, items)
    expect(JSON.stringify(items)).toBe(itemsBefore)
    expect(JSON.stringify(book(...recipes))).toBe(bookBefore)
  })
})
