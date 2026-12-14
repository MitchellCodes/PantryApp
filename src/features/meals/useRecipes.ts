import { useContext } from 'react'
import { RecipeContext, type RecipeState } from './RecipeContext'

// Components call useRecipes() to read the recipe book and whether it has loaded.
export function useRecipes(): RecipeState {
  const value = useContext(RecipeContext)
  if (value === null) {
    throw new Error('useRecipes must be used inside a RecipeProvider')
  }
  return value
}
