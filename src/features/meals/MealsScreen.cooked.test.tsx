// Tests for the "I cooked this" flow on the Meals screen, written BEFORE the
// implementation and waiting for the developer's approval.
//
// The flow: open a recipe card, press "I cooked this", see the preview (CookedPreview),
// untick anything, press Confirm. The changes are then saved through the pantry's
// update and remove calls. These tests use a real PantryProvider with an in-memory
// repository and look at the repository afterwards to see what was really saved.
//
// Confirm saves the ticked changes and then CLOSES the card. The result is shown in a
// message above the recipe list (outside any card, since the card is closed by then),
// until the next preview is opened. Cancel only closes the preview; the card stays open.
//
// Messages after Confirm (role "status" for success, "alert" for trouble):
//   all saved:     "Pantry updated."
//   some failed:   "Some changes could not be saved: Eggs. The rest were saved."
//   all failed:    "Could not save the changes. Check your connection and try again."
// The "I cooked this" button is only in an opened card, and stays available after a
// result (pressing it again plans from the pantry as it is then, so a retry never
// applies a change twice).
//
// Because a retry after a PARTLY saved try plans from the changed pantry, the preview
// then starts with a warning: "Some changes from your last try were already saved, so
// these amounts start from your pantry as it is now." It is not shown after a try
// where nothing was saved, nor after a fully successful one (cooking again), and it
// goes away when the card is closed. Closing a card also drops any open preview.
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { InMemoryPantryRepository } from '../../data/pantry/InMemoryPantryRepository'
import type { RecipeSource } from '../../data/recipes/RecipeSource'
import type { PantryItem } from '../../domain/PantryItem'
import type { RecipeBook } from '../../domain/Recipe'
import { PantryProvider } from '../pantry/PantryProvider'
import { EquipmentProvider } from './EquipmentProvider'
import { MealsScreen } from './MealsScreen'
import { RecipeProvider } from './RecipeProvider'

const BOOK: RecipeBook = {
  ingredients: [
    { id: 'rice', name: 'Rice', aliases: [], staple: false },
    { id: 'egg', name: 'Egg', aliases: [], staple: false },
    { id: 'salt', name: 'Salt', aliases: [], staple: true },
  ],
  recipes: [
    {
      id: 'egg-fried-rice',
      name: 'Egg fried rice',
      servings: 2,
      ingredients: [
        { ingredientId: 'rice', quantity: 200, unit: 'g' },
        { ingredientId: 'egg', quantity: 2, unit: 'count' },
        { ingredientId: 'salt', quantity: 5, unit: 'g' },
      ],
      equipment: [],
      steps: ['Cook it.'],
    },
  ],
}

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

const RETRY_NOTICE =
  'Some changes from your last try were already saved, so these amounts start from your pantry as it is now.'

const RICE = pantryItem('r1', 'Rice', 500, 'g')
const EGGS = pantryItem('e1', 'Eggs', 2, 'count')

// A repository whose update or remove fails for chosen item ids.
class FlakyRepository extends InMemoryPantryRepository {
  failIds: string[] = []
  override update(item: PantryItem): Promise<void> {
    return this.failIds.includes(item.id)
      ? Promise.reject(new Error('offline'))
      : super.update(item)
  }
  override remove(id: string): Promise<void> {
    return this.failIds.includes(id)
      ? Promise.reject(new Error('offline'))
      : super.remove(id)
  }
}

// What the repository holds right now.
function pantryNow(
  repository: InMemoryPantryRepository,
): Promise<PantryItem[]> {
  return new Promise((resolve) => {
    const stop = repository.subscribe(
      (items) => {
        stop()
        resolve(items)
      },
      () => {},
    )
  })
}

async function openCooked(items: PantryItem[]) {
  const repository = new FlakyRepository(items)
  const source: RecipeSource = { load: () => Promise.resolve(BOOK) }
  const user = userEvent.setup()
  render(
    <PantryProvider repository={repository}>
      <RecipeProvider source={source}>
        <EquipmentProvider store={{ load: () => null, save: () => {} }}>
          <MealsScreen getToday={() => '2026-12-13'} />
        </EquipmentProvider>
      </RecipeProvider>
    </PantryProvider>,
  )
  await user.click(
    await screen.findByRole('heading', { name: 'Egg fried rice' }),
  )
  return { user, repository }
}

