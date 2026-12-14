// Tests for validateRecipeBook, written BEFORE the implementation and waiting for the
// developer's approval (CLAUDE.md: domain/ tests come first).
//
// validateRecipeBook checks the bundled recipe data (the JSON file, read as
// untrusted `unknown`) and either returns it typed as a RecipeBook or lists every
// problem found. With 30 recipes written by hand, a typo such as a recipe using an
// ingredient id that does not exist would otherwise silently break matching.
//
// Errors are { path, code } pairs, not sentences: the path says where
// ("recipes[2].ingredients[0].ingredientId") and the code says what. The validator is
// pure TypeScript: no React, no browser, no file access.
//
// Rules being pinned down:
//   whole input   an object with an `ingredients` array and a `recipes` array
//   ingredient    id: lowercase letters, digits and single hyphens ("milk",
//                 "olive-oil"), unique; name: not blank; aliases: an array of
//                 non-blank strings; staple: true or false. After trimming,
//                 lowercasing and collapsing spaces, no name or alias may belong to
//                 two different ingredients (that would make matching ambiguous). An
//                 ingredient may repeat its own name among its aliases.
//   recipe        id: same format as above, unique; name: not blank; servings: a
//                 whole number, at least 1; ingredients: not empty; equipment: an
//                 array of known equipment (empty means no equipment); steps: not
//                 empty, none blank
//   recipe line   ingredientId must be an ingredient in the same file and used once
//                 per recipe; quantity: a finite number above 0; unit: g, ml or
//                 count; a count must be a whole number
// Numbers that are not finite (NaN, Infinity) or not numbers at all are `invalidType`.
// If the ingredient list is too damaged to trust (missing or not an array, an entry
// that is not an object, or an id that is not usable), recipe lines are not checked
// against it: every line would only add "unknown ingredient" noise to the real error.
// All problems are reported together, in file order (ingredients, then recipes).
//
// Error codes:
//   invalidType, empty, invalidId, duplicateId, duplicateName, unknownIngredient,
//   duplicateIngredient, unknownEquipment, unknownUnit, notPositive, notWhole
import { describe, expect, it } from 'vitest'
import type { RecipeBook } from './Recipe'
import { validateRecipeBook } from './validateRecipeBook'

const VALID_BOOK: RecipeBook = {
  ingredients: [
    {
      id: 'milk',
      name: 'Milk',
      aliases: ['whole milk', '2% milk'],
      staple: false,
    },
    { id: 'rice', name: 'Rice', aliases: [], staple: false },
    { id: 'salt', name: 'Salt', aliases: [], staple: true },
  ],
  recipes: [
    {
      id: 'plain-rice',
      name: 'Plain rice',
      servings: 2,
      ingredients: [
        { ingredientId: 'rice', quantity: 200, unit: 'g' },
        { ingredientId: 'salt', quantity: 2, unit: 'g' },
      ],
      equipment: ['stovetop'],
      steps: ['Rinse the rice.', 'Simmer until tender.'],
    },
    {
      id: 'cold-milk',
      name: 'Glass of milk',
      servings: 1,
      ingredients: [{ ingredientId: 'milk', quantity: 250, unit: 'ml' }],
      equipment: [],
      steps: ['Pour the milk.'],
    },
  ],
}

// A fresh copy of VALID_BOOK that a test can damage without affecting other tests.
function copyOfValid(): RecipeBook {
  return JSON.parse(JSON.stringify(VALID_BOOK)) as RecipeBook
}

// Builds a damaged book. `edit` receives the copy and changes it.
function damaged(edit: (book: RecipeBook) => void): unknown {
  const book = copyOfValid()
  edit(book)
  return book
}

// Array element that must exist (keeps the tests free of "possibly undefined").
function at<T>(list: T[], index: number): T {
  const item = list[index]
  if (item === undefined) throw new Error(`no element at ${index}`)
  return item
}

// Sets a field to a deliberately wrong value, bypassing TypeScript's checks.
function poke(target: object, key: string, value: unknown): void {
  ;(target as Record<string, unknown>)[key] = value
}

