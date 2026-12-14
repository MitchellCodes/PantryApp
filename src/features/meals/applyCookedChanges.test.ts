// Tests for applyCookedChanges, written BEFORE the implementation and waiting for the
// developer's approval.
//
// planCookedMeal only plans. applyCookedChanges carries out a list of its changes
// through the pantry's own update and remove calls (no batch call exists):
//   - remaining above 0: update the item with its new quantity, everything else about
//     the item unchanged.
//   - remaining 0: remove the item.
// Changes are saved one after another. One failing does not stop the rest, and the
// result says which saved and which failed, so the screen can tell the user exactly
// what happened. It never throws.
import { describe, expect, it, vi } from 'vitest'
import type { PantryItem } from '../../domain/PantryItem'
import type { PantryChange } from '../../domain/planCookedMeal'
import { applyCookedChanges } from './applyCookedChanges'

function pantryItem(id: string, quantity: number): PantryItem {
  return {
    id,
    name: `Item ${id}`,
    category: 'dairy',
    quantity,
    unit: 'ml',
    location: 'fridge',
    expiryDate: '2026-12-20',
    addedDate: '2026-12-01',
  }
}

function change(id: string, quantity: number, used: number): PantryChange {
  return {
    ingredientId: 'milk',
    item: pantryItem(id, quantity),
    used,
    remaining: quantity - used,
  }
}

function fakePantry() {
  return {
    update: vi.fn<(item: PantryItem) => Promise<void>>(() => Promise.resolve()),
    remove: vi.fn<(id: string) => Promise<void>>(() => Promise.resolve()),
  }
}

describe('applyCookedChanges', () => {
  it('updates an item with its new quantity and keeps every other field', async () => {
    const pantry = fakePantry()
    await applyCookedChanges(pantry, [change('a', 500, 200)])

    expect(pantry.update).toHaveBeenCalledTimes(1)
    expect(pantry.update).toHaveBeenCalledWith({
      ...pantryItem('a', 500),
      quantity: 300,
    })
    expect(pantry.remove).not.toHaveBeenCalled()
  })

  it('removes an item that is used up', async () => {
    const pantry = fakePantry()
    await applyCookedChanges(pantry, [change('a', 200, 200)])

    expect(pantry.remove).toHaveBeenCalledWith('a')
    expect(pantry.update).not.toHaveBeenCalled()
  })

  it('reports everything as saved when nothing fails', async () => {
    const changes = [change('a', 500, 200), change('b', 100, 100)]
    const result = await applyCookedChanges(fakePantry(), changes)
    expect(result).toEqual({ saved: changes, failed: [] })
  })

  it('does nothing for an empty list', async () => {
    const pantry = fakePantry()
    expect(await applyCookedChanges(pantry, [])).toEqual({
      saved: [],
      failed: [],
    })
    expect(pantry.update).not.toHaveBeenCalled()
    expect(pantry.remove).not.toHaveBeenCalled()
  })

  // A failure on one item must not stop the others from being saved.
  it('carries on after a failure and reports which failed', async () => {
    const pantry = fakePantry()
    pantry.update.mockImplementation((item: PantryItem) =>
      item.id === 'b'
        ? Promise.reject(new Error('offline'))
        : Promise.resolve(),
    )
    const a = change('a', 500, 200)
    const b = change('b', 500, 200)
    const c = change('c', 500, 200)

    const result = await applyCookedChanges(pantry, [a, b, c])

    expect(result.saved).toEqual([a, c])
    expect(result.failed).toEqual([b])
    expect(pantry.update).toHaveBeenCalledTimes(3)
  })

  it('reports a failed removal too', async () => {
    const pantry = fakePantry()
    pantry.remove.mockRejectedValue(new Error('offline'))
    const used = change('a', 200, 200)
    expect(await applyCookedChanges(pantry, [used])).toEqual({
      saved: [],
      failed: [used],
    })
  })

  // One at a time, in the order given, so the pantry is changed predictably.
  it('saves the changes one after another in order', async () => {
    const order: string[] = []
    const pantry = {
      update: (item: PantryItem) => {
        order.push(`update ${item.id}`)
        return Promise.resolve()
      },
      remove: (id: string) => {
        order.push(`remove ${id}`)
        return Promise.resolve()
      },
    }
    await applyCookedChanges(pantry, [
      change('a', 500, 200),
      change('b', 100, 100),
      change('c', 500, 100),
    ])
    expect(order).toEqual(['update a', 'remove b', 'update c'])
  })
})
