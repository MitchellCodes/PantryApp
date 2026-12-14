// Tests for MealsScreen, written BEFORE the implementation and waiting for the
// developer's approval. Each test has its own comment saying what it pins down.
//
// The screen connects pieces that are already built and tested on their own: the
// pantry (PantryProvider, here with the in-memory fake), the recipes (RecipeProvider
// with a fake source), the ticked equipment (EquipmentProvider with a fake store) and
// the domain function suggestRecipes. These tests check the wiring and what the user
// sees. "Today" is passed as a `getToday` prop, like UseSoonScreen, so tests repeat.
//
// What the screen shows (the contract these tests pin down):
//   - A level 1 heading "Meals".
//   - Loading: "Loading recipes…" until the pantry AND the recipes have loaded.
//   - Errors: an alert for each failure. A pantry failure uses the Pantry screen's
//     message; a recipe failure says "Could not load the recipes."
//   - Equipment: a button named "My equipment (N of 8)" with aria-expanded. Open on
//     a first visit (nothing saved), closed once a choice is saved. Open, it shows
//     a group "I have:" with one checkbox per kind of equipment, ticked as chosen.
//     Closed, the checkboxes are not on the page.
//   - A line saying how many recipes match the equipment ("3 recipes match your
//     equipment", "1 recipe matches your equipment", or "No recipes match your
//     equipment. Tick more equipment above.").
//   - A list named "Recipes", best match first, 10 cards at first with a "Show more"
//     button that adds 10 more and disappears when everything is shown. Each card has
//     the recipe name as a level 2 heading and:
//       "You have X of Y ingredients"   (staples are not counted)
//       "Missing: Egg (not enough), Milk"  (only when something is missing; "(not
//                                           enough)" when the user has some but too little)
//       "Uses up: Spinach (expires tomorrow)"  (only when an expiring item is used)
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { EquipmentStore } from '../../data/equipment/EquipmentStore'
import { InMemoryPantryRepository } from '../../data/pantry/InMemoryPantryRepository'
import type {
  PantryErrorListener,
  PantryItemsListener,
  PantryRepository,
} from '../../data/pantry/PantryRepository'
import type { RecipeSource } from '../../data/recipes/RecipeSource'
import type { PantryItem } from '../../domain/PantryItem'
import {
  EQUIPMENT,
  type Equipment,
  type Recipe,
  type RecipeBook,
} from '../../domain/Recipe'
import { PantryProvider } from '../pantry/PantryProvider'
import { EquipmentProvider } from './EquipmentProvider'
import { MealsScreen } from './MealsScreen'
import { RecipeProvider } from './RecipeProvider'

const TODAY = '2026-12-13'

function inDays(days: number): string {
  return new Date(Date.UTC(2026, 11, 13 + days)).toISOString().slice(0, 10)
}

function pantryItem(
  overrides: Partial<PantryItem> & { id: string },
): PantryItem {
  return {
    name: 'Rice',
    category: '',
    quantity: 1000,
    unit: 'g',
    location: 'pantry',
    expiryDate: null,
    addedDate: '2026-12-01',
    ...overrides,
  }
}

type Line = [ingredientId: string, quantity: number, unit: 'g' | 'ml' | 'count']

function recipe(
  name: string,
  lines: Line[],
  equipment: Equipment[] = [],
): Recipe {
  return {
    id: name.toLowerCase().replace(/\s+/g, '-'),
    name,
    servings: 2,
    ingredients: lines.map(([ingredientId, quantity, unit]) => ({
      ingredientId,
      quantity,
      unit,
    })),
    equipment,
    steps: ['Cook it.'],
  }
}

function bookOf(...recipes: Recipe[]): RecipeBook {
  return {
    ingredients: [
      { id: 'rice', name: 'Rice', aliases: [], staple: false },
      { id: 'egg', name: 'Egg', aliases: [], staple: false },
      { id: 'milk', name: 'Milk', aliases: [], staple: false },
      { id: 'spinach', name: 'Spinach', aliases: [], staple: false },
      { id: 'salt', name: 'Salt', aliases: [], staple: true },
    ],
    recipes,
  }
}