// Runs the validator and returns its errors (the test fails if it said ok).
function errorsOf(data: unknown) {
  const result = validateRecipeBook(data)
  if (result.ok) throw new Error('expected validation errors, got ok')
  return result.errors
}

describe('validateRecipeBook: valid data', () => {
  // The happy path: the same data comes back, typed as a RecipeBook.
  it('accepts a valid book and returns it unchanged', () => {
    const result = validateRecipeBook(copyOfValid())
    expect(result).toEqual({ ok: true, book: VALID_BOOK })
  })

  // No equipment is allowed: that is a no-cook recipe (cold-milk in the fixture).
  it('accepts a recipe that needs no equipment', () => {
    expect(at(VALID_BOOK.recipes, 1).equipment).toEqual([])
    expect(validateRecipeBook(copyOfValid()).ok).toBe(true)
  })

  // An ingredient with no aliases is fine, and it may list its own name again.
  it('accepts an ingredient that repeats its own name as an alias', () => {
    const book = damaged((b) => {
      at(b.ingredients, 1).aliases = ['RICE']
    })
    expect(validateRecipeBook(book).ok).toBe(true)
  })

  // The validator must not change what it is given.
  it('does not modify its input', () => {
    const input = copyOfValid()
    validateRecipeBook(input)
    expect(input).toEqual(VALID_BOOK)
  })
})

describe('validateRecipeBook: overall shape', () => {
  // Anything that is not an object is rejected at the top level.
  it.each([null, undefined, 'text', 5, [], true])(
    'rejects %j as the whole input',
    (input) => {
      expect(errorsOf(input)).toEqual([{ path: '', code: 'invalidType' }])
    },
  )

  // Each list must be present and be an array.
  it.each(['ingredients', 'recipes'])('rejects a missing %s list', (key) => {
    const book = damaged((b) => {
      Reflect.deleteProperty(b, key)
    })
    expect(errorsOf(book)).toEqual([{ path: key, code: 'invalidType' }])
  })

  it.each(['ingredients', 'recipes'])(
    'rejects a %s list that is not an array',
    (key) => {
      const book = damaged((b) => {
        poke(b, key, {})
      })
      expect(errorsOf(book)).toEqual([{ path: key, code: 'invalidType' }])
    },
  )
})

describe('validateRecipeBook: ingredients', () => {
  // The id must be lowercase words joined by single hyphens.
  it.each(['Milk', 'two words', '', '-milk', 'milk-', 'a--b', 'café'])(
    'rejects the ingredient id %j',
    (id) => {
      const book = damaged((b) => {
        at(b.ingredients, 0).id = id
      })
      expect(errorsOf(book)).toContainEqual({
        path: 'ingredients[0].id',
        code: 'invalidId',
      })
    },
  )

  it('rejects an ingredient id that is not text', () => {
    const book = damaged((b) => {
      poke(at(b.ingredients, 0), 'id', 7)
    })
    expect(errorsOf(book)).toEqual([
      { path: 'ingredients[0].id', code: 'invalidType' },
    ])
  })

  // Two ingredients with the same id: the second one is reported.
  it('rejects a duplicate ingredient id', () => {
    const book = damaged((b) => {
      at(b.ingredients, 1).id = 'milk'
    })
    expect(errorsOf(book)).toContainEqual({
      path: 'ingredients[1].id',
      code: 'duplicateId',
    })
  })

  // A blank (empty or spaces only) name is not usable on screen.
  it.each(['', '   '])('rejects the blank ingredient name %j', (name) => {
    const book = damaged((b) => {
      at(b.ingredients, 0).name = name
    })
    expect(errorsOf(book)).toEqual([
      { path: 'ingredients[0].name', code: 'empty' },
    ])
  })

  it('rejects a blank alias', () => {
    const book = damaged((b) => {
      at(b.ingredients, 0).aliases = ['whole milk', '  ']
    })
    expect(errorsOf(book)).toEqual([
      { path: 'ingredients[0].aliases[1]', code: 'empty' },
    ])
  })

  it('rejects aliases that are not a list', () => {
    const book = damaged((b) => {
      poke(at(b.ingredients, 0), 'aliases', 'whole milk')
    })
    expect(errorsOf(book)).toEqual([
      { path: 'ingredients[0].aliases', code: 'invalidType' },
    ])
  })

  it('rejects a staple flag that is not true or false', () => {
    const book = damaged((b) => {
      poke(at(b.ingredients, 2), 'staple', 'yes')
    })
    expect(errorsOf(book)).toEqual([
      { path: 'ingredients[2].staple', code: 'invalidType' },
    ])
  })

  // Matching is by name, so one name or alias must never point at two ingredients.
  // Comparison ignores case, surrounding spaces and repeated spaces.
  it('rejects an alias that another ingredient already uses', () => {
    const book = damaged((b) => {
      at(b.ingredients, 1).aliases = ['  WHOLE   milk ']
    })
    expect(errorsOf(book)).toEqual([
      { path: 'ingredients[1].aliases[0]', code: 'duplicateName' },
    ])
  })

  it('rejects a name that another ingredient uses as an alias', () => {
    const book = damaged((b) => {
      at(b.ingredients, 1).name = '2% Milk'
    })
    expect(errorsOf(book)).toEqual([
      { path: 'ingredients[1].name', code: 'duplicateName' },
    ])
  })
})

