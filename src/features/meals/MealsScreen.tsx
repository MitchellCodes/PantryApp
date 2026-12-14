import { useMemo, useState } from 'react'
import {
  planCookedMeal,
  type CookedMealPlan,
  type PantryChange,
} from '../../domain/planCookedMeal'
import { suggestRecipes } from '../../domain/suggestRecipes'
import { pantryStrings } from '../pantry/strings'
import { todayIso } from '../pantry/todayIso'
import { usePantry } from '../pantry/usePantry'
import { applyCookedChanges } from './applyCookedChanges'
import { EquipmentPicker } from './EquipmentPicker'
import { RecipeCard } from './RecipeCard'
import { mealsStrings } from './strings'
import { useEquipment } from './useEquipment'
import { useRecipes } from './useRecipes'
import './meals.css'

// How many recipe cards show at first, and how many each "Show more" adds.
const PAGE_SIZE = 10

// The "I cooked this" preview that is open, for one recipe.
interface CookedPreviewState {
  recipeId: string
  plan: CookedMealPlan
  retryNotice: boolean
  saving: boolean
}

// What happened the last time changes were saved, shown above the list.
type CookedResult =
  | { kind: 'saved' }
  | { kind: 'partial'; failedNames: string[] }
  | { kind: 'failed' }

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
  const [preview, setPreview] = useState<CookedPreviewState | null>(null)
  const [result, setResult] = useState<CookedResult | null>(null)
  // Whether the last save kept some changes but not all, so the next preview can warn
  // that its amounts already include them. Used once, by the next preview.
  const [lastWasPartial, setLastWasPartial] = useState(false)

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

  function startCooking(recipeId: string) {
    const recipe = book?.recipes.find((r) => r.id === recipeId)
    if (book === null || items === null || recipe === undefined) return
    setResult(null)
    setPreview({
      recipeId,
      plan: planCookedMeal(book, recipe, items, today),
      retryNotice: lastWasPartial,
      saving: false,
    })
    setLastWasPartial(false)
  }

  async function confirmCooking(changes: PantryChange[]) {
    if (preview !== null) setPreview({ ...preview, saving: true })
    const { saved, failed } = await applyCookedChanges(pantry, changes)
    // Confirm closes the card whatever happened; the result is shown above the list.
    setPreview(null)
    setOpenId(null)
    setLastWasPartial(saved.length > 0 && failed.length > 0)
    if (failed.length === 0) setResult({ kind: 'saved' })
    else if (saved.length === 0) setResult({ kind: 'failed' })
    else
      setResult({
        kind: 'partial',
        failedNames: failed.map((c) => c.item.name),
      })
  }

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
          {result?.kind === 'saved' && (
            <p role="status">{mealsStrings.savedAll}</p>
          )}
          {result?.kind === 'partial' && (
            <p role="alert">{mealsStrings.savedSome(result.failedNames)}</p>
          )}
          {result?.kind === 'failed' && (
            <p role="alert">{mealsStrings.savedNone}</p>
          )}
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
                  // Closing a card (or opening another) drops any open preview.
                  setPreview(null)
                }}
                cooked={{
                  preview:
                    preview?.recipeId === suggestion.recipe.id ? preview : null,
                  onStart: () => {
                    startCooking(suggestion.recipe.id)
                  },
                  onConfirm: (changes) => {
                    void confirmCooking(changes)
                  },
                  onCancel: () => {
                    setPreview(null)
                  },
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
