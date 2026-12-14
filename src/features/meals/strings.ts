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
}
