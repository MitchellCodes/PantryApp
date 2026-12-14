// Tests for UseSoonScreen, written BEFORE the implementation and waiting for the
// developer's approval. Each test has its own comment saying what it pins down.
//
// The screen connects three things that are already built and tested on their own:
// the pantry (usePantry, here backed by PantryProvider and the in-memory fake), the
// domain function itemsExpiringSoon, and the UseSoonList component. These tests check
// the wiring: what the user sees while loading, on error, and when the pantry is
// ready, with a fixed 7-day window (there is no setting for it).
//
// "Today" is passed to the screen as a `getToday` prop, the same way AddItemForm
// does it, so the tests are repeatable. In the app the prop is left out and the screen
// uses the real date.
import { act, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { InMemoryPantryRepository } from '../../data/pantry/InMemoryPantryRepository'
import type {
  PantryErrorListener,
  PantryItemsListener,
  PantryRepository,
} from '../../data/pantry/PantryRepository'
import type { PantryItem } from '../../domain/PantryItem'
import { PantryProvider } from '../pantry/PantryProvider'
import { UseSoonScreen } from './UseSoonScreen'

const TODAY = '2026-12-13'

function item(overrides: Partial<PantryItem> & { id: string }): PantryItem {
  return {
    name: 'Milk',
    category: 'dairy',
    quantity: 1,
    unit: 'count',
    location: 'fridge',
    expiryDate: '2026-12-20',
    addedDate: '2026-12-01',
    ...overrides,
  }
}

// Renders the screen inside a real PantryProvider with the given repository.
function renderScreen(repository: PantryRepository, getToday = () => TODAY) {
  return render(
    <PantryProvider repository={repository}>
      <UseSoonScreen getToday={getToday} />
    </PantryProvider>,
  )
}

describe('UseSoonScreen', () => {
  // The page always has its title as the level 1 heading, whatever the pantry is
  // doing, so the screen is recognisable while loading too.
  it('shows the Use Soon title', () => {
    renderScreen(new InMemoryPantryRepository())
    expect(
      screen.getByRole('heading', { level: 1, name: 'Use Soon' }),
    ).toBeInTheDocument()
  })

  // Until the pantry's first list arrives, a loading message is shown, the same one
  // the Pantry screen uses. No list and no empty message yet.
  it('shows a loading message until the pantry has loaded', async () => {
    renderScreen(new InMemoryPantryRepository())
    expect(screen.getByText('Loading your pantry…')).toBeInTheDocument()
    expect(screen.queryByText(/Nothing is expiring/)).toBeNull()
    expect(await screen.findByText(/Nothing is expiring/)).toBeInTheDocument()
    expect(screen.queryByText('Loading your pantry…')).toBeNull()
  })

  // If the pantry cannot be loaded (for example permission denied or no network), an
  // alert with the same message as the Pantry screen is shown instead of a list. The
  // repository below is a stand-in that fails straight away.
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
    renderScreen(failing)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load your pantry. Check your connection and reload.',
    )
  })

  // With nothing close to expiring, the list's empty message is shown. It names the
  // fixed window: "7 days".
  it('says nothing is expiring in the next 7 days for an empty pantry', async () => {
    renderScreen(new InMemoryPantryRepository())
    expect(
      await screen.findByText('Nothing is expiring in the next 7 days.'),
    ).toBeInTheDocument()
  })

  // The main wiring test. With today = 2026-12-13, each item lands where its date says:
  //   Spinach  2026-12-12  yesterday          -> Expired
  //   Bread    2026-12-13  today              -> Today
  //   Yogurt   2026-12-14  tomorrow           -> Tomorrow
  //   Cheese   2026-12-20  exactly 7 days     -> Within 7 days (the last day included)
  it('groups pantry items into sections by how soon they expire', async () => {
    renderScreen(
      new InMemoryPantryRepository([
        item({ id: '1', name: 'Spinach', expiryDate: '2026-12-12' }),
        item({ id: '2', name: 'Bread', expiryDate: '2026-12-13' }),
        item({ id: '3', name: 'Yogurt', expiryDate: '2026-12-14' }),
        item({ id: '4', name: 'Cheese', expiryDate: '2026-12-20' }),
      ]),
    )
    const expired = await screen.findByRole('region', { name: 'Expired' })
    expect(within(expired).getByText('Spinach')).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Today' })).getByText('Bread'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Tomorrow' })).getByText(
        'Yogurt',
      ),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('region', { name: 'Within 7 days' })).getByText(
        'Cheese',
      ),
    ).toBeInTheDocument()
  })

  // Items that are not a reason to act yet stay off the list: one that expires after
  // the 7-day window (8 days away) and one with no expiry date at all (salt).
  it('leaves out items beyond 7 days and items with no expiry date', async () => {
    renderScreen(
      new InMemoryPantryRepository([
        item({ id: '1', name: 'Bread', expiryDate: '2026-12-13' }),
        item({ id: '2', name: 'Butter', expiryDate: '2026-12-21' }),
        item({ id: '3', name: 'Salt', expiryDate: null }),
      ]),
    )
    expect(await screen.findByText('Bread')).toBeInTheDocument()
    expect(screen.queryByText('Butter')).toBeNull()
    expect(screen.queryByText('Salt')).toBeNull()
  })

  // Two things are checked here, using a Cheese that expires on 2026-12-20 with today
  // set to the 20th:
  //   1. The screen uses the date it is given, not a fixed one. The grouping test
  //      above (today = the 13th) puts this same Cheese in "Within 7 days"; with
  //      today = the 20th it moves to "Today".
  //   2. An item shown in a shorter time frame is not repeated in a longer one. The
  //      heading "Within 7 days" could be read as "everything up to 7 days", which
  //      would include items expiring today, but it only holds items 2 to 7 days
  //      away. So the Cheese appears under "Today" only, and there is no "Within 7
  //      days" section at all.
  it('uses the date from getToday to decide where an item belongs', async () => {
    renderScreen(
      new InMemoryPantryRepository([
        item({ id: '1', name: 'Cheese', expiryDate: '2026-12-20' }),
      ]),
      () => '2026-12-20',
    )
    const today = await screen.findByRole('region', { name: 'Today' })
    expect(within(today).getByText('Cheese')).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Within 7 days' })).toBeNull()
  })

  // The pantry is a live query. When an item is added elsewhere (here directly through
  // the repository, in the app from the Pantry tab or another device), it shows up on
  // this screen without a reload.
  it('updates when an item is added to the pantry', async () => {
    const repository = new InMemoryPantryRepository()
    renderScreen(repository)
    await screen.findByText(/Nothing is expiring/)

    await act(async () => {
      await repository.add({
        name: 'Bread',
        category: 'bakery',
        quantity: 1,
        unit: 'count',
        location: 'pantry',
        expiryDate: '2026-12-14',
        addedDate: '2026-12-13',
      })
    })

    const tomorrow = await screen.findByRole('region', { name: 'Tomorrow' })
    expect(within(tomorrow).getByText('Bread')).toBeInTheDocument()
    expect(screen.queryByText(/Nothing is expiring/)).toBeNull()
  })
})
