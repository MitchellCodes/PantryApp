// Tests for planCookedMeal, written BEFORE the implementation and waiting for the
// developer's approval (CLAUDE.md: domain/ tests come first).
//
// When the user says "I cooked this", planCookedMeal works out which pantry items
// to use up and by how much. It only PLANS: it returns a list of changes and never
// edits anything, so the screen can show a preview the user can untick before
// anything is saved. It is pure: no React, no browser, no clock ("today" is passed
// in). It uses matchPantryItems to link pantry names to ingredients.
//
// Rules being pinned down:
//   Staples    Salt, oil, water and the like are never used up and never reported.
//   Usable     Items that have expired (days left below 0) are ignored, as if not in
//              the pantry. An item that expires today is usable. No date = usable.
//   Order      For each ingredient, items measured in the recipe's unit are used
//              soonest-expiring first; items with no expiry date come last. Equal
//              dates: the older addedDate first, then the id, so it is predictable.
//   Taking     Take from the first item until the amount is covered, then the next.
//              An item used up completely has `remaining` 0 (the screen removes it);
//              otherwise `remaining` is what is left (the screen lowers its quantity).
//   Not enough The user has some, but less than the recipe needs: everything there is
//              is used up, and the ingredient is reported as `notEnough` with how much
//              was short (they may have used something not in the app).
//   Units      If items exist but none uses the recipe's unit, the amounts cannot be
//              compared: nothing changes and the ingredient is reported as
//              `unitMismatch`.
//   Not found  No usable item at all: reported as `notInPantry`; nothing changes.
//   Rounding   Quantities are rounded to 3 decimal places so 0.3 - 0.1 style sums
//              do not leave 0.19999999999999998 in the pantry.
//   Order out  `changes` follow the recipe's ingredient order, then the order the
//              items were used in. `skipped` follows the recipe's ingredient order.
import { describe, expect, it } from 'vitest'
import type { PantryItem, PantryUnit } from './PantryItem'
import { planCookedMeal } from './planCookedMeal'
import type { Ingredient, Recipe, RecipeBook } from './Recipe'

const TODAY = '2026-12-13'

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
  ingredient('salt', 'Salt', true),
  ingredient('oil', 'Oil', true),
]

type Line = [ingredientId: string, quantity: number, unit: PantryUnit]

function recipe(lines: Line[]): Recipe {
  return {
    id: 'dish',
    name: 'Dish',
    servings: 2,
    ingredients: lines.map(([ingredientId, quantity, unit]) => ({
      ingredientId,
      quantity,
      unit,
    })),
    equipment: [],
    steps: ['Cook it.'],
  }
}

function item(
  id: string,
  name: string,
  quantity: number,
  unit: PantryUnit,
  expiryDate: string | null = null,
  addedDate = '2026-12-01',
): PantryItem {
  return {
    id,
    name,
    category: '',
    quantity,
    unit,
    location: 'pantry',
    expiryDate,
    addedDate,
  }
}

function plan(lines: Line[], items: PantryItem[]) {
  const book: RecipeBook = {
    ingredients: INGREDIENTS,
    recipes: [recipe(lines)],
  }
  return planCookedMeal(book, recipe(lines), items, TODAY)
}

// The changes as short tuples: [item id, used, remaining].
function summary(lines: Line[], items: PantryItem[]) {
  return plan(lines, items).changes.map(
    (c) => [c.item.id, c.used, c.remaining] as const,
  )
}

describe('planCookedMeal: taking from one item', () => {
  it('lowers the quantity of an item that has more than enough', () => {
    expect(
      summary([['rice', 200, 'g']], [item('r1', 'Rice', 500, 'g')]),
    ).toEqual([['r1', 200, 300]])
  })

  // Exactly used up: remaining 0 tells the screen to remove the item.
  it('uses an item up completely when the amounts are equal', () => {
    expect(
      summary([['rice', 200, 'g']], [item('r1', 'Rice', 200, 'g')]),
    ).toEqual([['r1', 200, 0]])
  })

  it('reports the ingredient id and the item itself in each change', () => {
    const rice = item('r1', 'Rice', 500, 'g')
    const [change] = plan([['rice', 200, 'g']], [rice]).changes
    expect(change?.ingredientId).toBe('rice')
    expect(change?.item).toBe(rice)
  })

  it('finds pantry items by name the way the matcher does', () => {
    expect(
      summary([['egg', 2, 'count']], [item('e1', 'EGGS', 6, 'count')]),
    ).toEqual([['e1', 2, 4]])
  })

  it('has nothing to report when everything is on hand', () => {
    expect(
      plan([['rice', 200, 'g']], [item('r1', 'Rice', 500, 'g')]).skipped,
    ).toEqual([])
  })
})

