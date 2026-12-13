// Tests for validatePantryItem, written BEFORE the implementation and waiting for the
// developer's approval (CLAUDE.md: domain/ tests come first).
//
// The function turns what the add form collected (every field is raw text, exactly as
// typed or selected) into a NewPantryItem, or into a list of per-field errors. It is
// pure: no React, no browser, no clock. "Today" is passed in so tests are repeatable.
//
// Errors are codes, not sentences. The form maps each code to a message in its
// strings file, so wording stays out of domain/.
//
// Rules being pinned down:
//   name      required after trimming; at most 100 characters
//   category  optional; at most 50 characters
//   quantity  digits with an optional decimal part ("250", "0.5") and, for the
//             error case only, a leading minus ("-3"); no plus sign, commas,
//             exponents or spaces inside. Must be above 0 and at most 10000, and
//             a whole number when the unit is "count"
//   unit      one of g, ml, count
//   location  one of fridge, freezer, pantry
//   expiry    empty means "no expiry" (stored as null); otherwise a real calendar
//             date written YYYY-MM-DD. Dates in the past are allowed (people record
//             food that is already off).
// Several problems are reported together, one code per field.
import { describe, expect, it } from 'vitest'
import { validatePantryItem, type PantryItemInput } from './validatePantryItem'

const TODAY = '2026-12-12'

const VALID: PantryItemInput = {
  name: 'Milk',
  category: 'dairy',
  quantity: '1000',
  unit: 'ml',
  location: 'fridge',
  expiryDate: '2026-12-20',
}

// Runs the validator on VALID with some fields replaced.
function check(overrides: Partial<PantryItemInput>) {
  return validatePantryItem({ ...VALID, ...overrides }, TODAY)
}

// Asserts the result failed with exactly these field errors, nothing more.
function expectErrors(
  overrides: Partial<PantryItemInput>,
  errors: Record<string, string>,
) {
  const result = check(overrides)
  expect(result.ok).toBe(false)
  if (!result.ok) {
    expect(result.errors).toEqual(errors)
  }
}

describe('validatePantryItem: valid input', () => {
  // The happy path: text fields become typed values and addedDate is today.
  it('builds a NewPantryItem from valid input', () => {
    expect(check({})).toEqual({
      ok: true,
      item: {
        name: 'Milk',
        category: 'dairy',
        quantity: 1000,
        unit: 'ml',
        location: 'fridge',
        expiryDate: '2026-12-20',
        addedDate: TODAY,
      },
    })
  })

  // Leading and trailing spaces are removed before storing.
  it('trims name and category', () => {
    const result = check({ name: '  Milk  ', category: '  dairy ' })
    expect(result).toMatchObject({
      ok: true,
      item: { name: 'Milk', category: 'dairy' },
    })
  })

  // An empty expiry field means the item never expires (salt): stored as null.
  it('turns an empty expiry date into null', () => {
    expect(check({ expiryDate: '' })).toMatchObject({
      ok: true,
      item: { expiryDate: null },
    })
  })

  // A field holding only spaces counts as empty for the expiry too.
  it('treats a whitespace-only expiry date as no expiry', () => {
    expect(check({ expiryDate: '   ' })).toMatchObject({
      ok: true,
      item: { expiryDate: null },
    })
  })

  // Category is optional; empty is stored as an empty string.
  it('allows an empty category', () => {
    expect(check({ category: '' })).toMatchObject({
      ok: true,
      item: { category: '' },
    })
  })

  // Decimals are fine for weights and volumes.
  it('accepts a decimal quantity for g and ml', () => {
    expect(check({ quantity: '0.5', unit: 'g' })).toMatchObject({
      ok: true,
      item: { quantity: 0.5 },
    })
  })

  // Spaces around the number (a common paste artifact) are ignored.
  it('trims the quantity text', () => {
    expect(check({ quantity: ' 250 ' })).toMatchObject({
      ok: true,
      item: { quantity: 250 },
    })
  })

  // Food that is already past its date can still be recorded.
  it('accepts an expiry date in the past', () => {
    expect(check({ expiryDate: '2020-01-01' })).toMatchObject({ ok: true })
  })

  // Exactly at the limits is allowed.
  it('accepts the maximum lengths and quantity', () => {
    const result = check({
      name: 'n'.repeat(100),
      category: 'c'.repeat(50),
      quantity: '10000',
    })
    expect(result.ok).toBe(true)
  })

  // 29 February exists in a leap year.
  it('accepts 29 February in a leap year', () => {
    expect(check({ expiryDate: '2028-02-29' })).toMatchObject({ ok: true })
  })

  // Characters that matter in HTML or code are plain text here. Escaping is the
  // renderer's job (React does it); the validator stores the text unchanged.
  it('keeps special characters in the name unchanged', () => {
    expect(check({ name: '<b>Milk</b> & "oat"' })).toMatchObject({
      ok: true,
      item: { name: '<b>Milk</b> & "oat"' },
    })
  })
})

