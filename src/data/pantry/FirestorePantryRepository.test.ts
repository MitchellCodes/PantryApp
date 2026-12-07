import { describe, expect, it } from 'vitest'
import { toPantryItem } from './FirestorePantryRepository'

// Only the converter is tested here: it is pure. The class itself talks to the real
// Firestore, so it is checked by hand against the Firebase project (the same way
// FirebaseAuthService is).

const VALID = {
  name: 'Milk',
  category: 'dairy',
  quantity: 1000,
  unit: 'ml',
  location: 'fridge',
  expiryDate: '2026-12-10',
  addedDate: '2026-12-06',
}

describe('toPantryItem', () => {
  // A well-formed document becomes a PantryItem with the document id attached.
  it('converts a valid document', () => {
    expect(toPantryItem('abc', VALID)).toEqual({ id: 'abc', ...VALID })
  })

  // Items without an expiry date are allowed.
  it('accepts a null expiry date', () => {
    expect(toPantryItem('abc', { ...VALID, expiryDate: null })).toEqual({
      id: 'abc',
      ...VALID,
      expiryDate: null,
    })
  })

  // Extra stored fields are ignored, not copied into the item.
  it('ignores unknown fields', () => {
    const item = toPantryItem('abc', { ...VALID, extra: 'x' })
    expect(item).toEqual({ id: 'abc', ...VALID })
  })

  // Each of these is a malformed document that must be skipped (null), not crash.
  it.each([
    ['missing name', { ...VALID, name: undefined }],
    ['non-string name', { ...VALID, name: 5 }],
    ['string quantity', { ...VALID, quantity: '1000' }],
    ['NaN quantity', { ...VALID, quantity: Number.NaN }],
    ['unknown unit', { ...VALID, unit: 'cups' }],
    ['unknown location', { ...VALID, location: 'garage' }],
    ['missing expiry date', { ...VALID, expiryDate: undefined }],
    ['numeric expiry date', { ...VALID, expiryDate: 20261210 }],
    ['missing added date', { ...VALID, addedDate: undefined }],
  ])('rejects a document with %s', (_label, data) => {
    expect(toPantryItem('abc', data)).toBeNull()
  })
})