class FakeEquipmentStore implements EquipmentStore {
  saved: Equipment[] | null
  constructor(initial: Equipment[] | null = null) {
    this.saved = initial
  }
  load() {
    return this.saved === null ? null : [...this.saved]
  }
  save(equipment: readonly Equipment[]) {
    this.saved = [...equipment]
  }
}

interface Setup {
  book?: RecipeBook
  items?: PantryItem[]
  store?: FakeEquipmentStore
  recipeSource?: RecipeSource
  repository?: PantryRepository
}

function renderScreen(setup: Setup = {}) {
  const store = setup.store ?? new FakeEquipmentStore()
  const source: RecipeSource = setup.recipeSource ?? {
    load: () => Promise.resolve(setup.book ?? bookOf()),
  }
  const repository =
    setup.repository ?? new InMemoryPantryRepository(setup.items ?? [])
  const user = userEvent.setup()
  render(
    <PantryProvider repository={repository}>
      <RecipeProvider source={source}>
        <EquipmentProvider store={store}>
          <MealsScreen getToday={() => TODAY} />
        </EquipmentProvider>
      </RecipeProvider>
    </PantryProvider>,
  )
  return { user, store }
}

// Waits for loading to finish (the equipment button only appears when ready).
async function ready() {
  await screen.findByRole('button', { name: /My equipment/ })
}

function cards() {
  return within(screen.getByRole('list', { name: 'Recipes' })).getAllByRole(
    'listitem',
  )
}

function cardNames() {
  return cards().map(
    (card) => within(card).getByRole('heading', { level: 2 }).textContent,
  )
}

function cardFor(name: string) {
  const found = cards().find(
    (card) =>
      within(card).getByRole('heading', { level: 2 }).textContent === name,
  )
  if (found === undefined) throw new Error(`no card for ${name}`)
  return found
}

const SOME_BOOK = bookOf(recipe('Egg fried rice', [['rice', 200, 'g']]))

describe('MealsScreen: loading and errors', () => {
  it('shows the Meals title', () => {
    renderScreen()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Meals' }),
    ).toBeInTheDocument()
  })

  // Nothing but the message until both the pantry and the recipes have loaded.
  it('shows a loading message until everything has loaded', async () => {
    renderScreen({ book: SOME_BOOK })
    expect(screen.getByText('Loading recipes…')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /My equipment/ })).toBeNull()
    await ready()
    expect(screen.queryByText('Loading recipes…')).toBeNull()
  })

  it('shows an alert when the pantry fails to load', async () => {
    const failing: PantryRepository = {
      subscribe(_onItems: PantryItemsListener, onError: PantryErrorListener) {
        void Promise.resolve().then(() => {
          onError(new Error('permission denied'))
        })
        return () => {}
      },
      add: () => Promise.reject(new Error('unused')),
      update: () => Promise.reject(new Error('unused')),
      remove: () => Promise.reject(new Error('unused')),
      removeAll: () => Promise.reject(new Error('unused')),
    }
    renderScreen({ repository: failing, book: SOME_BOOK })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load your pantry. Check your connection and reload.',
    )
    expect(screen.queryByRole('list', { name: 'Recipes' })).toBeNull()
  })

  it('shows an alert when the recipes fail to load', async () => {
    renderScreen({
      recipeSource: { load: () => Promise.reject(new Error('bad data')) },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load the recipes.',
    )
    expect(screen.queryByRole('list', { name: 'Recipes' })).toBeNull()
  })
})