describe('validatePantryItem: name', () => {
  it('requires a name', () => {
    expectErrors({ name: '' }, { name: 'required' })
  })

  it('requires more than whitespace', () => {
    expectErrors({ name: '   ' }, { name: 'required' })
  })

  // Length is measured after trimming, so 100 letters plus spaces is fine (above)
  // and 101 letters is not.
  it('rejects a name longer than 100 characters', () => {
    expectErrors({ name: 'n'.repeat(101) }, { name: 'tooLong' })
  })
})

describe('validatePantryItem: category', () => {
  it('rejects a category longer than 50 characters', () => {
    expectErrors({ category: 'c'.repeat(51) }, { category: 'tooLong' })
  })
})

describe('validatePantryItem: quantity', () => {
  it('requires a quantity', () => {
    expectErrors({ quantity: '' }, { quantity: 'required' })
  })

  it('requires more than whitespace', () => {
    expectErrors({ quantity: '  ' }, { quantity: 'required' })
  })

  // Anything that is not a plain number is "invalid", whatever it looks like.
  it.each([
    ['letters', 'abc'],
    ['a unit typed into the number', '5g'],
    ['a comma decimal', '1,5'],
    ['a thousands comma', '1,000'],
    ['exponent notation', '1e3'],
    ['a hex number', '0x10'],
    ['a plus sign', '+5'],
    ['a trailing dot', '5.'],
    ['a leading dot', '.5'],
    ['two dots', '1.2.3'],
    ['a space inside', '1 000'],
    ['Infinity', 'Infinity'],
    ['NaN', 'NaN'],
  ])('rejects %s as invalid', (_label, quantity) => {
    expectErrors({ quantity }, { quantity: 'invalid' })
  })

  // Zero and negatives are numbers but make no sense as a stored amount.
  it.each([
    ['zero', '0'],
    ['zero with decimals', '0.0'],
    ['a negative', '-3'],
    ['a negative decimal', '-0.5'],
  ])('rejects %s as not positive', (_label, quantity) => {
    expectErrors({ quantity }, { quantity: 'notPositive' })
  })

  it('rejects a quantity above 10000', () => {
    expectErrors({ quantity: '10001' }, { quantity: 'tooLarge' })
  })

  // Counts are whole items: 2.5 eggs is not a thing the app tracks.
  it('rejects a fractional count', () => {
    expectErrors({ quantity: '2.5', unit: 'count' }, { quantity: 'notWhole' })
  })

  it('accepts a whole count', () => {
    expect(check({ quantity: '12', unit: 'count' })).toMatchObject({
      ok: true,
      item: { quantity: 12, unit: 'count' },
    })
  })

  // "2.0" is the whole number 2, so it is accepted for a count.
  it('accepts a count written with a zero decimal', () => {
    expect(check({ quantity: '2.0', unit: 'count' })).toMatchObject({
      ok: true,
      item: { quantity: 2 },
    })
  })

  // Only one code per field: an invalid number is not also "not whole".
  it('reports an invalid count quantity only as invalid', () => {
    expectErrors({ quantity: 'abc', unit: 'count' }, { quantity: 'invalid' })
  })
})

