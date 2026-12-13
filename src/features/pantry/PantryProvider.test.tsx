import { act, render, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import { InMemoryPantryRepository } from '../../data/pantry/InMemoryPantryRepository'
import type {
  PantryErrorListener,
  PantryItemsListener,
  PantryRepository,
} from '../../data/pantry/PantryRepository'
import type { NewPantryItem, PantryItem } from '../../domain/PantryItem'
import { PantryProvider } from './PantryProvider'
import { usePantry } from './usePantry'

const MILK: NewPantryItem = {
  name: 'Milk',
  category: 'dairy',
  quantity: 1000,
  unit: 'ml',
  location: 'fridge',
  expiryDate: '2026-12-10',
  addedDate: '2026-12-06',
}

function wrapperFor(repository: PantryRepository) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <PantryProvider repository={repository}>{children}</PantryProvider>
  }
}

// A repository whose live query reports a failure, to test the error state.
class FailingRepository extends InMemoryPantryRepository {
  override subscribe(
    _onItems: PantryItemsListener,
    onError: PantryErrorListener,
  ) {
    void Promise.resolve().then(() => {
      onError(new Error('permission denied'))
    })
    return () => {}
  }
}

describe('PantryProvider and usePantry', () => {
  // Before the first list arrives, consumers see "loading", then the items.
  it('starts loading, then shows the items', async () => {
    const seeded: PantryItem = { ...MILK, id: 'seed-1' }
    const { result } = renderHook(() => usePantry(), {
      wrapper: wrapperFor(new InMemoryPantryRepository([seeded])),
    })
    expect(result.current.status).toBe('loading')

    await act(async () => {})

    expect(result.current).toMatchObject({ status: 'ready', items: [seeded] })
  })

  // Adding through the hook reaches the repository and the list updates itself.
  it('updates the list after add, update and remove', async () => {
    const { result } = renderHook(() => usePantry(), {
      wrapper: wrapperFor(new InMemoryPantryRepository()),
    })
    await act(async () => {})

    let added: PantryItem | undefined
    await act(async () => {
      added = await result.current.add(MILK)
    })
    expect(result.current).toMatchObject({ items: [added] })

    await act(async () => {
      await result.current.update({ ...added!, quantity: 500 })
    })
    expect(result.current).toMatchObject({
      items: [{ id: added!.id, quantity: 500 }],
    })

    await act(async () => {
      await result.current.remove(added!.id)
    })
    expect(result.current).toMatchObject({ status: 'ready', items: [] })
  })

  // A failed live query shows up as an error state, not a crash.
  it('reports a failed subscription as an error state', async () => {
    const { result } = renderHook(() => usePantry(), {
      wrapper: wrapperFor(new FailingRepository()),
    })
    await act(async () => {})
    expect(result.current).toMatchObject({
      status: 'error',
      error: { message: 'permission denied' },
    })
  })

  // Switching to another user's repository drops the old items and loads the new.
  it('switches to a new repository and shows its items', async () => {
    const first = new InMemoryPantryRepository([{ ...MILK, id: 'a' }])
    const second = new InMemoryPantryRepository([
      { ...MILK, id: 'b', name: 'Eggs' },
    ])
    let current: PantryRepository = first
    const { result, rerender } = renderHook(() => usePantry(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <PantryProvider repository={current}>{children}</PantryProvider>
      ),
    })
    await act(async () => {})
    expect(result.current).toMatchObject({ items: [{ id: 'a' }] })

    current = second
    rerender()
    await act(async () => {})

    expect(result.current).toMatchObject({ items: [{ id: 'b' }] })
  })

  // Using the hook with no provider is a programming error, reported clearly.
  it('throws when used outside a provider', () => {
    function Probe() {
      usePantry()
      return null
    }
    // React logs the thrown error to the console; silence it for this test.
    const original = console.error
    console.error = () => {}
    try {
      expect(() => render(<Probe />)).toThrow(
        'usePantry must be used inside a PantryProvider',
      )
    } finally {
      console.error = original
    }
  })
})
