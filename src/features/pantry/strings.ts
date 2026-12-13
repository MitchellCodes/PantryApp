import type { PantryLocation, PantryUnit } from '../../domain/PantryItem'
import type {
  PantryItemError,
  PantryItemInput,
} from '../../domain/validatePantryItem'
import {
  MAX_CATEGORY_LENGTH,
  MAX_NAME_LENGTH,
  MAX_QUANTITY,
} from '../../domain/validatePantryItem'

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
  actions: {
    edit: (name: string) => `Edit ${name}`,
    editShort: 'Edit',
    delete: (name: string) => `Delete ${name}`,
    deleteShort: 'Delete',
    confirmQuestion: (name: string) => `Delete ${name}?`,
    confirmYes: (name: string) => `Yes, delete ${name}`,
    cancel: 'Cancel',
    deleteError:
      'Could not delete the item. Check your connection and try again.',
  },
  form: {
    addButton: 'Add item',
    heading: 'Add an item',
    editHeading: 'Edit item',
    name: 'Name',
    category: 'Category (optional)',
    quantity: 'Quantity',
    unit: 'Unit',
    location: 'Location',
    expiryDate: 'Expiry date (optional)',
    choose: 'Choose…',
    submit: 'Save item',
    saving: 'Saving…',
    cancel: 'Cancel',
    saveError: 'Could not save the item. Check your connection and try again.',
    unitOptions: {
      g: 'Grams (g)',
      ml: 'Millilitres (ml)',
      count: 'Count',
    } satisfies Record<PantryUnit, string>,
    // Message for each error code, per field. Codes come from validatePantryItem.
    errors: {
      name: {
        required: 'Enter a name.',
        tooLong: `Use at most ${MAX_NAME_LENGTH} characters.`,
      },
      category: {
        tooLong: `Use at most ${MAX_CATEGORY_LENGTH} characters.`,
      },
      quantity: {
        required: 'Enter a quantity.',
        invalid: 'Enter a number, such as 250.',
        notPositive: 'Quantity must be more than zero.',
        tooLarge: `Quantity can be at most ${MAX_QUANTITY}.`,
        notWhole: 'Use a whole number for a count.',
      },
      unit: {
        required: 'Choose a unit.',
        invalid: 'Choose a unit from the list.',
      },
      location: {
        required: 'Choose a location.',
        invalid: 'Choose a location from the list.',
      },
      expiryDate: {
        invalid: 'Enter a valid date.',
      },
    } satisfies Record<
      keyof PantryItemInput,
      Partial<Record<PantryItemError, string>>
    >,
    fallbackError: 'Check this field.',
  },
}
