import type { Equipment } from '../../domain/Recipe'

export const mealsStrings = {
  title: 'Meals',
  loading: 'Loading recipes…',
  recipesLoadError: 'Could not load the recipes.',
  equipmentSummary: (ticked: number, total: number) =>
    `My equipment (${ticked} of ${total})`,
  equipmentGroup: 'I have:',
  equipmentLabels: {
    stovetop: 'Stovetop',
    oven: 'Oven',
    microwave: 'Microwave',
    'air-fryer': 'Air fryer',
    'rice-cooker': 'Rice cooker',
    'slow-cooker': 'Slow cooker / Crock-Pot',
    kettle: 'Kettle',
    toaster: 'Toaster',
  } satisfies Record<Equipment, string>,
  recipesList: 'Recipes',
  matchCount: (count: number) => {
    if (count === 0) {
      return 'No recipes match your equipment. Tick more equipment above.'
    }
    return count === 1
      ? '1 recipe matches your equipment'
      : `${count} recipes match your equipment`
  },
  haveCount: (have: number, total: number) =>
    `You have ${have} of ${total} ingredients`,
  missing: (names: string[]) => `Missing: ${names.join(', ')}`,
  notEnough: 'not enough',
  usesUp: (entries: string[]) => `Uses up: ${entries.join(', ')}`,
  expiresToday: 'expires today',
  expiresTomorrow: 'expires tomorrow',
  expiresIn: (days: number) => `expires in ${days} days`,
  showMore: 'Show more',
  showSteps: 'Show steps',
  hideSteps: 'Hide steps',
  ingredientsList: 'Ingredients',
  stepsList: 'Steps',
  serves: (servings: number) => `Serves ${servings}`,
  needs: (names: string[]) => `Needs: ${names.join(', ')}`,
  noEquipment: 'No equipment needed',
  cookedButton: 'I cooked this',
  previewTitle: 'Update your pantry?',
  retryNotice:
    'Some changes from your last try were already saved, so these amounts start from your pantry as it is now.',
  nothingToUpdate: 'There is nothing in your pantry to update for this recipe.',
  changeLine: (name: string, used: string, left: string) =>
    `${name}: use ${used} (${left})`,
  usedUp: 'used up, will be removed',
  left: (amount: string) => `${amount} left`,
  noteNotInPantry: (name: string) =>
    `${name}: not in your pantry, so nothing was changed.`,
  noteUnitMismatch: (name: string) =>
    `${name}: your pantry measures it in a different unit, so it was left alone.`,
  noteNotEnough: (name: string, short: string) =>
    `${name}: you were ${short} short. Everything you had is used up.`,
  confirm: 'Confirm',
  cancel: 'Cancel',
  close: 'Close',
  savedAll: 'Pantry updated.',
  savedSome: (names: string[]) =>
    `Some changes could not be saved: ${names.join(', ')}. The rest were saved.`,
  savedNone: 'Could not save the changes. Check your connection and try again.',
}
