// Tests for expiry.ts, written BEFORE the implementation and waiting for the
// developer's approval (CLAUDE.md: domain/ tests come first).
//
// This is the logic behind the "Use it soon" list. Two pure functions, no React, no
// browser, no clock: "today" is always passed in so the tests are repeatable.
//
//   daysUntilExpiry(expiryDate, today)
//     Whole calendar days from `today` to `expiryDate`, both ISO "YYYY-MM-DD" strings.
//     0 = expires today, 1 = tomorrow, negative = already expired (-2 = two days ago).
//     Date-only math, so no time zones and no daylight-saving surprises.
//
//   itemsExpiringSoon(items, today, days)
//     The items that should show on the Use it soon list, as { item, daysLeft } pairs
//     (the screen needs daysLeft for "3 days left" / "expired 2 days ago" labels).
//     Rules being pinned down:
//       - items with expiryDate null are never listed (salt does not go bad)
//       - an item is listed when daysLeft <= days, and `days` itself is included
//         ("within 3 days" includes the item that expires in exactly 3 days)
//       - ALREADY-EXPIRED items ARE listed (negative daysLeft). They are the most
//         urgent thing to look at, and people do record food that is already off.
//       - sorted soonest first (most overdue at the top); ties broken by name
//         (case-insensitive), then by id, so the order never flickers
//       - does not modify the array passed in; returns the same item objects
//       - `days` must be a whole number >= 0, otherwise it throws a RangeError
//         (a programming error, not user input: the setting screen restricts the value)
import { describe, expect, it } from 'vitest'
import type { PantryItem } from './PantryItem'
import { daysUntilExpiry, itemsExpiringSoon } from './expiry'

const TODAY = '2026-12-13'

// Builds a pantry item; only the fields a test cares about need to be given.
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

describe('daysUntilExpiry', () => {
  it('is 0 when the item expires today', () => {
    expect(daysUntilExpiry('2026-12-13', TODAY)).toBe(0)
  })

  it('is 1 when the item expires tomorrow', () => {
    expect(daysUntilExpiry('2026-12-14', TODAY)).toBe(1)
  })

  it('counts several days ahead', () => {
    expect(daysUntilExpiry('2026-12-20', TODAY)).toBe(7)
  })

  it('is negative when the item has already expired', () => {
    expect(daysUntilExpiry('2026-12-12', TODAY)).toBe(-1)
    expect(daysUntilExpiry('2026-12-03', TODAY)).toBe(-10)
  })

  it('counts across a month boundary', () => {
    expect(daysUntilExpiry('2026-12-01', '2026-11-28')).toBe(3)
  })

  it('counts across a year boundary', () => {
    expect(daysUntilExpiry('2027-01-02', '2026-12-30')).toBe(3)
  })

  it('handles leap years (2028 has a Feb 29, 2027 does not)', () => {
    expect(daysUntilExpiry('2028-03-01', '2028-02-28')).toBe(2)
    expect(daysUntilExpiry('2027-03-01', '2027-02-28')).toBe(1)
  })

  it('is not thrown off by daylight-saving changes (US clocks change 2026-03-08)', () => {
    expect(daysUntilExpiry('2026-03-09', '2026-03-07')).toBe(2)
    expect(daysUntilExpiry('2026-11-02', '2026-10-31')).toBe(2)
  })

  it('handles a far-away date', () => {
    expect(daysUntilExpiry('2027-12-13', TODAY)).toBe(365)
  })
})

