import { describe, expect, it } from 'vitest'
import { matchIngredientId } from '../../domain/matchIngredients'
import type { PantryItem } from '../../domain/PantryItem'
import type { RecipeBook } from '../../domain/Recipe'
import { suggestRecipes } from '../../domain/suggestRecipes'
import { validateRecipeBook } from '../../domain/validateRecipeBook'
import recipeData from './recipes.json'

// Checks the bundled recipe file itself, using the same validator the app will run
// when it loads the file. A typo in a recipe (an unknown ingredient id, a bad unit, a
// duplicate id) fails here, in CI, instead of silently breaking suggestions.
describe('bundled recipes.json', () => {
  // The whole file passes every rule in validateRecipeBook.
  it('passes the recipe validator', () => {
    const result = validateRecipeBook(recipeData)
    expect(result.ok ? [] : result.errors).toEqual([])
  })

  // The plan calls for 30 or more recipes.
  it('has at least 30 recipes', () => {
    expect(recipeData.recipes.length).toBeGreaterThanOrEqual(30)
  })

  // An ingredient no recipe uses is dead weight, usually a leftover from an edit.
  it('has no ingredient that no recipe uses', () => {
    const used = new Set(
      recipeData.recipes.flatMap((recipe) =>
        recipe.ingredients.map((line) => line.ingredientId),
      ),
    )
    const unused = recipeData.ingredients
      .map((ingredient) => ingredient.id)
      .filter((id) => !used.has(id))
    expect(unused).toEqual([])
  })

  // Every name and alias must lead back to its own ingredient. This catches two
  // ingredients that only collide once simple plurals are ignored (for example "peas"
  // and "pea" listed on different ingredients), which the validator cannot see.
  it('has names and aliases that each match their own ingredient', () => {
    const wrong: string[] = []
    for (const ingredient of recipeData.ingredients) {
      for (const text of [ingredient.name, ...ingredient.aliases]) {
        const found = matchIngredientId(text, recipeData.ingredients)
        if (found !== ingredient.id) wrong.push(`${text} -> ${found}`)
      }
    }
    expect(wrong).toEqual([])
  })

  // End to end with the real data: a pantry with eggs, cheese, milk and spinach that
  // expires tomorrow, and only a microwave, should put the mug omelette first (all of
  // its ingredients on hand, one of them expiring) and offer nothing that needs
  // other equipment.
  it('suggests the microwave mug omelette first for a matching pantry', () => {
    const pantry = (
      name: string,
      quantity: number,
      unit: PantryItem['unit'],
      expiryDate: string | null,
    ): PantryItem => ({
      id: name,
      name,
      category: '',
      quantity,
      unit,
      location: 'fridge',
      expiryDate,
      addedDate: '2026-12-10',
    })
    const suggestions = suggestRecipes(
      recipeData as RecipeBook,
      [
        pantry('Eggs', 6, 'count', '2026-12-20'),
        pantry('Cheddar cheese', 200, 'g', '2026-12-30'),
        pantry('Whole milk', 500, 'ml', '2026-12-18'),
        pantry('Baby spinach', 100, 'g', '2026-12-14'),
      ],
      { today: '2026-12-13', availableEquipment: ['microwave'] },
    )

    expect(suggestions[0]?.recipe.id).toBe('microwave-mug-omelette')
    expect(suggestions[0]?.coverage).toBe(1)
    expect(
      suggestions.every((s) =>
        s.recipe.equipment.every((e) => e === 'microwave'),
      ),
    ).toBe(true)
  })

  // The matcher's equipment filter needs variety to be worth having: some recipes
  // that need no equipment, and some for each piece of equipment.
  it('covers no-equipment recipes and every kind of equipment', () => {
    const noEquipment = recipeData.recipes.filter(
      (recipe) => recipe.equipment.length === 0,
    )
    expect(noEquipment.length).toBeGreaterThanOrEqual(3)

    const equipmentUsed = new Set(
      recipeData.recipes.flatMap((recipe) => recipe.equipment),
    )
    expect([...equipmentUsed].sort()).toEqual([
      'air-fryer',
      'kettle',
      'microwave',
      'oven',
      'rice-cooker',
      'slow-cooker',
      'stovetop',
      'toaster',
    ])
  })
})
