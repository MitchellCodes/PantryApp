import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'
import type { EquipmentStore } from '../../data/equipment/EquipmentStore'
import { EQUIPMENT, type Equipment } from '../../domain/Recipe'
import { EquipmentProvider } from './EquipmentProvider'
import { useEquipment } from './useEquipment'

// A store that keeps its value in a field, so tests can see what was saved.
class FakeEquipmentStore implements EquipmentStore {
  saved: Equipment[] | null
  saveCount = 0
  constructor(initial: Equipment[] | null = null) {
    this.saved = initial
  }
  load() {
    return this.saved === null ? null : [...this.saved]
  }
  save(equipment: readonly Equipment[]) {
    this.saved = [...equipment]
    this.saveCount += 1
  }
}

function renderEquipment(store: FakeEquipmentStore) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <EquipmentProvider store={store}>{children}</EquipmentProvider>
  )
  return renderHook(() => useEquipment(), { wrapper })
}

describe('EquipmentProvider', () => {
  // First visit: nothing saved, so everything starts ticked and it is not yet a
  // saved choice.
  it('starts with everything ticked when nothing was saved', () => {
    const { result } = renderEquipment(new FakeEquipmentStore())
    expect(result.current.equipment).toEqual([...EQUIPMENT])
    expect(result.current.hasSavedChoice).toBe(false)
  })

  // Reading the saved choice does not write anything.
  it('does not save anything just by starting', () => {
    const store = new FakeEquipmentStore()
    renderEquipment(store)
    expect(store.saveCount).toBe(0)
  })

  it('starts with the saved choice', () => {
    const { result } = renderEquipment(
      new FakeEquipmentStore(['stovetop', 'kettle']),
    )
    expect(result.current.equipment).toEqual(['stovetop', 'kettle'])
    expect(result.current.hasSavedChoice).toBe(true)
  })

  // "I have nothing" is a saved choice, not a first visit.
  it('treats a saved empty list as a choice', () => {
    const { result } = renderEquipment(new FakeEquipmentStore([]))
    expect(result.current.equipment).toEqual([])
    expect(result.current.hasSavedChoice).toBe(true)
  })

  // Unticking removes the item and saves; the first change makes it a saved choice.
  it('unticks an item and saves the new list', () => {
    const store = new FakeEquipmentStore()
    const { result } = renderEquipment(store)

    act(() => {
      result.current.toggle('oven')
    })

    expect(result.current.equipment).toEqual(
      EQUIPMENT.filter((e) => e !== 'oven'),
    )
    expect(result.current.hasSavedChoice).toBe(true)
    expect(store.saved).toEqual(EQUIPMENT.filter((e) => e !== 'oven'))
  })

  // Ticking again puts it back in its fixed place, not at the end.
  it('ticks an item again in the fixed order', () => {
    const store = new FakeEquipmentStore(['stovetop', 'kettle'])
    const { result } = renderEquipment(store)

    act(() => {
      result.current.toggle('oven')
    })

    expect(result.current.equipment).toEqual(['stovetop', 'oven', 'kettle'])
    expect(store.saved).toEqual(['stovetop', 'oven', 'kettle'])
  })

  // Several changes in a row each build on the last.
  it('keeps every change, one after another', () => {
    const store = new FakeEquipmentStore([])
    const { result } = renderEquipment(store)

    act(() => {
      result.current.toggle('kettle')
    })
    act(() => {
      result.current.toggle('stovetop')
    })
    act(() => {
      result.current.toggle('kettle')
    })

    expect(result.current.equipment).toEqual(['stovetop'])
    expect(store.saved).toEqual(['stovetop'])
    expect(store.saveCount).toBe(3)
  })
})

describe('useEquipment', () => {
  it('throws a clear error outside an EquipmentProvider', () => {
    expect(() => renderHook(() => useEquipment())).toThrow(
      'useEquipment must be used inside an EquipmentProvider',
    )
  })
})