describe('validateRecipeBook: recipes', () => {
  it.each(['Plain Rice', 'plain rice', ''])(
    'rejects the recipe id %j',
    (id) => {
      const book = damaged((b) => {
        at(b.recipes, 0).id = id
      })
      expect(errorsOf(book)).toContainEqual({
        path: 'recipes[0].id',
        code: 'invalidId',
      })
    },
  )

  it('rejects a duplicate recipe id', () => {
    const book = damaged((b) => {
      at(b.recipes, 1).id = 'plain-rice'
    })
    expect(errorsOf(book)).toEqual([
      { path: 'recipes[1].id', code: 'duplicateId' },
    ])
  })

  it('rejects a blank recipe name', () => {
    const book = damaged((b) => {
      at(b.recipes, 0).name = ' '
    })
    expect(errorsOf(book)).toEqual([{ path: 'recipes[0].name', code: 'empty' }])
  })

  // Servings: a whole number of at least 1.
  it.each([
    [0, 'notPositive'],
    [-2, 'notPositive'],
    [1.5, 'notWhole'],
  ])('rejects servings of %j', (servings, code) => {
    const book = damaged((b) => {
      at(b.recipes, 0).servings = servings
    })
    expect(errorsOf(book)).toEqual([{ path: 'recipes[0].servings', code }])
  })

  it.each(['2', null, Number.NaN])(
    'rejects servings that are %j',
    (servings) => {
      const book = damaged((b) => {
        poke(at(b.recipes, 0), 'servings', servings)
      })
      expect(errorsOf(book)).toEqual([
        { path: 'recipes[0].servings', code: 'invalidType' },
      ])
    },
  )

  it('rejects a recipe with no ingredients', () => {
    const book = damaged((b) => {
      at(b.recipes, 0).ingredients = []
    })
    expect(errorsOf(book)).toEqual([
      { path: 'recipes[0].ingredients', code: 'empty' },
    ])
  })

  it('rejects a recipe with no steps, and a blank step', () => {
    const noSteps = damaged((b) => {
      at(b.recipes, 0).steps = []
    })
    expect(errorsOf(noSteps)).toEqual([
      { path: 'recipes[0].steps', code: 'empty' },
    ])

    const blankStep = damaged((b) => {
      at(b.recipes, 0).steps = ['Rinse the rice.', '']
    })
    expect(errorsOf(blankStep)).toEqual([
      { path: 'recipes[0].steps[1]', code: 'empty' },
    ])
  })

  it('rejects equipment that is not in the known list', () => {
    const book = damaged((b) => {
      poke(at(b.recipes, 0), 'equipment', ['stovetop', 'grill'])
    })
    expect(errorsOf(book)).toEqual([
      { path: 'recipes[0].equipment[1]', code: 'unknownEquipment' },
    ])
  })

  it('rejects equipment that is not a list', () => {
    const book = damaged((b) => {
      poke(at(b.recipes, 0), 'equipment', 'stovetop')
    })
    expect(errorsOf(book)).toEqual([
      { path: 'recipes[0].equipment', code: 'invalidType' },
    ])
  })
})