describe('I cooked this: opening the preview', () => {
  it('has no "I cooked this" button until the card is opened', async () => {
    const repository = new FlakyRepository([RICE, EGGS])
    const source: RecipeSource = { load: () => Promise.resolve(BOOK) }
    render(
      <PantryProvider repository={repository}>
        <RecipeProvider source={source}>
          <EquipmentProvider store={{ load: () => null, save: () => {} }}>
            <MealsScreen getToday={() => '2026-12-13'} />
          </EquipmentProvider>
        </RecipeProvider>
      </PantryProvider>,
    )
    await screen.findByRole('heading', { name: 'Egg fried rice' })
    expect(screen.queryByRole('button', { name: 'I cooked this' })).toBeNull()
  })

  it('shows the planned changes when the button is pressed', async () => {
    const { user } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))

    expect(
      screen.getByRole('checkbox', { name: 'Rice: use 200 g (300 g left)' }),
    ).toBeChecked()
    expect(
      screen.getByRole('checkbox', {
        name: 'Eggs: use 2 (used up, will be removed)',
      }),
    ).toBeChecked()
  })

  // Nothing is saved just by opening the preview.
  it('changes nothing in the pantry until Confirm', async () => {
    const { user, repository } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    expect(await pantryNow(repository)).toEqual([RICE, EGGS])
  })

  it('closes the preview and changes nothing on Cancel', async () => {
    const { user, repository } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'I cooked this' }),
    ).toBeInTheDocument()
    expect(await pantryNow(repository)).toEqual([RICE, EGGS])
  })

  // Clicking inside the preview must not close the card (it is inside the details).
  it('keeps the card open while the preview is used', async () => {
    const { user } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(
      screen.getByRole('checkbox', { name: 'Rice: use 200 g (300 g left)' }),
    )
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument()
  })
})