describe('planCookedMeal: which item is used first', () => {
  const LINE: Line[] = [['milk', 500, 'ml']]

  it('uses the soonest-expiring item first', () => {
    const items = [
      item('later', 'Milk', 400, 'ml', inDays(6)),
      item('sooner', 'Milk', 400, 'ml', inDays(1)),
    ]
    expect(summary(LINE, items)).toEqual([
      ['sooner', 400, 0],
      ['later', 100, 300],
    ])
  })

  it('uses items with no expiry date last', () => {
    const items = [
      item('undated', 'Milk', 400, 'ml', null),
      item('dated', 'Milk', 400, 'ml', inDays(20)),
    ]
    expect(summary(LINE, items)).toEqual([
      ['dated', 400, 0],
      ['undated', 100, 300],
    ])
  })

  // Equal dates: the older purchase first, then the id, so the plan never varies.
  it('breaks equal dates by added date, then id', () => {
    const items = [
      item('b', 'Milk', 300, 'ml', inDays(3), '2026-12-05'),
      item('c', 'Milk', 300, 'ml', inDays(3), '2026-12-02'),
      item('a', 'Milk', 300, 'ml', inDays(3), '2026-12-05'),
    ]
    expect(summary([['milk', 900, 'ml']], items).map(([id]) => id)).toEqual([
      'c',
      'a',
      'b',
    ])
  })

  it('stops taking once the amount is covered', () => {
    const items = [
      item('a', 'Milk', 600, 'ml', inDays(1)),
      item('b', 'Milk', 600, 'ml', inDays(2)),
    ]
    expect(summary(LINE, items)).toEqual([['a', 500, 100]])
  })

  it('does not depend on the order the items are given in', () => {
    const items = [
      item('a', 'Milk', 300, 'ml', inDays(1)),
      item('b', 'Milk', 300, 'ml', inDays(2)),
    ]
    expect(summary(LINE, [...items].reverse())).toEqual(summary(LINE, items))
  })
})

describe('planCookedMeal: expired items', () => {
  it('ignores items that have expired', () => {
    const items = [
      item('old', 'Milk', 1000, 'ml', inDays(-1)),
      item('fresh', 'Milk', 1000, 'ml', inDays(4)),
    ]
    expect(summary([['milk', 250, 'ml']], items)).toEqual([['fresh', 250, 750]])
  })

  it('still uses an item that expires today', () => {
    expect(
      summary(
        [['milk', 250, 'ml']],
        [item('m', 'Milk', 1000, 'ml', inDays(0))],
      ),
    ).toEqual([['m', 250, 750]])
  })

  it('reports an ingredient as not in the pantry when only expired items exist', () => {
    const result = plan(
      [['milk', 250, 'ml']],
      [item('old', 'Milk', 1000, 'ml', inDays(-3))],
    )
    expect(result.changes).toEqual([])
    expect(result.skipped).toEqual([
      { ingredientId: 'milk', reason: 'notInPantry' },
    ])
  })
})

describe('planCookedMeal: not enough', () => {
  // Uses what there is and says how much was short; the user may have used food that
  // is not recorded in the app.
  it('uses everything there is and reports how much was short', () => {
    const result = plan([['rice', 200, 'g']], [item('r1', 'Rice', 150, 'g')])
    expect(result.changes.map((c) => [c.item.id, c.used, c.remaining])).toEqual(
      [['r1', 150, 0]],
    )
    expect(result.skipped).toEqual([
      { ingredientId: 'rice', reason: 'notEnough', shortBy: 50 },
    ])
  })

  it('adds up several items before deciding it is not enough', () => {
    const items = [
      item('a', 'Milk', 100, 'ml', inDays(1)),
      item('b', 'Milk', 100, 'ml', inDays(2)),
    ]
    const result = plan([['milk', 350, 'ml']], items)
    expect(result.changes.map((c) => [c.item.id, c.used, c.remaining])).toEqual(
      [
        ['a', 100, 0],
        ['b', 100, 0],
      ],
    )
    expect(result.skipped).toEqual([
      { ingredientId: 'milk', reason: 'notEnough', shortBy: 150 },
    ])
  })

  it('does not count expired quantity towards the total', () => {
    const items = [
      item('ok', 'Milk', 100, 'ml', inDays(2)),
      item('old', 'Milk', 1000, 'ml', inDays(-2)),
    ]
    const result = plan([['milk', 300, 'ml']], items)
    expect(result.changes.map((c) => c.item.id)).toEqual(['ok'])
    expect(result.skipped).toEqual([
      { ingredientId: 'milk', reason: 'notEnough', shortBy: 200 },
    ])
  })
})

