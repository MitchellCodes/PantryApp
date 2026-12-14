import { describe, expect, it } from 'vitest'
import { chunk, toPantryItem } from './FirestorePantryRepository'

// Only the pure helpers (toPantryItem, chunk) are tested here. The class itself talks to the real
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

// chunk decides how removeAll() splits documents into delete batches.
describe('chunk', () => {
  // Nothing to delete means no batches at all.
  it('returns no groups for an empty list', () => {
    expect(chunk([], 500)).toEqual([])
  })

  // Fewer items than the limit stay in one group.
  it('keeps a short list in one group', () => {
    expect(chunk([1, 2, 3], 500)).toEqual([[1, 2, 3]])
  })

  // Exactly the limit is one full group, with no empty group after it.
  it('does not add an empty group at an exact multiple', () => {
    expect(chunk([1, 2, 3, 4], 2)).toEqual([
      [1, 2],
      [3, 4],
    ])
  })

  // One over the limit spills into a second group of one.
  it('puts the remainder in a final smaller group', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })

  // 501 documents need two batches, 500 then 1.
  it('splits 501 items into batches of 500 and 1', () => {
    const groups = chunk(
      Array.from({ length: 501 }, (_, i) => i),
      500,
    )
    expect(groups.map((g) => g.length)).toEqual([500, 1])
  })

  // The input list is not modified.
  it('does not change the input', () => {
    const input = [1, 2, 3]
    chunk(input, 2)
    expect(input).toEqual([1, 2, 3])
  })

  // A size of zero would loop forever; non-integers and negatives are wrong too.
  it.each([0, -1, 1.5, Number.NaN])('rejects size %s', (size) => {
    expect(() => chunk([1], size)).toThrow(RangeError)
  })
})