describe('I cooked this: confirming', () => {
  it('lowers a quantity, removes a used-up item and says so', async () => {
    const { user, repository } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Pantry updated.',
    )
    expect(await pantryNow(repository)).toEqual([{ ...RICE, quantity: 300 }])
    expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull()
  })

  it('leaves an unticked line alone', async () => {
    const { user, repository } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(
      screen.getByRole('checkbox', {
        name: 'Eggs: use 2 (used up, will be removed)',
      }),
    )
    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    await screen.findByRole('status')
    expect(await pantryNow(repository)).toEqual([
      { ...RICE, quantity: 300 },
      EGGS,
    ])
  })

  // After the pantry changes, the recipe is re-ranked from the new pantry: with the
  // eggs gone, only half of the recipe is on hand.
  it('updates the card from the new pantry', async () => {
    const { user } = await openCooked([RICE, EGGS])
    const card = screen
      .getByRole('heading', { name: 'Egg fried rice' })
      .closest('li')!
    expect(
      within(card).getByText('You have 2 of 2 ingredients'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    expect(
      await within(card).findByText('You have 1 of 2 ingredients'),
    ).toBeInTheDocument()
    expect(within(card).getByText('Missing: Egg')).toBeInTheDocument()
  })

  it('shows the result message again as a plain message, not an alert', async () => {
    const { user } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    await screen.findByRole('status')
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('I cooked this: the card closes after Confirm', () => {
  function stepsOpen() {
    return screen.queryByRole('list', { name: 'Steps' }) !== null
  }

  it('closes the card once the changes are saved', async () => {
    const { user } = await openCooked([RICE, EGGS])
    expect(stepsOpen()).toBe(true)
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    await screen.findByRole('status')

    expect(stepsOpen()).toBe(false)
    expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Show steps' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  // Closing is part of Confirm, whatever the result, so the message above the list is
  // where the user looks.
  it('closes the card after a failed save too', async () => {
    const { user, repository } = await openCooked([RICE, EGGS])
    repository.failIds = ['r1', 'e1']
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(stepsOpen()).toBe(false)
  })

  it('leaves the card open when the preview is cancelled', async () => {
    const { user } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(stepsOpen()).toBe(true)
  })
})

describe('I cooked this: when saving fails', () => {
  it('names what failed and says the rest was saved', async () => {
    const { user, repository } = await openCooked([RICE, EGGS])
    repository.failIds = ['e1']
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(
      'Some changes could not be saved: Eggs. The rest were saved.',
    )
    expect(alert.closest('li')).toBeNull()
    expect(await pantryNow(repository)).toEqual([
      { ...RICE, quantity: 300 },
      EGGS,
    ])
  })

  it('says nothing was saved when every change fails', async () => {
    const { user, repository } = await openCooked([RICE, EGGS])
    repository.failIds = ['r1', 'e1']
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not save the changes. Check your connection and try again.',
    )
    expect(await pantryNow(repository)).toEqual([RICE, EGGS])
  })

  // A retry plans from the pantry as it is now, so what was already saved is not
  // applied a second time (the rice is not reduced twice).
  it('plans a retry from the current pantry, without repeating saved changes', async () => {
    const { user, repository } = await openCooked([RICE, EGGS])
    repository.failIds = ['e1']
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    await screen.findByRole('alert')

    repository.failIds = []
    await user.click(screen.getByRole('heading', { name: 'Egg fried rice' }))
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    // The rice change was saved (500 g became 300 g), so the new plan starts from 300 g
    // and leaves 100 g. The eggs failed, so they are still there to be used. The
    // preview warns about this.
    expect(await screen.findByText(RETRY_NOTICE)).toBeInTheDocument()
    await waitFor(() => {
      expect(
        screen.getByRole('checkbox', { name: 'Rice: use 200 g (100 g left)' }),
      ).toBeInTheDocument()
    })
    expect(
      screen.getByRole('checkbox', {
        name: 'Eggs: use 2 (used up, will be removed)',
      }),
    ).toBeInTheDocument()
  })
})

describe('I cooked this: the retry warning and closing', () => {
  it('shows no warning on a first try', async () => {
    const { user } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    expect(screen.queryByText(RETRY_NOTICE)).toBeNull()
  })

  // Nothing was saved, so the new plan is the same as the old one: no warning needed.
  it('shows no warning after a try where every change failed', async () => {
    const { user, repository } = await openCooked([RICE, EGGS])
    repository.failIds = ['r1', 'e1']
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    await screen.findByRole('alert')

    await user.click(screen.getByRole('heading', { name: 'Egg fried rice' }))
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument()
    expect(screen.queryByText(RETRY_NOTICE)).toBeNull()
  })

  // Cooking the recipe a second time on purpose after a full success is not a retry.
  it('shows no warning after a fully saved try', async () => {
    const { user } = await openCooked([
      RICE,
      pantryItem('e1', 'Eggs', 6, 'count'),
    ])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    await screen.findByRole('status')

    await user.click(screen.getByRole('heading', { name: 'Egg fried rice' }))
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    expect(screen.queryByText(RETRY_NOTICE)).toBeNull()
  })

  it('shows the warning only for the next preview, not after Cancel and another try', async () => {
    const { user, repository } = await openCooked([RICE, EGGS])
    repository.failIds = ['e1']
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    await screen.findByRole('alert')

    await user.click(screen.getByRole('heading', { name: 'Egg fried rice' }))
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    expect(await screen.findByText(RETRY_NOTICE)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    expect(screen.queryByText(RETRY_NOTICE)).toBeNull()
  })

  // Closing the card throws away an open preview and any result message.
  it('drops the preview when the card is closed and opened again', async () => {
    const { user } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    expect(screen.getByRole('button', { name: 'Confirm' })).toBeInTheDocument()

    const heading = screen.getByRole('heading', { name: 'Egg fried rice' })
    await user.click(heading)
    await user.click(heading)

    expect(screen.queryByRole('button', { name: 'Confirm' })).toBeNull()
    expect(
      screen.getByRole('button', { name: 'I cooked this' }),
    ).toBeInTheDocument()
  })

  // The message belongs to the screen, not the card, so it is still there once the card
  // has closed, and it sits outside every card.
  it('keeps the result message after the card closes, outside any card', async () => {
    const { user } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))

    const message = await screen.findByRole('status')
    expect(message).toHaveTextContent('Pantry updated.')
    expect(message.closest('li')).toBeNull()
  })

  // Starting another preview replaces the old message, so a stale "Pantry updated."
  // is never shown next to a new plan.
  it('clears the result message when the next preview opens', async () => {
    const { user } = await openCooked([RICE, EGGS])
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    await user.click(screen.getByRole('button', { name: 'Confirm' }))
    await screen.findByRole('status')

    await user.click(screen.getByRole('heading', { name: 'Egg fried rice' }))
    await user.click(screen.getByRole('button', { name: 'I cooked this' }))
    expect(screen.queryByRole('status')).toBeNull()
  })
})
