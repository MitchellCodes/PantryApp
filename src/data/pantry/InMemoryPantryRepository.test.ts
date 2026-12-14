import { describe, expect, it, vi } from 'vitest'
import type { NewPantryItem, PantryItem } from '../../domain/PantryItem'
import { InMemoryPantryRepository } from './InMemoryPantryRepository'

// Why test a fake? Later UI tests rely on it standing in for Firestore. These tests
// pin down the PantryRepository contract that the real implementation must match.

const MILK: NewPantryItem = {
  name: 'Milk',
  category: 'dairy',
  quantity: 1000,
  unit: 'ml',
  location: 'fridge',
  expiryDate: '2026-12-10',
  addedDate: '2026-12-06',
}

// Lets the promise-based first delivery of subscribe() run.
const flush = () => Promise.resolve()

describe('InMemoryPantryRepository', () => {
  // The first list arrives after subscribe returns, never synchronously.
  it('delivers the initial list asynchronously', async () => {
    const repo = new InMemoryPantryRepository()
    const onItems = vi.fn()
    repo.subscribe(onItems, vi.fn())
    expect(onItems).not.toHaveBeenCalled()
    await flush()
    expect(onItems).toHaveBeenCalledExactlyOnceWith([])
  })

  // add assigns a unique id and the item then shows up for subscribers.
  it('assigns distinct ids on add and notifies subscribers', async () => {
    const repo = new InMemoryPantryRepository()
    const onItems = vi.fn()
    repo.subscribe(onItems, vi.fn())
    await flush()

    const a = await repo.add(MILK)
    const b = await repo.add({ ...MILK, name: 'Eggs' })

    expect(a.id).not.toBe(b.id)
    expect(onItems).toHaveBeenLastCalledWith([a, b])
  })

  // update replaces the stored item and notifies.
  it('updates an existing item', async () => {
    const repo = new InMemoryPantryRepository()
    const item = await repo.add(MILK)
    const onItems = vi.fn()
    repo.subscribe(onItems, vi.fn())
    await flush()

    const changed: PantryItem = { ...item, quantity: 500 }
    await repo.update(changed)

    expect(onItems).toHaveBeenLastCalledWith([changed])
  })

  // The contract says update rejects when the id is unknown, and stores nothing.
  it('rejects update for a missing item', async () => {
    const repo = new InMemoryPantryRepository()
    const onItems = vi.fn()
    repo.subscribe(onItems, vi.fn())
    await flush()
    onItems.mockClear()

    await expect(repo.update({ ...MILK, id: 'nope' })).rejects.toThrow()
    expect(onItems).not.toHaveBeenCalled()
  })

  // remove deletes and notifies; removing again is fine and sends no update.
  it('removes an item, and removing a missing id is a no-op', async () => {
    const repo = new InMemoryPantryRepository()
    const item = await repo.add(MILK)
    const onItems = vi.fn()
    repo.subscribe(onItems, vi.fn())
    await flush()

    await repo.remove(item.id)
    expect(onItems).toHaveBeenLastCalledWith([])

    onItems.mockClear()
    await expect(repo.remove(item.id)).resolves.toBeUndefined()
    expect(onItems).not.toHaveBeenCalled()
  })

  // After unsubscribing, a listener hears nothing more, including a pending first
  // delivery.
  it('stops notifying after unsubscribe', async () => {
    const repo = new InMemoryPantryRepository()
    const onItems = vi.fn()
    const unsubscribe = repo.subscribe(onItems, vi.fn())
    unsubscribe()
    await flush()
    await repo.add(MILK)
    expect(onItems).not.toHaveBeenCalled()
  })

  // Every subscriber gets every change.
  it('notifies multiple subscribers', async () => {
    const repo = new InMemoryPantryRepository()
    const first = vi.fn()
    const second = vi.fn()
    repo.subscribe(first, vi.fn())
    repo.subscribe(second, vi.fn())
    await flush()

    const item = await repo.add(MILK)

    expect(first).toHaveBeenLastCalledWith([item])
    expect(second).toHaveBeenLastCalledWith([item])
  })

  // Delivered lists are copies: mutating one must not corrupt the store.
  it('does not let callers change stored items', async () => {
    const repo = new InMemoryPantryRepository()
    const added = await repo.add(MILK)
    added.name = 'Changed'
    const onItems = vi.fn()
    repo.subscribe(onItems, vi.fn())
    await flush()

    const delivered = onItems.mock.calls[0]?.[0] as PantryItem[]
    expect(delivered[0]?.name).toBe('Milk')
  })

  // Items passed to the constructor are preloaded.
  it('starts with initial items', async () => {
    const seeded: PantryItem = { ...MILK, id: 'seed-1' }
    const repo = new InMemoryPantryRepository([seeded])
    const onItems = vi.fn()
    repo.subscribe(onItems, vi.fn())
    await flush()
    expect(onItems).toHaveBeenCalledExactlyOnceWith([seeded])
  })
})

// removeAll is used when the user deletes their account.
describe('InMemoryPantryRepository.removeAll', () => {
  // Every item goes, and subscribers hear one update with an empty list.
  it('removes every item and notifies once', async () => {
    const repo = new InMemoryPantryRepository()
    await repo.add(MILK)
    await repo.add({ ...MILK, name: 'Eggs' })
    const onItems = vi.fn()
    repo.subscribe(onItems, vi.fn())
    await flush()
    onItems.mockClear()

    await repo.removeAll()

    expect(onItems).toHaveBeenCalledExactlyOnceWith([])
  })

  // Nothing stored: it still resolves, and sends no update.
  it('is a no-op on an empty pantry', async () => {
    const repo = new InMemoryPantryRepository()
    const onItems = vi.fn()
    repo.subscribe(onItems, vi.fn())
    await flush()
    onItems.mockClear()

    await expect(repo.removeAll()).resolves.toBeUndefined()
    expect(onItems).not.toHaveBeenCalled()
  })

  // Items added after removeAll are kept: it empties the pantry, not the repo.
  it('can be used again after removing everything', async () => {
    const repo = new InMemoryPantryRepository()
    await repo.add(MILK)
    await repo.removeAll()
    const added = await repo.add(MILK)
    const onItems = vi.fn()
    repo.subscribe(onItems, vi.fn())
    await flush()
    expect(onItems).toHaveBeenCalledExactlyOnceWith([added])
  })
})