describe('planCookedMeal: units that cannot be compared', () => {
  // 200 g of rice needed, the pantry says "2 count": cannot be compared, so nothing is
  // changed and the user is told.
  it('leaves the item alone and reports a unit mismatch', () => {
    const result = plan([['rice', 200, 'g']], [item('r1', 'Rice', 2, 'count')])
    expect(result.changes).toEqual([])
    expect(result.skipped).toEqual([
      { ingredientId: 'rice', reason: 'unitMismatch' },
    ])
  })

  // When any item uses the recipe's unit, only those are used; a differently measured
  // one is left alone and does not make the ingredient a mismatch.
  it('uses only same-unit items when there are some', () => {
    const items = [
      item('count', 'Rice', 1, 'count', inDays(1)),
      item('grams', 'Rice', 500, 'g', inDays(5)),
    ]
    const result = plan([['rice', 200, 'g']], items)
    expect(result.changes.map((c) => [c.item.id, c.used, c.remaining])).toEqual(
      [['grams', 200, 300]],
    )
    expect(result.skipped).toEqual([])
  })
})

describe('planCookedMeal: missing ingredients and staples', () => {
  it('reports an ingredient the pantry does not have', () => {
    const result = plan([['egg', 2, 'count']], [])
    expect(result.changes).toEqual([])
    expect(result.skipped).toEqual([
      { ingredientId: 'egg', reason: 'notInPantry' },
    ])
  })

  it('never uses up or reports staples', () => {
    const result = plan(
      [
        ['rice', 200, 'g'],
        ['salt', 5, 'g'],
        ['oil', 15, 'ml'],
      ],
      [
        item('r1', 'Rice', 500, 'g'),
        item('s1', 'Salt', 100, 'g'),
        item('o1', 'Oil', 500, 'ml'),
      ],
    )
    expect(result.changes.map((c) => c.item.id)).toEqual(['r1'])
    expect(result.skipped).toEqual([])
  })

  it('returns nothing for a recipe made only of staples', () => {
    expect(plan([['salt', 5, 'g']], [item('s1', 'Salt', 100, 'g')])).toEqual({
      changes: [],
      skipped: [],
    })
  })
})

describe('planCookedMeal: several ingredients', () => {
  // Changes follow the recipe's own order, not the pantry's.
  it('lists changes and skipped ingredients in recipe order', () => {
    const result = plan(
      [
        ['milk', 100, 'ml'],
        ['egg', 2, 'count'],
        ['rice', 100, 'g'],
      ],
      [item('r1', 'Rice', 500, 'g'), item('m1', 'Milk', 500, 'ml')],
    )
    expect(result.changes.map((c) => c.ingredientId)).toEqual(['milk', 'rice'])
    expect(result.skipped).toEqual([
      { ingredientId: 'egg', reason: 'notInPantry' },
    ])
  })

  it('handles one mixed recipe with every outcome at once', () => {
    const result = plan(
      [
        ['rice', 200, 'g'],
        ['egg', 2, 'count'],
        ['milk', 500, 'ml'],
      ],
      [
        item('r1', 'Rice', 100, 'g'),
        item('e1', 'Eggs', 6, 'count'),
        item('m1', 'Milk', 2, 'count'),
      ],
    )
    expect(result.changes.map((c) => [c.item.id, c.used, c.remaining])).toEqual(
      [
        ['r1', 100, 0],
        ['e1', 2, 4],
      ],
    )
    expect(result.skipped).toEqual([
      { ingredientId: 'rice', reason: 'notEnough', shortBy: 100 },
      { ingredientId: 'milk', reason: 'unitMismatch' },
    ])
  })
})

describe('planCookedMeal: tidiness', () => {
  it('rounds so decimals do not leave tiny errors behind', () => {
    const [change] = plan(
      [['milk', 0.1, 'ml']],
      [item('m1', 'Milk', 0.3, 'ml')],
    ).changes
    expect(change?.used).toBe(0.1)
    expect(change?.remaining).toBe(0.2)
  })

  it('returns nothing for an empty pantry and empty recipe', () => {
    expect(plan([], [])).toEqual({ changes: [], skipped: [] })
  })

  it('does not change the items it is given', () => {
    const items = [item('r1', 'Rice', 500, 'g', inDays(2))]
    const before = JSON.stringify(items)
    plan([['rice', 200, 'g']], items)
    expect(JSON.stringify(items)).toBe(before)
  })
})
