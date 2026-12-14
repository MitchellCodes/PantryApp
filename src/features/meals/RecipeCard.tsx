import type { RecipeSuggestion } from '../../domain/suggestRecipes'
import { mealsStrings } from './strings'

interface RecipeCardProps {
  suggestion: RecipeSuggestion
  // Ingredient id -> display name, from the recipe book.
  ingredientNames: ReadonlyMap<string, string>
}

function expiryText(daysLeft: number): string {
  if (daysLeft === 0) return mealsStrings.expiresToday
  if (daysLeft === 1) return mealsStrings.expiresTomorrow
  return mealsStrings.expiresIn(daysLeft)
}

// One recipe in the ranked list: its name, how much of it the pantry covers, what is
// missing and which expiring items it would use up.
export function RecipeCard({ suggestion, ingredientNames }: RecipeCardProps) {
  const name = (id: string) => ingredientNames.get(id) ?? id
  const total = suggestion.have.length + suggestion.missing.length

  const missing = suggestion.missing.map((id) =>
    suggestion.short.includes(id)
      ? `${name(id)} (${mealsStrings.notEnough})`
      : name(id),
  )
  const usesUp = suggestion.expiringUsed.map(
    (use) => `${use.item.name} (${expiryText(use.daysLeft)})`,
  )

  return (
    <li className="recipe-card">
      <h2>{suggestion.recipe.name}</h2>
      <p>{mealsStrings.haveCount(suggestion.have.length, total)}</p>
      {missing.length > 0 && <p>{mealsStrings.missing(missing)}</p>}
      {usesUp.length > 0 && (
        <p className="recipe-card__expiring">{mealsStrings.usesUp(usesUp)}</p>
      )}
    </li>
  )
}
