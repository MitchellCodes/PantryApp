import type { RecipeBook } from '../../domain/Recipe'
import { validateRecipeBook } from '../../domain/validateRecipeBook'
import recipeData from './recipes.json'
import { RecipeDataError, type RecipeSource } from './RecipeSource'

// Serves the recipes that ship inside the app (recipes.json, included in the build).
// The data is validated every time it is loaded, so a mistake in the file shows up
// as a clear error instead of silently breaking suggestions.
export class BundledRecipeSource implements RecipeSource {
  private readonly data: unknown

  // Tests pass their own (small) data; the real app uses the bundled file.
  constructor(data: unknown = recipeData) {
    this.data = data
  }

  load(): Promise<RecipeBook> {
    const result = validateRecipeBook(this.data)
    if (!result.ok) {
      return Promise.reject(new RecipeDataError(result.errors))
    }
    return Promise.resolve(result.book)
  }
}
