// One thing in the user's kitchen. A plain data object: no React, no Firebase.
// (Like a Java record: just fields, no behavior.)

// Where the item is stored. Pantry screens group items by this.
export type PantryLocation = 'fridge' | 'freezer' | 'pantry'

// The small fixed set of units quantities are normalized into (see CLAUDE.md).
export type PantryUnit = 'g' | 'ml' | 'count'

export interface PantryItem {
  // Unique id, assigned by the repository when the item is added.
  id: string
  name: string
  // Free-text for now (e.g. "dairy"); a later step maps it to default shelf life.
  category: string
  // Amount in `unit`; always greater than zero for a stored item.
  quantity: number
  unit: PantryUnit
  location: PantryLocation
  // ISO date "YYYY-MM-DD" (date-only, no time zone), or null when the item has no
  // expiry date (e.g. salt). Parsed and compared in domain/, never as a Date here.
  expiryDate: string | null
  // ISO date "YYYY-MM-DD" the item was added.
  addedDate: string
}

// An item before it has been stored: everything except the id, which the
// repository assigns.
export type NewPantryItem = Omit<PantryItem, 'id'>
