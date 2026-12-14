// Checks the bundled recipe data (the JSON file, read as untrusted `unknown`) and
// either returns it typed as a RecipeBook or lists every problem found. Pure
// TypeScript: no React, no browser. See validateRecipeBook.test.ts for the rules.

import type { PantryUnit } from './PantryItem'
import { EQUIPMENT, type RecipeBook } from './Recipe'

// What is wrong, as a code. Wording would live with whoever shows the errors.
export type RecipeBookErrorCode =
  | 'invalidType' // missing, or not the kind of value expected
  | 'empty' // blank text, or a list that must have entries
  | 'invalidId' // not lowercase words joined by single hyphens
  | 'duplicateId'
  | 'duplicateName' // a name or alias that belongs to two different ingredients
  | 'unknownIngredient' // a recipe line uses an id that is not in the file
  | 'duplicateIngredient' // the same ingredient listed twice in one recipe
  | 'unknownEquipment'
  | 'unknownUnit'
  | 'notPositive'
  | 'notWhole'

// Where the problem is, such as "recipes[2].ingredients[0].ingredientId". An empty
// path means the whole input.
export interface RecipeBookError {
  path: string
  code: RecipeBookErrorCode
}

// A discriminated union (like a Java sealed interface): checking `ok` tells the
// compiler whether `book` or `errors` exists.
export type RecipeBookValidationResult =
  { ok: true; book: RecipeBook } | { ok: false; errors: RecipeBookError[] }

const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
const UNITS: readonly string[] = ['g', 'ml', 'count'] satisfies PantryUnit[]
const KNOWN_EQUIPMENT: readonly string[] = EQUIPMENT

type Record_ = Record<string, unknown>

