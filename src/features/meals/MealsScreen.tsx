import { useMemo, useState } from 'react'
import { suggestRecipes } from '../../domain/suggestRecipes'
import { pantryStrings } from '../pantry/strings'
import { todayIso } from '../pantry/todayIso'
import { usePantry } from '../pantry/usePantry'
import { EquipmentPicker } from './EquipmentPicker'
import { RecipeCard } from './RecipeCard'
import { mealsStrings } from './strings'
import { useEquipment } from './useEquipment'
import { useRecipes } from './useRecipes'
import './meals.css'

// How many recipe cards show at first, and how many each "Show more" adds.
const PAGE_SIZE = 10

interface MealsScreenProps {
  // Supplies today's date; tests pass a fixed one.
  getToday?: () => string
}

export function MealsScreen({ getToday = todayIso }: MealsScreenProps) {
  const pantry = usePantry()
  const recipes = useRecipes()
  const { equipment, hasSavedChoice, toggle } = useEquipment()
  const [shown, setShown] = useState(PAGE_SIZE)
  // The recipe whose details are open, if any. Opening one closes the others.
  const [openId, setOpenId] = useState<string | null>(null)

  const today = getToday()
  const book = recipes.status === 'ready' ? recipes.book : null
  const items = pantry.status === 'ready' ? pantry.items : null

  const suggestions = useMemo(
    () =>
      book !== null && items !== null
        ? suggestRecipes(book, items, {
            today,
            availableEquipment: equipment,
          })
        : [],
    [book, items, today, equipment],
  )
  const ingredientNames = useMemo(
    () => new Map((book?.ingredients ?? []).map((i) => [i.id, i.name])),
    [book],
  )

  return (
    <section className="meals">
      <h1>{mealsStrings.title}</h1>
      {pantry.status === 'error' && (
        <p role="alert">{pantryStrings.loadError}</p>
      )}
      {recipes.status === 'error' && (
        <p role="alert">{mealsStrings.recipesLoadError}</p>
      )}
      {(pantry.status === 'loading' || recipes.status === 'loading') &&
        pantry.status !== 'error' &&
        recipes.status !== 'error' && <p>{mealsStrings.loading}</p>}
      {book !== null && items !== null && (
        <>
          <EquipmentPicker
            equipment={equipment}
            onToggle={toggle}
            startOpen={!hasSavedChoice}
          />
          <p>{mealsStrings.matchCount(suggestions.length)}</p>
          <ul className="meals__list" aria-label={mealsStrings.recipesList}>
            {suggestions.slice(0, shown).map((suggestion) => (
              <RecipeCard
                key={suggestion.recipe.id}
                suggestion={suggestion}
                ingredientNames={ingredientNames}
                open={openId === suggestion.recipe.id}
                onToggle={() => {
                  setOpenId(
                    openId === suggestion.recipe.id
                      ? null
                      : suggestion.recipe.id,
                  )
                }}
              />
            ))}
          </ul>
          {suggestions.length > shown && (
            <button
              type="button"
              onClick={() => {
                setShown(shown + PAGE_SIZE)
              }}
            >
              {mealsStrings.showMore}
            </button>
          )}
        </>
      )}
    </section>
  )
}
