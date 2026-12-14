import { createContext } from 'react'
import type { RecipeBook } from '../../domain/Recipe'

// What loading the recipes is doing right now. Checking `status` tells the compiler
// which other fields exist (like a Java sealed interface).
export type RecipeState =
  | { status: 'loading' }
  | { status: 'ready'; book: RecipeBook }
  | { status: 'error'; error: Error } // the recipes could not be loaded or were invalid

// A React "context" is a value any component below the provider can read without
// passing it through props. It is null until RecipeProvider supplies one.
export const RecipeContext = createContext<RecipeState | null>(null)
