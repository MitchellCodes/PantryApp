// The app's view of where recipes come from. UI code and domain/ depend only on this
// file, never on a particular data file or service, so the source can be swapped (for
// example, a recipe API or an AI backend later) and tests can use small custom data.
// (Like a Java interface: BundledRecipeSource is the first implementation.)

import type { RecipeBook } from '../../domain/Recipe'
import type { RecipeBookError } from '../../domain/validateRecipeBook'

export interface RecipeSource {
  // Resolves with every known ingredient and recipe. Rejects with a
  // RecipeDataError when the data is invalid, or with another Error when it cannot be
  // loaded at all.
  load(): Promise<RecipeBook>
}

// Thrown when recipe data fails validation. `errors` lists every problem, so a
// developer can fix the whole file at once.
export class RecipeDataError extends Error {
  readonly errors: RecipeBookError[]

  constructor(errors: RecipeBookError[]) {
    const shown = errors
      .slice(0, 5)
      .map((error) => `${error.path || '(whole file)'}: ${error.code}`)
      .join('; ')
    const more = errors.length > 5 ? `; and ${errors.length - 5} more` : ''
    super(`Recipe data is invalid: ${shown}${more}`)
    this.name = 'RecipeDataError'
    this.errors = errors
  }
}
