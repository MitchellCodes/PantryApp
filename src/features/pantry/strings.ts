import type { PantryLocation, PantryUnit } from '../../domain/PantryItem'

export const pantryStrings = {
  title: 'Pantry',
  loading: 'Loading your pantry…',
  loadError: 'Could not load your pantry. Check your connection and reload.',
  empty: 'Your pantry is empty.',
  emptyLocation: 'Nothing here yet.',
  noExpiry: 'No expiry date',
  expires: 'Expires',
  locationHeadings: {
    fridge: 'Fridge',
    freezer: 'Freezer',
    pantry: 'Pantry',
  } satisfies Record<PantryLocation, string>,
  unitLabels: {
    g: 'g',
    ml: 'ml',
    count: '×',
  } satisfies Record<PantryUnit, string>,
}
