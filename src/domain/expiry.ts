// Expiry logic behind the "Use it soon" list. Pure TypeScript: no React, no browser,
// no clock ("today" is passed in). See expiry.test.ts for the rules.

import type { PantryItem } from './PantryItem'

// A pantry item together with how many days it has left (negative = already expired).
export interface ExpiringItem {
  item: PantryItem
  daysLeft: number
}

const MS_PER_DAY = 24 * 60 * 60 * 1000

// Converts "YYYY-MM-DD" to a day number. Using UTC midnight means no time zone or
// daylight-saving shift can make a day 23 or 25 hours long.
function toDayNumber(isoDate: string): number {
  const [year, month, day] = isoDate.split('-').map(Number)
  return Date.UTC(year, month - 1, day) / MS_PER_DAY
}

// Whole calendar days from `today` to `expiryDate`; 0 = today, negative = expired.
// Both arguments are valid ISO dates (validated before they are stored).
export function daysUntilExpiry(expiryDate: string, today: string): number {
  return toDayNumber(expiryDate) - toDayNumber(today)
}

// Items that expire within `days` days (inclusive) or have already expired, soonest
// first. Items without an expiry date are never listed.
export function itemsExpiringSoon(
  items: readonly PantryItem[],
  today: string,
  days: number,
): ExpiringItem[] {
  if (!Number.isInteger(days) || days < 0) {
    throw new RangeError(`days must be a whole number >= 0, got ${days}`)
  }

  const result: ExpiringItem[] = []
  for (const item of items) {
    if (item.expiryDate === null) continue
    const daysLeft = daysUntilExpiry(item.expiryDate, today)
    if (daysLeft <= days) result.push({ item, daysLeft })
  }

  return result.sort((a, b) => {
    if (a.daysLeft !== b.daysLeft) return a.daysLeft - b.daysLeft
    const nameA = a.item.name.toLowerCase()
    const nameB = b.item.name.toLowerCase()
    if (nameA !== nameB) return nameA < nameB ? -1 : 1
    if (a.item.id === b.item.id) return 0
    return a.item.id < b.item.id ? -1 : 1
  })
}