// A plain object (not null, not an array).
function isRecord(value: unknown): value is Record_ {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

// The form used to compare names: no case, no surrounding or repeated spaces.
function normalizeName(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ')
}

// Collects the errors as the checks run.
class Errors {
  readonly list: RecipeBookError[] = []
  add(path: string, code: RecipeBookErrorCode): void {
    this.list.push({ path, code })
  }
}

// Checks a field that must be non-blank text.
function checkText(errors: Errors, path: string, value: unknown): void {
  if (typeof value !== 'string') errors.add(path, 'invalidType')
  else if (value.trim() === '') errors.add(path, 'empty')
}

// Checks an id's format. Returns true when it is usable as an id.
function checkIdFormat(errors: Errors, path: string, value: unknown): boolean {
  if (typeof value !== 'string') {
    errors.add(path, 'invalidType')
    return false
  }
  if (!ID_PATTERN.test(value)) {
    errors.add(path, 'invalidId')
    return false
  }
  return true
}

// Checks the ingredient list. Returns the set of ingredient ids, or null when the
// list is too damaged to check recipe lines against it (not a list, an entry that is
// not an object, or an id that is not usable). Reporting "unknown ingredient" for every
// line would only add noise to the real error.
function checkIngredients(errors: Errors, value: unknown): Set<string> | null {
  if (!Array.isArray(value)) {
    errors.add('ingredients', 'invalidType')
    return null
  }

  const ids = new Set<string>()
  // Which ingredient (by position) first used each normalized name or alias.
  const nameOwner = new Map<string, number>()
  let usable = true

  value.forEach((entry: unknown, index) => {
    const base = `ingredients[${index}]`
    if (!isRecord(entry)) {
      errors.add(base, 'invalidType')
      usable = false
      return
    }

    if (checkIdFormat(errors, `${base}.id`, entry.id)) {
      const id = entry.id as string
      if (ids.has(id)) errors.add(`${base}.id`, 'duplicateId')
      ids.add(id)
    } else {
      usable = false
    }

    // Reports a name or alias that another ingredient already claimed.
    const claim = (path: string, text: string): void => {
      const key = normalizeName(text)
      const owner = nameOwner.get(key)
      if (owner === undefined) nameOwner.set(key, index)
      else if (owner !== index) errors.add(path, 'duplicateName')
    }

    checkText(errors, `${base}.name`, entry.name)
    if (isNonBlankString(entry.name)) claim(`${base}.name`, entry.name)

    if (!Array.isArray(entry.aliases)) {
      errors.add(`${base}.aliases`, 'invalidType')
    } else {
      entry.aliases.forEach((alias: unknown, aliasIndex) => {
        const path = `${base}.aliases[${aliasIndex}]`
        checkText(errors, path, alias)
        if (isNonBlankString(alias)) claim(path, alias)
      })
    }

    if (typeof entry.staple !== 'boolean') {
      errors.add(`${base}.staple`, 'invalidType')
    }
  })

  return usable ? ids : null
}

// Checks one line of a recipe ("200 g of rice").
function checkRecipeLine(
  errors: Errors,
  path: string,
  line: unknown,
  ingredientIds: Set<string> | null,
  usedIngredients: Set<string>,
): void {
  if (!isRecord(line)) {
    errors.add(path, 'invalidType')
    return
  }

  const idPath = `${path}.ingredientId`
  if (typeof line.ingredientId !== 'string') {
    errors.add(idPath, 'invalidType')
  } else if (ingredientIds !== null && !ingredientIds.has(line.ingredientId)) {
    errors.add(idPath, 'unknownIngredient')
  } else if (usedIngredients.has(line.ingredientId)) {
    errors.add(idPath, 'duplicateIngredient')
  } else {
    usedIngredients.add(line.ingredientId)
  }

  const quantityPath = `${path}.quantity`
  const { quantity, unit } = line
  let quantityOk = false
  if (typeof quantity !== 'number' || !Number.isFinite(quantity)) {
    errors.add(quantityPath, 'invalidType')
  } else if (quantity <= 0) {
    errors.add(quantityPath, 'notPositive')
  } else {
    quantityOk = true
  }

  if (typeof unit !== 'string') {
    errors.add(`${path}.unit`, 'invalidType')
  } else if (!UNITS.includes(unit)) {
    errors.add(`${path}.unit`, 'unknownUnit')
  } else if (
    unit === 'count' &&
    quantityOk &&
    !Number.isInteger(quantity as number)
  ) {
    errors.add(quantityPath, 'notWhole')
  }
}

function checkRecipe(
  errors: Errors,
  index: number,
  recipe: unknown,
  ingredientIds: Set<string> | null,
  recipeIds: Set<string>,
): void {
  const base = `recipes[${index}]`
  if (!isRecord(recipe)) {
    errors.add(base, 'invalidType')
    return
  }

  if (checkIdFormat(errors, `${base}.id`, recipe.id)) {
    const id = recipe.id as string
    if (recipeIds.has(id)) errors.add(`${base}.id`, 'duplicateId')
    recipeIds.add(id)
  }

  checkText(errors, `${base}.name`, recipe.name)

  const { servings } = recipe
  if (typeof servings !== 'number' || !Number.isFinite(servings)) {
    errors.add(`${base}.servings`, 'invalidType')
  } else if (servings <= 0) {
    errors.add(`${base}.servings`, 'notPositive')
  } else if (!Number.isInteger(servings)) {
    errors.add(`${base}.servings`, 'notWhole')
  }

  const linesPath = `${base}.ingredients`
  if (!Array.isArray(recipe.ingredients)) {
    errors.add(linesPath, 'invalidType')
  } else if (recipe.ingredients.length === 0) {
    errors.add(linesPath, 'empty')
  } else {
    const used = new Set<string>()
    recipe.ingredients.forEach((line: unknown, lineIndex) => {
      checkRecipeLine(
        errors,
        `${linesPath}[${lineIndex}]`,
        line,
        ingredientIds,
        used,
      )
    })
  }

  const equipmentPath = `${base}.equipment`
  if (!Array.isArray(recipe.equipment)) {
    errors.add(equipmentPath, 'invalidType')
  } else {
    recipe.equipment.forEach((item: unknown, itemIndex) => {
      const path = `${equipmentPath}[${itemIndex}]`
      if (typeof item !== 'string') errors.add(path, 'invalidType')
      else if (!KNOWN_EQUIPMENT.includes(item)) {
        errors.add(path, 'unknownEquipment')
      }
    })
  }

  const stepsPath = `${base}.steps`
  if (!Array.isArray(recipe.steps)) {
    errors.add(stepsPath, 'invalidType')
  } else if (recipe.steps.length === 0) {
    errors.add(stepsPath, 'empty')
  } else {
    recipe.steps.forEach((step: unknown, stepIndex) => {
      checkText(errors, `${stepsPath}[${stepIndex}]`, step)
    })
  }
}

export function validateRecipeBook(data: unknown): RecipeBookValidationResult {
  const errors = new Errors()

  if (!isRecord(data)) {
    errors.add('', 'invalidType')
    return { ok: false, errors: errors.list }
  }

  const ingredientIds = checkIngredients(errors, data.ingredients)

  if (!Array.isArray(data.recipes)) {
    errors.add('recipes', 'invalidType')
  } else {
    const recipeIds = new Set<string>()
    data.recipes.forEach((recipe: unknown, index) => {
      checkRecipe(errors, index, recipe, ingredientIds, recipeIds)
    })
  }

  if (errors.list.length > 0) {
    return { ok: false, errors: errors.list }
  }
  return { ok: true, book: data as unknown as RecipeBook }
}