describe('validatePantryItem: unit', () => {
  it('requires a unit', () => {
    expectErrors({ unit: '' }, { unit: 'required' })
  })

  // The select box should never send these, but the validator does not trust it.
  it.each(['cups', 'G', 'kg', 'Count'])(
    'rejects the unknown unit %s',
    (unit) => {
      expectErrors({ unit }, { unit: 'invalid' })
    },
  )

  // With no usable unit, the count-only rule cannot be applied, so a fractional
  // quantity is not also flagged.
  it('does not apply the count rule when the unit is invalid', () => {
    expectErrors({ unit: 'cups', quantity: '2.5' }, { unit: 'invalid' })
  })
})

describe('validatePantryItem: location', () => {
  it('requires a location', () => {
    expectErrors({ location: '' }, { location: 'required' })
  })

  it.each(['garage', 'Fridge', 'cupboard'])(
    'rejects the unknown location %s',
    (location) => {
      expectErrors({ location }, { location: 'invalid' })
    },
  )
})

describe('validatePantryItem: expiry date', () => {
  // Not the YYYY-MM-DD shape, or not a real calendar day: all "invalid".
  it.each([
    ['day-first order', '20-12-2026'],
    ['slashes', '2026/12/20'],
    ['no zero padding', '2026-1-5'],
    ['a two-digit year', '26-12-20'],
    ['text', 'tomorrow'],
    ['a date with a time', '2026-12-20T10:00'],
    ['month 13', '2026-13-01'],
    ['month 00', '2026-00-10'],
    ['day 00', '2026-12-00'],
    ['day 32', '2026-12-32'],
    ['31 April', '2026-04-31'],
    ['29 February in a non-leap year', '2026-02-29'],
    ['29 February in a century non-leap year', '2100-02-29'],
  ])('rejects %s', (_label, expiryDate) => {
    expectErrors({ expiryDate }, { expiryDate: 'invalid' })
  })

  // 29 February is rejected in every year that is not a leap year: the years right
  // before and after a leap year, and 1900 (a century not divisible by 400).
  it.each(['2025', '2027', '2029', '1900'])(
    'rejects 29 February in the non-leap year %s',
    (year) => {
      expectErrors({ expiryDate: `${year}-02-29` }, { expiryDate: 'invalid' })
    },
  )

  // 2000 is divisible by 400, so it is a leap year even though it is a century.
  it('accepts 29 February in the year 2000', () => {
    expect(check({ expiryDate: '2000-02-29' })).toMatchObject({ ok: true })
  })
})

describe('validatePantryItem: several problems at once', () => {
  // The form can show every error together instead of one per submit.
  it('reports one error per bad field', () => {
    expectErrors(
      {
        name: '',
        quantity: '-1',
        unit: 'cups',
        location: 'garage',
        expiryDate: 'soon',
      },
      {
        name: 'required',
        quantity: 'notPositive',
        unit: 'invalid',
        location: 'invalid',
        expiryDate: 'invalid',
      },
    )
  })

  // Nothing at all filled in: only the required fields complain. The optional
  // ones (category, expiry date) are fine empty.
  it('flags only the required fields on an empty form', () => {
    expectErrors(
      {
        name: '',
        category: '',
        quantity: '',
        unit: '',
        location: '',
        expiryDate: '',
      },
      {
        name: 'required',
        quantity: 'required',
        unit: 'required',
        location: 'required',
      },
    )
  })

  // A failed result carries errors only, never a half-built item.
  it('returns no item when invalid', () => {
    const result = check({ name: '' })
    expect(result).not.toHaveProperty('item')
  })
})