describe('itemsExpiringSoon', () => {
  it('returns an empty list for an empty pantry', () => {
    expect(itemsExpiringSoon([], TODAY, 3)).toEqual([])
  })

  it('lists an item that expires inside the window, with its days left', () => {
    const milk = item({ id: 'a', expiryDate: '2026-12-15' })
    expect(itemsExpiringSoon([milk], TODAY, 3)).toEqual([
      { item: milk, daysLeft: 2 },
    ])
  })

  it('includes an item that expires exactly `days` days from today', () => {
    const milk = item({ id: 'a', expiryDate: '2026-12-16' })
    expect(itemsExpiringSoon([milk], TODAY, 3)).toHaveLength(1)
  })

  it('leaves out an item that expires one day after the window', () => {
    const milk = item({ id: 'a', expiryDate: '2026-12-17' })
    expect(itemsExpiringSoon([milk], TODAY, 3)).toEqual([])
  })

  it('includes an item that expires today', () => {
    const milk = item({ id: 'a', expiryDate: TODAY })
    expect(itemsExpiringSoon([milk], TODAY, 3)).toEqual([
      { item: milk, daysLeft: 0 },
    ])
  })

  it('includes already-expired items, with a negative days left', () => {
    const old = item({ id: 'a', expiryDate: '2026-12-10' })
    expect(itemsExpiringSoon([old], TODAY, 3)).toEqual([
      { item: old, daysLeft: -3 },
    ])
  })

  it('never lists items without an expiry date', () => {
    const salt = item({ id: 'a', name: 'Salt', expiryDate: null })
    expect(itemsExpiringSoon([salt], TODAY, 3650)).toEqual([])
  })

  it('with days = 0 lists only items expiring today or already expired', () => {
    const expired = item({ id: 'a', expiryDate: '2026-12-12' })
    const today = item({ id: 'b', expiryDate: '2026-12-13' })
    const tomorrow = item({ id: 'c', expiryDate: '2026-12-14' })
    const result = itemsExpiringSoon([expired, today, tomorrow], TODAY, 0)
    expect(result.map((r) => r.item.id)).toEqual(['a', 'b'])
  })

  it('sorts soonest first, with expired items at the top', () => {
    const later = item({ id: 'a', expiryDate: '2026-12-16' })
    const expired = item({ id: 'b', expiryDate: '2026-12-11' })
    const soon = item({ id: 'c', expiryDate: '2026-12-14' })
    const result = itemsExpiringSoon([later, expired, soon], TODAY, 7)
    expect(result.map((r) => r.item.id)).toEqual(['b', 'c', 'a'])
  })

  it('breaks ties by name (ignoring case), then by id', () => {
    const date = '2026-12-15'
    const yogurt = item({ id: 'a', name: 'yogurt', expiryDate: date })
    const apples = item({ id: 'b', name: 'Apples', expiryDate: date })
    const milk2 = item({ id: 'd', name: 'Milk', expiryDate: date })
    const milk1 = item({ id: 'c', name: 'Milk', expiryDate: date })
    const result = itemsExpiringSoon([yogurt, milk2, apples, milk1], TODAY, 3)
    expect(result.map((r) => r.item.id)).toEqual(['b', 'c', 'd', 'a'])
  })

  it('filters a mixed pantry correctly', () => {
    const items = [
      item({ id: 'a', name: 'Rice', expiryDate: null }),
      item({ id: 'b', name: 'Bread', expiryDate: '2026-12-14' }),
      item({ id: 'c', name: 'Cheese', expiryDate: '2027-02-01' }),
      item({ id: 'd', name: 'Spinach', expiryDate: '2026-12-12' }),
    ]
    const result = itemsExpiringSoon(items, TODAY, 3)
    expect(result.map((r) => [r.item.id, r.daysLeft])).toEqual([
      ['d', -1],
      ['b', 1],
    ])
  })

  it('does not modify the array it is given', () => {
    const items = [
      item({ id: 'a', expiryDate: '2026-12-16' }),
      item({ id: 'b', expiryDate: '2026-12-14' }),
    ]
    const copy = [...items]
    itemsExpiringSoon(items, TODAY, 7)
    expect(items).toEqual(copy)
  })

  it('returns the same item objects it was given, not copies', () => {
    const milk = item({ id: 'a', expiryDate: '2026-12-15' })
    expect(itemsExpiringSoon([milk], TODAY, 3)[0].item).toBe(milk)
  })

  it('throws a RangeError for a negative window', () => {
    expect(() => itemsExpiringSoon([], TODAY, -1)).toThrow(RangeError)
  })

  it('throws a RangeError for a window that is not a whole number', () => {
    expect(() => itemsExpiringSoon([], TODAY, 2.5)).toThrow(RangeError)
    expect(() => itemsExpiringSoon([], TODAY, Number.NaN)).toThrow(RangeError)
  })
})