describe('validateRecipeBook: recipe ingredient lines', () => {
  // The typo case this validator exists for.
  it('rejects an ingredient id that is not in the ingredient list', () => {
    const book = damaged((b) => {
      at(at(b.recipes, 0).ingredients, 0).ingredientId = 'rise'
    })
    expect(errorsOf(book)).toEqual([
      {
        path: 'recipes[0].ingredients[0].ingredientId',
        code: 'unknownIngredient',
      },
    ])
  })

  it('rejects the same ingredient listed twice in one recipe', () => {
    const book = damaged((b) => {
      at(at(b.recipes, 0).ingredients, 1).ingredientId = 'rice'
    })
    expect(errorsOf(book)).toEqual([
      {
        path: 'recipes[0].ingredients[1].ingredientId',
        code: 'duplicateIngredient',
      },
    ])
  })

  it.each([0, -5])('rejects a quantity of %j', (quantity) => {
    const book = damaged((b) => {
      at(at(b.recipes, 0).ingredients, 0).quantity = quantity
    })
    expect(errorsOf(book)).toEqual([
      { path: 'recipes[0].ingredients[0].quantity', code: 'notPositive' },
    ])
  })

  it.each(['200', null, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects a quantity that is %j',
    (quantity) => {
      const book = damaged((b) => {
        poke(at(at(b.recipes, 0).ingredients, 0), 'quantity', quantity)
      })
      expect(errorsOf(book)).toEqual([
        { path: 'recipes[0].ingredients[0].quantity', code: 'invalidType' },
      ])
    },
  )

  it('rejects a unit that is not g, ml or count', () => {
    const book = damaged((b) => {
      poke(at(at(b.recipes, 0).ingredients, 0), 'unit', 'cups')
    })
    expect(errorsOf(book)).toEqual([
      { path: 'recipes[0].ingredients[0].unit', code: 'unknownUnit' },
    ])
  })

  // Counted things (eggs) come in whole numbers; grams and millilitres may be
  // fractional.
  it('rejects a fractional count but accepts fractional grams', () => {
    const fractionalCount = damaged((b) => {
      const line = at(at(b.recipes, 0).ingredients, 0)
      line.unit = 'count'
      line.quantity = 1.5
    })
    expect(errorsOf(fractionalCount)).toEqual([
      { path: 'recipes[0].ingredients[0].quantity', code: 'notWhole' },
    ])

    const fractionalGrams = damaged((b) => {
      at(at(b.recipes, 0).ingredients, 0).quantity = 12.5
    })
    expect(validateRecipeBook(fractionalGrams).ok).toBe(true)
  })
})

describe('validateRecipeBook: reporting', () => {
  // Authors fix everything in one pass, so all problems come back together, in file
  // order: ingredients first, then recipes, each in list order.
  it('reports every problem, in file order', () => {
    const book = damaged((b) => {
      at(b.ingredients, 0).name = ''
      at(b.recipes, 0).servings = 0
      at(at(b.recipes, 1).ingredients, 0).ingredientId = 'nope'
    })
    expect(errorsOf(book)).toEqual([
      { path: 'ingredients[0].name', code: 'empty' },
      { path: 'recipes[0].servings', code: 'notPositive' },
      {
        path: 'recipes[1].ingredients[0].ingredientId',
        code: 'unknownIngredient',
      },
    ])
  })

  // A bad entry inside a list (not an object) is one error at that entry; the
  // validator must not crash trying to read its fields.
  it('rejects list entries that are not objects without crashing', () => {
    const book = damaged((b) => {
      poke(b, 'ingredients', [5, ...b.ingredients])
      poke(b, 'recipes', [null, ...b.recipes])
    })
    const errors = errorsOf(book)
    expect(errors).toContainEqual({
      path: 'ingredients[0]',
      code: 'invalidType',
    })
    expect(errors).toContainEqual({ path: 'recipes[0]', code: 'invalidType' })
  })
})
