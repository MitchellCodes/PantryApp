import { useState } from 'react'
import type { CookedMealPlan, PantryChange } from '../../domain/planCookedMeal'
import type { Recipe } from '../../domain/Recipe'
import { amountText } from './amountText'
import { mealsStrings } from './strings'

interface CookedPreviewProps {
  recipe: Recipe
  plan: CookedMealPlan
  // Ingredient id -> display name, from the recipe book.
  ingredientNames: ReadonlyMap<string, string>
  // True while the changes are being saved: everything is disabled.
  saving: boolean
  // True when the last try saved some changes but not all.
  retryNotice: boolean
  onConfirm: (changes: PantryChange[]) => void
  onCancel: () => void
}

function changeLabel(change: PantryChange): string {
  const { item, used, remaining } = change
  const left =
    remaining === 0
      ? mealsStrings.usedUp
      : mealsStrings.left(amountText(remaining, item.unit))
  return mealsStrings.changeLine(item.name, amountText(used, item.unit), left)
}

// Shows what "I cooked this" would change in the pantry, before anything is saved. The
// user can untick lines; Confirm passes on only the ticked ones.
export function CookedPreview({
  recipe,
  plan,
  ingredientNames,
  saving,
  retryNotice,
  onConfirm,
  onCancel,
}: CookedPreviewProps) {
  // The ids of the items still ticked. Every change starts ticked.
  const [ticked, setTicked] = useState<ReadonlySet<string>>(
    () => new Set(plan.changes.map((c) => c.item.id)),
  )
  const name = (id: string) => ingredientNames.get(id) ?? id
  const selected = plan.changes.filter((c) => ticked.has(c.item.id))

  const notes = plan.skipped.map((skipped) => {
    switch (skipped.reason) {
      case 'notInPantry':
        return mealsStrings.noteNotInPantry(name(skipped.ingredientId))
      case 'unitMismatch':
        return mealsStrings.noteUnitMismatch(name(skipped.ingredientId))
      case 'notEnough': {
        const line = recipe.ingredients.find(
          (l) => l.ingredientId === skipped.ingredientId,
        )
        const short = line
          ? amountText(skipped.shortBy, line.unit)
          : String(skipped.shortBy)
        return mealsStrings.noteNotEnough(name(skipped.ingredientId), short)
      }
    }
  })

  return (
    <div className="cooked-preview">
      <h3>{mealsStrings.previewTitle}</h3>
      {retryNotice && <p>{mealsStrings.retryNotice}</p>}
      {plan.changes.length === 0 ? (
        <p>{mealsStrings.nothingToUpdate}</p>
      ) : (
        <ul className="cooked-preview__changes">
          {plan.changes.map((change) => (
            <li key={change.item.id}>
              <label>
                <input
                  type="checkbox"
                  checked={ticked.has(change.item.id)}
                  disabled={saving}
                  onChange={() => {
                    const next = new Set(ticked)
                    if (next.has(change.item.id)) next.delete(change.item.id)
                    else next.add(change.item.id)
                    setTicked(next)
                  }}
                />
                {changeLabel(change)}
              </label>
            </li>
          ))}
        </ul>
      )}
      {notes.length > 0 && (
        <ul className="cooked-preview__notes">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
      <div className="cooked-preview__buttons">
        {plan.changes.length === 0 ? (
          <button type="button" onClick={onCancel}>
            {mealsStrings.close}
          </button>
        ) : (
          <>
            <button
              type="button"
              disabled={saving || selected.length === 0}
              onClick={() => {
                onConfirm(selected)
              }}
            >
              {mealsStrings.confirm}
            </button>
            <button type="button" disabled={saving} onClick={onCancel}>
              {mealsStrings.cancel}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
