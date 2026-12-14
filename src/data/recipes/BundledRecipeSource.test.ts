import { describe, expect, it } from 'vitest'
import { BundledRecipeSource } from './BundledRecipeSource'
import { RecipeDataError } from './RecipeSource'

// A tiny valid book, so these tests do not depend on the real recipes.
const SMALL_BOOK = {
  ingredients: [{ id: 'rice', name: 'Rice', aliases: [], staple: false }],
  recipes: [
    {
      id: 'plain-rice',
      name: 'Plain rice',
      servings: 1,
      ingredients: [{ ingredientId: 'rice', quantity: 100, unit: 'g' }],
      equipment: ['stovetop'],
      steps: ['Cook the rice.'],
    },
  ],
}

describe('BundledRecipeSource', () => {
  // With no argument it serves the real bundled file, which must be valid.
  it('loads the bundled recipes by default', async () => {
    const book = await new BundledRecipeSource().load()
    expect(book.recipes.length).toBeGreaterThanOrEqual(30)
    expect(book.ingredients.length).toBeGreaterThan(0)
  })

  // Given its own data, it serves exactly that.
  it('loads custom valid data unchanged', async () => {
    await expect(new BundledRecipeSource(SMALL_BOOK).load()).resolves.toEqual(
      SMALL_BOOK,
    )
  })

  // Invalid data rejects with a RecipeDataError that lists the problems, with the
  // location in the message so the bad entry is easy to find.
  it('rejects invalid data with a RecipeDataError listing the problems', async () => {
    const bad = {
      ...SMALL_BOOK,
      recipes: [{ ...SMALL_BOOK.recipes[0], servings: 0 }],
    }

    const error: unknown = await new BundledRecipeSource(bad).load().then(
      () => null,
      (e: unknown) => e,
    )

    expect(error).toBeInstanceOf(RecipeDataError)
    const dataError = error as RecipeDataError
    expect(dataError.errors).toEqual([
      { path: 'recipes[0].servings', code: 'notPositive' },
    ])
    expect(dataError.message).toContain('recipes[0].servings')
  })

  // A long list of problems is shortened in the message but kept in full on the
  // error object.
  it('shortens a long message but keeps every error', async () => {
    const bad = {
      ingredients: [],
      recipes: Array.from({ length: 8 }, () => 'not a recipe'),
    }
    const error: unknown = await new BundledRecipeSource(bad).load().then(
      () => null,
      (e: unknown) => e,
    )

    const dataError = error as RecipeDataError
    expect(dataError.errors).toHaveLength(8)
    expect(dataError.message).toContain('and 3 more')
  })

  // Not an object at all: one error for the whole file, shown as "(whole file)".
  it('reports a non-object file as a whole-file error', async () => {
    const error: unknown = await new BundledRecipeSource('oops').load().then(
      () => null,
      (e: unknown) => e,
    )
    expect((error as RecipeDataError).message).toContain('(whole file)')
  })
})
