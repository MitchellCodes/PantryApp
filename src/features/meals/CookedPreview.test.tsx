// Tests for CookedPreview, written BEFORE the implementation and waiting for the
// developer's approval.
//
// CookedPreview shows what "I cooked this" would change in the pantry, before anything
// is saved. It is a plain component: it gets the plan and callbacks and does not touch
// the pantry itself.
//
// What it shows:
//   - One checkbox per planned change, ticked at first, labelled
//       "Rice: use 200 g (300 g left)"
//       "Eggs: use 2 (used up, will be removed)"     (a count has no unit word)
//     (the item's own pantry name, the amount used and what is left).
//   - A note for each ingredient that could not be handled, using the recipe book's name:
//       "Milk: not in your pantry, so nothing was changed."
//       "Milk: your pantry measures it in a different unit, so it was left alone."
//       "Rice: you were 50 g short. Everything you had is used up."
//   - "Confirm" (calls onConfirm with only the ticked changes; disabled when none are
//     ticked) and "Cancel" (calls onCancel).
//   - When there are no changes at all: "There is nothing in your pantry to update for
//     this recipe." and just a "Close" button (calls onCancel).
//   - While `saving` is true both buttons and all checkboxes are disabled.
//   - When `retryNotice` is true (the last try saved some changes but not all), a note
//     at the top: "Some changes from your last try were already saved, so these amounts
//     start from your pantry as it is now." Not shown otherwise.
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { PantryItem } from '../../domain/PantryItem'
import type { CookedMealPlan, PantryChange } from '../../domain/planCookedMeal'
import type { Recipe } from '../../domain/Recipe'
import { CookedPreview } from './CookedPreview'

const RECIPE: Recipe = {
  id: 'dish',
  name: 'Dish',
  servings: 2,
  ingredients: [
    { ingredientId: 'rice', quantity: 200, unit: 'g' },
    { ingredientId: 'egg', quantity: 2, unit: 'count' },
    { ingredientId: 'milk', quantity: 100, unit: 'ml' },
  ],
  equipment: [],
  steps: ['Cook it.'],
}

const NAMES = new Map([
  ['rice', 'Rice'],
  ['egg', 'Egg'],
  ['milk', 'Milk'],
])

function pantryItem(
  id: string,
  name: string,
  quantity: number,
  unit: PantryItem['unit'],
): PantryItem {
  return {
    id,
    name,
    category: '',
    quantity,
    unit,
    location: 'pantry',
    expiryDate: null,
    addedDate: '2026-12-01',
  }
}

const RICE_CHANGE: PantryChange = {
  ingredientId: 'rice',
  item: pantryItem('r1', 'Rice', 500, 'g'),
  used: 200,
  remaining: 300,
}
const EGG_CHANGE: PantryChange = {
  ingredientId: 'egg',
  item: pantryItem('e1', 'Eggs', 2, 'count'),
  used: 2,
  remaining: 0,
}

function renderPreview(
  plan: CookedMealPlan,
  extra: { saving?: boolean; retryNotice?: boolean } = {},
) {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()
  const user = userEvent.setup()
  render(
    <CookedPreview
      recipe={RECIPE}
      plan={plan}
      ingredientNames={NAMES}
      saving={extra.saving ?? false}
      retryNotice={extra.retryNotice ?? false}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  )
  return { user, onConfirm, onCancel }
}

const TWO_CHANGES: CookedMealPlan = {
  changes: [RICE_CHANGE, EGG_CHANGE],
  skipped: [],
}

describe('CookedPreview: the changes', () => {
  it('shows one ticked checkbox per change, saying what will happen', () => {
    renderPreview(TWO_CHANGES)
    expect(
      screen.getByRole('checkbox', { name: 'Rice: use 200 g (300 g left)' }),
    ).toBeChecked()
    expect(
      screen.getByRole('checkbox', {
        name: 'Eggs: use 2 (used up, will be removed)',
      }),
    ).toBeChecked()
  })

  it('shows what is left with its unit for a counted item', () => {
    renderPreview({
      changes: [
        {
          ingredientId: 'egg',
          item: pantryItem('e1', 'Eggs', 6, 'count'),
          used: 2,
          remaining: 4,
        },
      ],
      skipped: [],
    })
    expect(
      screen.getByRole('checkbox', { name: 'Eggs: use 2 (4 left)' }),
    ).toBeInTheDocument()
  })

  it('shows a used-up item measured in a unit', () => {
    renderPreview({
      changes: [
        {
          ingredientId: 'milk',
          item: pantryItem('m1', 'Milk', 400, 'ml'),
          used: 400,
          remaining: 0,
        },
      ],
      skipped: [],
    })
    expect(
      screen.getByRole('checkbox', {
        name: 'Milk: use 400 ml (used up, will be removed)',
      }),
    ).toBeInTheDocument()
  })
})

