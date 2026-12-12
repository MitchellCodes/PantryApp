// Validates what the add-item form collected and turns it into a NewPantryItem.
// Pure TypeScript: no React, no browser. See validatePantryItem.test.ts for the rules.

import type { NewPantryItem, PantryLocation, PantryUnit } from './PantryItem'

// Everything the form collects, as raw text exactly as typed or selected.
export interface PantryItemInput {
  name: string
  category: string
  quantity: string
  unit: string
  location: string
  // Empty means "no expiry date".
  expiryDate: string
}

// Why a field was rejected. The form turns each code into a message, so wording
// stays out of domain/.
export type PantryItemError =
  'required' | 'invalid' | 'tooLong' | 'notPositive' | 'tooLarge' | 'notWhole'

// One code per bad field; fields that are fine are absent.
export type PantryItemErrors = Partial<
  Record<keyof PantryItemInput, PantryItemError>
>

// A discriminated union (like a Java sealed interface): checking `ok` tells the
// compiler whether `item` or `errors` exists.
export type PantryValidationResult =
  { ok: true; item: NewPantryItem } | { ok: false; errors: PantryItemErrors }

export const MAX_NAME_LENGTH = 100
export const MAX_CATEGORY_LENGTH = 50
export const MAX_QUANTITY = 10000

const UNITS: readonly string[] = ['g', 'ml', 'count'] satisfies PantryUnit[]
const LOCATIONS: readonly string[] = [
  'fridge',
  'freezer',
  'pantry',
] satisfies PantryLocation[]

// Digits with an optional decimal part. A leading minus is allowed through only so
// "-3" can be reported as "not positive" rather than "invalid".
const QUANTITY_PATTERN = /^-?\d+(\.\d+)?$/
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

// True for a real calendar date written YYYY-MM-DD.
function isValidIsoDate(text: string): boolean {
  const match = ISO_DATE_PATTERN.exec(text)
  if (match === null) return false
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  return (
    month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month)
  )
}

// Returns an error code for the quantity text, or the parsed number.
function parseQuantity(
  text: string,
  unit: string,
): { quantity: number } | { error: PantryItemError } {
  if (text === '') return { error: 'required' }
  if (!QUANTITY_PATTERN.test(text)) return { error: 'invalid' }
  const quantity = Number(text)
  if (quantity <= 0) return { error: 'notPositive' }
  if (quantity > MAX_QUANTITY) return { error: 'tooLarge' }
  // The whole-number rule needs a usable unit; a bad unit is reported on its own.
  if (unit === 'count' && !Number.isInteger(quantity)) {
    return { error: 'notWhole' }
  }
  return { quantity }
}

// `today` is an ISO date, supplied by the caller so this function stays pure; it
// becomes the item's addedDate.
export function validatePantryItem(
  input: PantryItemInput,
  today: string,
): PantryValidationResult {
  const errors: PantryItemErrors = {}

  const name = input.name.trim()
  if (name === '') errors.name = 'required'
  else if (name.length > MAX_NAME_LENGTH) errors.name = 'tooLong'

  const category = input.category.trim()
  if (category.length > MAX_CATEGORY_LENGTH) errors.category = 'tooLong'

  if (input.unit === '') errors.unit = 'required'
  else if (!UNITS.includes(input.unit)) errors.unit = 'invalid'

  if (input.location === '') errors.location = 'required'
  else if (!LOCATIONS.includes(input.location)) errors.location = 'invalid'

  const parsed = parseQuantity(input.quantity.trim(), input.unit)
  if ('error' in parsed) errors.quantity = parsed.error

  const expiryText = input.expiryDate.trim()
  if (expiryText !== '' && !isValidIsoDate(expiryText)) {
    errors.expiryDate = 'invalid'
  }

  if (Object.keys(errors).length > 0 || 'error' in parsed) {
    return { ok: false, errors }
  }

  return {
    ok: true,
    item: {
      name,
      category,
      quantity: parsed.quantity,
      unit: input.unit as PantryUnit,
      location: input.location as PantryLocation,
      expiryDate: expiryText === '' ? null : expiryText,
      addedDate: today,
    },
  }
}
