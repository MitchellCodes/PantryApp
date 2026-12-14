import type { CookedMealPlan, PantryChange } from '../../domain/planCookedMeal'
import type { RecipeSuggestion } from '../../domain/suggestRecipes'
import { amountText } from './amountText'
import { CookedPreview } from './CookedPreview'
import { mealsStrings } from './strings'

interface RecipeCardProps {
  suggestion: RecipeSuggestion
  // Ingredient id -> display name, from the recipe book.
  ingredientNames: ReadonlyMap<string, string>
  // Whether the details are showing, and how to flip that. The screen owns this so
  // that only one card is open at a time.
  open: boolean
  onToggle: () => void
  // "I cooked this": the preview being shown for this card (null = none), and what
  // pressing its buttons does. The screen owns all of it.
  cooked?: {
    preview: {
      plan: CookedMealPlan
      retryNotice: boolean
      saving: boolean
    } | null
    onStart: () => void
    onConfirm: (changes: PantryChange[]) => void
    onCancel: () => void
  }
}

function expiryText(daysLeft: number): string {
  if (daysLeft === 0) return mealsStrings.expiresToday
  if (daysLeft === 1) return mealsStrings.expiresTomorrow
  return mealsStrings.expiresIn(daysLeft)
}

// One recipe in the ranked list: its name, how much of it the pantry covers, what is
// missing and which expiring items it would use up.
export function RecipeCard({
  suggestion,
  ingredientNames,
  open,
  onToggle,
  cooked,
}: RecipeCardProps) {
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
    // The whole card opens and closes on a click, for mouse and touch users. The
    // button inside is what keyboard and screen-reader users use, so a click on the
    // button is left to its own handler (otherwise it would toggle twice), and a click
    // inside the opened details does not close it (so text can be selected).
    <li
      className="recipe-card"
      onClick={(event) => {
        const target = event.target as HTMLElement
        if (target.closest('button') !== null) return
        if (target.closest('.recipe-card__details') !== null) return
        onToggle()
      }}
    >
      <h2>{suggestion.recipe.name}</h2>
      <p>{mealsStrings.haveCount(suggestion.have.length, total)}</p>
      {missing.length > 0 && <p>{mealsStrings.missing(missing)}</p>}
      {usesUp.length > 0 && (
        <p className="recipe-card__expiring">{mealsStrings.usesUp(usesUp)}</p>
      )}
      <button
        type="button"
        className="recipe-card__toggle"
        aria-expanded={open}
        onClick={onToggle}
      >
        {open ? mealsStrings.hideSteps : mealsStrings.showSteps}
      </button>
      {open && (
        <div className="recipe-card__details">
          <p>{mealsStrings.serves(suggestion.recipe.servings)}</p>
          <p>
            {suggestion.recipe.equipment.length === 0
              ? mealsStrings.noEquipment
              : mealsStrings.needs(
                  suggestion.recipe.equipment.map(
                    (e) => mealsStrings.equipmentLabels[e],
                  ),
                )}
          </p>
          <ul aria-label={mealsStrings.ingredientsList}>
            {suggestion.recipe.ingredients.map((line) => (
              <li key={line.ingredientId}>
                {name(line.ingredientId)}:{' '}
                {amountText(line.quantity, line.unit)}
              </li>
            ))}
          </ul>
          <ol aria-label={mealsStrings.stepsList}>
            {suggestion.recipe.steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
          {cooked !== undefined && cooked.preview === null && (
            <button type="button" onClick={cooked.onStart}>
              {mealsStrings.cookedButton}
            </button>
          )}
          {cooked?.preview != null && (
            <CookedPreview
              recipe={suggestion.recipe}
              plan={cooked.preview.plan}
              ingredientNames={ingredientNames}
              saving={cooked.preview.saving}
              retryNotice={cooked.preview.retryNotice}
              onConfirm={cooked.onConfirm}
              onCancel={cooked.onCancel}
            />
          )}
        </div>
      )}
    </li>
  )
}