describe('CookedPreview: notes about what could not be handled', () => {
  it('says an ingredient is not in the pantry', () => {
    renderPreview({
      changes: [RICE_CHANGE],
      skipped: [{ ingredientId: 'milk', reason: 'notInPantry' }],
    })
    expect(
      screen.getByText('Milk: not in your pantry, so nothing was changed.'),
    ).toBeInTheDocument()
  })

  it('says a unit mismatch was left alone', () => {
    renderPreview({
      changes: [RICE_CHANGE],
      skipped: [{ ingredientId: 'milk', reason: 'unitMismatch' }],
    })
    expect(
      screen.getByText(
        'Milk: your pantry measures it in a different unit, so it was left alone.',
      ),
    ).toBeInTheDocument()
  })

  // The unit comes from the recipe's own line for the ingredient.
  it('says how much was short, with the recipe unit', () => {
    renderPreview({
      changes: [RICE_CHANGE],
      skipped: [{ ingredientId: 'rice', reason: 'notEnough', shortBy: 50 }],
    })
    expect(
      screen.getByText(
        'Rice: you were 50 g short. Everything you had is used up.',
      ),
    ).toBeInTheDocument()
  })

  it('shows no notes when nothing was skipped', () => {
    renderPreview(TWO_CHANGES)
    expect(screen.queryByText(/not in your pantry/)).toBeNull()
    expect(screen.queryByText(/different unit/)).toBeNull()
    expect(screen.queryByText(/short/)).toBeNull()
  })
})

describe('CookedPreview: buttons', () => {
  it('confirms every change when none were unticked', async () => {
    const { user, onConfirm } = renderPreview(TWO_CHANGES)
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(onConfirm).toHaveBeenCalledWith([RICE_CHANGE, EGG_CHANGE])
  })

  // The point of the preview: an unticked line is left alone.
  it('confirms only the changes that are still ticked', async () => {
    const { user, onConfirm } = renderPreview(TWO_CHANGES)
    await user.click(
      screen.getByRole('checkbox', {
        name: 'Eggs: use 2 (used up, will be removed)',
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(onConfirm).toHaveBeenCalledWith([RICE_CHANGE])
  })

  it('ticks a line again after it was unticked', async () => {
    const { user, onConfirm } = renderPreview(TWO_CHANGES)
    const eggs = screen.getByRole('checkbox', {
      name: 'Eggs: use 2 (used up, will be removed)',
    })
    await user.click(eggs)
    await user.click(eggs)
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    expect(onConfirm).toHaveBeenCalledWith([RICE_CHANGE, EGG_CHANGE])
  })

  it('disables Confirm when nothing is ticked', async () => {
    const { user } = renderPreview({ changes: [RICE_CHANGE], skipped: [] })
    await user.click(screen.getByRole('checkbox', { name: /Rice/ }))
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled()
  })

  it('calls onCancel from Cancel and never onConfirm', async () => {
    const { user, onConfirm, onCancel } = renderPreview(TWO_CHANGES)
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('disables everything while saving', () => {
    renderPreview(TWO_CHANGES, { saving: true })
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    for (const box of screen.getAllByRole('checkbox'))
      expect(box).toBeDisabled()
  })
})

describe('CookedPreview: nothing to change', () => {
  const EMPTY: CookedMealPlan = {
    changes: [],
    skipped: [{ ingredientId: 'rice', reason: 'notInPantry' }],
  }

  it('explains there is nothing to update and offers only Close', async () => {
    const { user, onCancel } = renderPreview(EMPTY)
    expect(
      screen.getByText(
        'There is nothing in your pantry to update for this recipe.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull()
    expect(screen.queryByRole('checkbox')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it('still lists the notes', () => {
    renderPreview(EMPTY)
    expect(
      screen.getByText('Rice: not in your pantry, so nothing was changed.'),
    ).toBeInTheDocument()
  })
})

describe('CookedPreview: retry notice', () => {
  const NOTICE =
    'Some changes from your last try were already saved, so these amounts start from your pantry as it is now.'

  it('warns after a partly saved try', () => {
    renderPreview(TWO_CHANGES, { retryNotice: true })
    expect(screen.getByText(NOTICE)).toBeInTheDocument()
  })

  it('shows no warning otherwise', () => {
    renderPreview(TWO_CHANGES)
    expect(screen.queryByText(NOTICE)).toBeNull()
  })

  // The warning matters even when there is nothing left to change.
  it('still shows the warning when nothing is left to update', () => {
    renderPreview({ changes: [], skipped: [] }, { retryNotice: true })
    expect(screen.getByText(NOTICE)).toBeInTheDocument()
  })
})