describe('MealsScreen: equipment section', () => {
  // First visit: nothing saved, everything ticked, and the section starts open so the
  // user sees the filter exists.
  it('starts open with everything ticked on a first visit', async () => {
    renderScreen({ book: SOME_BOOK })
    await ready()

    const button = screen.getByRole('button', { name: 'My equipment (8 of 8)' })
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const group = screen.getByRole('group', { name: 'I have:' })
    const boxes = within(group).getAllByRole('checkbox')
    expect(boxes).toHaveLength(EQUIPMENT.length)
    for (const box of boxes) expect(box).toBeChecked()
  })

  it('labels the checkboxes with readable names', async () => {
    renderScreen({ book: SOME_BOOK })
    await ready()
    for (const label of [
      'Stovetop',
      'Oven',
      'Microwave',
      'Air fryer',
      'Rice cooker',
      'Slow cooker / Crock-Pot',
      'Kettle',
      'Toaster',
    ]) {
      expect(screen.getByRole('checkbox', { name: label })).toBeInTheDocument()
    }
  })

  // Once a choice is saved the section starts closed, with the count still visible
  // on the button, and the checkboxes are not on the page.
  it('starts closed when a choice was saved', async () => {
    renderScreen({
      book: SOME_BOOK,
      store: new FakeEquipmentStore(['stovetop', 'kettle']),
    })
    await ready()

    const button = screen.getByRole('button', { name: 'My equipment (2 of 8)' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('opens and closes when the button is pressed', async () => {
    const { user } = renderScreen({
      book: SOME_BOOK,
      store: new FakeEquipmentStore(['stovetop']),
    })
    await ready()
    const button = screen.getByRole('button', { name: /My equipment/ })

    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('checkbox', { name: 'Stovetop' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Oven' })).not.toBeChecked()

    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  // Unticking changes the count on the button and is saved straight away.
  it('updates the count and saves when a box is unticked', async () => {
    const { user, store } = renderScreen({ book: SOME_BOOK })
    await ready()

    await user.click(screen.getByRole('checkbox', { name: 'Oven' }))

    expect(
      screen.getByRole('button', { name: 'My equipment (7 of 8)' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Oven' })).not.toBeChecked()
    expect(store.saved).toEqual(EQUIPMENT.filter((e) => e !== 'oven'))
  })
})

describe('MealsScreen: filtering by equipment', () => {
  const BOOK = bookOf(
    recipe('Plain rice', [['rice', 100, 'g']]),
    recipe('Baked rice', [['rice', 100, 'g']], ['oven']),
  )

  it('shows recipes for every kind of equipment when all are ticked', async () => {
    renderScreen({ book: BOOK, items: [pantryItem({ id: '1' })] })
    await ready()
    expect(cardNames()).toEqual(['Baked rice', 'Plain rice'])
  })

  // The list reacts at once to a click, with no reload.
  it('hides a recipe when its equipment is unticked and brings it back', async () => {
    const { user } = renderScreen({
      book: BOOK,
      items: [pantryItem({ id: '1' })],
    })
    await ready()

    await user.click(screen.getByRole('checkbox', { name: 'Oven' }))
    expect(cardNames()).toEqual(['Plain rice'])

    await user.click(screen.getByRole('checkbox', { name: 'Oven' }))
    expect(cardNames()).toEqual(['Baked rice', 'Plain rice'])
  })

  it('still offers no-equipment recipes when nothing is ticked', async () => {
    renderScreen({
      book: BOOK,
      items: [pantryItem({ id: '1' })],
      store: new FakeEquipmentStore([]),
    })
    await ready()
    expect(cardNames()).toEqual(['Plain rice'])
  })
})

describe('MealsScreen: the match count', () => {
  it.each([
    [0, 'No recipes match your equipment. Tick more equipment above.'],
    [1, '1 recipe matches your equipment'],
    [3, '3 recipes match your equipment'],
  ])('says what matches for %j recipes', async (count, message) => {
    const recipes = Array.from({ length: count }, (_, i) =>
      recipe(`Dish ${i}`, [['rice', 100, 'g']]),
    )
    renderScreen({ book: bookOf(...recipes) })
    await ready()
    expect(screen.getByText(message)).toBeInTheDocument()
  })

  // The count is every matching recipe, not only the ones shown on the first page.
  it('counts all matching recipes, not just the ones shown', async () => {
    const recipes = Array.from({ length: 12 }, (_, i) =>
      recipe(`Dish ${String(i).padStart(2, '0')}`, [['rice', 100, 'g']]),
    )
    renderScreen({ book: bookOf(...recipes) })
    await ready()
    expect(
      screen.getByText('12 recipes match your equipment'),
    ).toBeInTheDocument()
  })
})

describe('MealsScreen: the cards', () => {
  const FRIED_RICE = recipe('Egg fried rice', [
    ['rice', 200, 'g'],
    ['egg', 2, 'count'],
    ['milk', 100, 'ml'],
    ['salt', 5, 'g'],
  ])

  // Best match first. Rice and eggs are on hand here, so the recipe that needs only
  // those comes before the one that also needs milk.
  it('lists the best match first', async () => {
    renderScreen({
      book: bookOf(
        FRIED_RICE,
        recipe('Rice and eggs', [
          ['rice', 200, 'g'],
          ['egg', 2, 'count'],
        ]),
      ),
      items: [
        pantryItem({ id: '1' }),
        pantryItem({ id: '2', name: 'Eggs', quantity: 6, unit: 'count' }),
      ],
    })
    await ready()
    expect(cardNames()).toEqual(['Rice and eggs', 'Egg fried rice'])
  })

  // The staple (salt) is not counted: 4 lines, 3 count.
  it('shows how many ingredients the user has, without staples', async () => {
    renderScreen({
      book: bookOf(FRIED_RICE),
      items: [pantryItem({ id: '1' })],
    })
    await ready()
    expect(
      within(cardFor('Egg fried rice')).getByText(
        'You have 1 of 3 ingredients',
      ),
    ).toBeInTheDocument()
  })

  it('lists what is missing, marking an ingredient the user has too little of', async () => {
    renderScreen({
      book: bookOf(FRIED_RICE),
      items: [
        pantryItem({ id: '1' }),
        pantryItem({ id: '2', name: 'Eggs', quantity: 1, unit: 'count' }),
      ],
    })
    await ready()
    expect(
      within(cardFor('Egg fried rice')).getByText(
        'Missing: Egg (not enough), Milk',
      ),
    ).toBeInTheDocument()
  })

  it('has no "Missing" line when everything is on hand', async () => {
    renderScreen({
      book: bookOf(recipe('Plain rice', [['rice', 100, 'g']])),
      items: [pantryItem({ id: '1' })],
    })
    await ready()
    const card = cardFor('Plain rice')
    expect(
      within(card).getByText('You have 1 of 1 ingredients'),
    ).toBeInTheDocument()
    expect(within(card).queryByText(/Missing/)).toBeNull()
  })

  it.each([
    [0, 'Uses up: Spinach (expires today)'],
    [1, 'Uses up: Spinach (expires tomorrow)'],
    [3, 'Uses up: Spinach (expires in 3 days)'],
  ])(
    'names an expiring item the recipe uses (%j days left)',
    async (days, message) => {
      renderScreen({
        book: bookOf(recipe('Wilted greens', [['spinach', 100, 'g']])),
        items: [
          pantryItem({
            id: '1',
            name: 'Spinach',
            quantity: 200,
            expiryDate: inDays(days),
          }),
        ],
      })
      await ready()
      expect(
        within(cardFor('Wilted greens')).getByText(message),
      ).toBeInTheDocument()
    },
  )

  it('has no "Uses up" line when nothing it uses is expiring', async () => {
    renderScreen({
      book: bookOf(recipe('Plain rice', [['rice', 100, 'g']])),
      items: [pantryItem({ id: '1', expiryDate: inDays(30) })],
    })
    await ready()
    expect(within(cardFor('Plain rice')).queryByText(/Uses up/)).toBeNull()
  })

  // Expiring food moves a recipe up: the recipe using the spinach that goes off
  // tomorrow comes before an equally complete one that uses nothing expiring.
  it('ranks a recipe that uses expiring food higher', async () => {
    renderScreen({
      book: bookOf(
        recipe('Aaa plain rice', [['rice', 100, 'g']]),
        recipe('Zzz wilted greens', [['spinach', 100, 'g']]),
      ),
      items: [
        pantryItem({ id: '1' }),
        pantryItem({
          id: '2',
          name: 'Spinach',
          quantity: 200,
          expiryDate: inDays(1),
        }),
      ],
    })
    await ready()
    expect(cardNames()).toEqual(['Zzz wilted greens', 'Aaa plain rice'])
  })
})

describe('MealsScreen: show more', () => {
  const MANY = bookOf(
    ...Array.from({ length: 25 }, (_, i) =>
      recipe(`Dish ${String(i).padStart(2, '0')}`, [['rice', 100, 'g']]),
    ),
  )

  it('shows 10 cards at first and a Show more button', async () => {
    renderScreen({ book: MANY, items: [pantryItem({ id: '1' })] })
    await ready()
    expect(cards()).toHaveLength(10)
    expect(
      screen.getByRole('button', { name: 'Show more' }),
    ).toBeInTheDocument()
  })

  it('adds 10 more each press and removes the button when all are shown', async () => {
    const { user } = renderScreen({
      book: MANY,
      items: [pantryItem({ id: '1' })],
    })
    await ready()

    await user.click(screen.getByRole('button', { name: 'Show more' }))
    expect(cards()).toHaveLength(20)

    await user.click(screen.getByRole('button', { name: 'Show more' }))
    expect(cards()).toHaveLength(25)
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull()
  })

  it('has no Show more button for 10 recipes or fewer', async () => {
    const ten = bookOf(
      ...Array.from({ length: 10 }, (_, i) =>
        recipe(`Dish ${i}`, [['rice', 100, 'g']]),
      ),
    )
    renderScreen({ book: ten })
    await ready()
    expect(cards()).toHaveLength(10)
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull()
  })
})

// The card for a recipe, found from its heading. (cardFor above lists every list item
// in the Recipes list, which also includes the ingredient and step items of an open card.)
function openCardFor(name: string): HTMLElement {
  const card = screen.getByRole('heading', { level: 2, name }).closest('li')
  if (card === null) throw new Error(`no card for ${name}`)
  return card
}

describe('MealsScreen: one open card at a time', () => {
  const TWO = bookOf(
    recipe('Aaa rice', [['rice', 100, 'g']]),
    recipe('Bbb rice', [['rice', 100, 'g']]),
  )

  function stepsLists() {
    return screen.queryAllByRole('list', { name: 'Steps' })
  }

  it('opens a card when it is clicked', async () => {
    const { user } = renderScreen({
      book: TWO,
      items: [pantryItem({ id: '1' })],
    })
    await ready()
    await user.click(within(openCardFor('Aaa rice')).getByRole('heading'))
    expect(stepsLists()).toHaveLength(1)
    expect(
      within(openCardFor('Aaa rice')).getByRole('list', { name: 'Steps' }),
    ).toBeInTheDocument()
  })

  // Opening a second card closes the first.
  it('closes the open card when another is opened', async () => {
    const { user } = renderScreen({
      book: TWO,
      items: [pantryItem({ id: '1' })],
    })
    await ready()
    await user.click(within(openCardFor('Aaa rice')).getByRole('heading'))
    await user.click(within(openCardFor('Bbb rice')).getByRole('heading'))

    expect(stepsLists()).toHaveLength(1)
    expect(
      within(openCardFor('Bbb rice')).getByRole('list', { name: 'Steps' }),
    ).toBeInTheDocument()
    expect(
      within(openCardFor('Aaa rice')).getByRole('button', {
        name: 'Show steps',
      }),
    ).toHaveAttribute('aria-expanded', 'false')
  })

  it('does the same when the Show steps button is used', async () => {
    const { user } = renderScreen({
      book: TWO,
      items: [pantryItem({ id: '1' })],
    })
    await ready()
    await user.click(
      within(openCardFor('Aaa rice')).getByRole('button', {
        name: 'Show steps',
      }),
    )
    await user.click(
      within(openCardFor('Bbb rice')).getByRole('button', {
        name: 'Show steps',
      }),
    )
    expect(stepsLists()).toHaveLength(1)
    expect(
      within(openCardFor('Bbb rice')).getByRole('list', { name: 'Steps' }),
    ).toBeInTheDocument()
  })

  it('closes the card when the open one is clicked again, leaving none open', async () => {
    const { user } = renderScreen({
      book: TWO,
      items: [pantryItem({ id: '1' })],
    })
    await ready()
    const heading = within(openCardFor('Aaa rice')).getByRole('heading')
    await user.click(heading)
    await user.click(heading)
    expect(stepsLists()).toHaveLength(0)
  })
})
