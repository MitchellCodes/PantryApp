import { afterEach, describe, expect, it } from 'vitest'
import { LocalStorageEquipmentStore } from './LocalStorageEquipmentStore'

describe('LocalStorageEquipmentStore', () => {
  afterEach(() => {
    window.localStorage.clear()
  })

  // Nothing saved yet (a first visit) means "no choice", so the screen can start with
  // everything ticked and open.
  it('returns null when nothing has been saved', () => {
    expect(new LocalStorageEquipmentStore().load()).toBeNull()
  })

  // A saved list is read back, even by a new store object (as after a page reload).
  it('returns a saved list, including from a new store instance', () => {
    new LocalStorageEquipmentStore().save(['stovetop', 'kettle'])
    expect(new LocalStorageEquipmentStore().load()).toEqual([
      'stovetop',
      'kettle',
    ])
  })

  // "I have no equipment" is a real choice and must not be confused with "never saved".
  it('keeps an empty list as an empty list, not null', () => {
    new LocalStorageEquipmentStore().save([])
    expect(new LocalStorageEquipmentStore().load()).toEqual([])
  })

  // Order and repeats do not matter: the list comes back in the fixed equipment order
  // without duplicates.
  it('returns the list in the fixed order without repeats', () => {
    const store = new LocalStorageEquipmentStore()
    store.save(['kettle', 'oven', 'kettle', 'stovetop'])
    expect(store.load()).toEqual(['stovetop', 'oven', 'kettle'])
  })

  // Stored values this version does not know (an older list, or hand-editing) are
  // dropped; the known ones are kept.
  it('drops unknown values but keeps the known ones', () => {
    window.localStorage.setItem(
      'pantry.equipment',
      JSON.stringify(['oven', 'grill', 5, null, 'toaster']),
    )
    expect(new LocalStorageEquipmentStore().load()).toEqual(['oven', 'toaster'])
  })

  // Text that is not a list at all (corrupted or hand-edited) counts as no choice.
  it.each(['not json', '{"oven":true}', '"oven"', '5', 'null'])(
    'treats the stored text %j as no saved choice',
    (text) => {
      window.localStorage.setItem('pantry.equipment', text)
      expect(new LocalStorageEquipmentStore().load()).toBeNull()
    },
  )

  // Storage can be unavailable or throw (private mode, blocked cookies): the store
  // must not crash the app.
  it('does not throw when storage fails', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
      removeItem: () => {
        throw new Error('blocked')
      },
    } as unknown as Storage
    const store = new LocalStorageEquipmentStore(() => broken)
    expect(store.load()).toBeNull()
    expect(() => {
      store.save(['oven'])
    }).not.toThrow()
  })
})
