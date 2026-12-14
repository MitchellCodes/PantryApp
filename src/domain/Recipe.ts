// The shape of the bundled recipe data. Plain data objects: no React, no Firebase.
// (Like Java records: just fields, no behavior.)
//
// The data is two lists: the ingredients the app knows about, and recipes that refer
// to those ingredients by id. Pantry items are matched to ingredients by name (see
// `aliases`), so a recipe never depends on how a user happened to type "milk".

import type { PantryUnit } from './PantryItem'

// The kitchen equipment a recipe can need and a user can own. The list is fixed so
// recipes and the (later) equipment settings can never disagree on spelling.
export const EQUIPMENT = [
  'stovetop',
  'oven',
  'microwave',
  'air-fryer',
  'rice-cooker',
  'slow-cooker',
  'kettle',
  'toaster',
] as const

export type Equipment = (typeof EQUIPMENT)[number]

// Something a recipe can call for, such as milk or rice.
export interface Ingredient {
  // Stable id that recipes refer to, e.g. "milk". Lowercase letters, digits, hyphens.
  id: string
  // Name shown to the user, e.g. "Milk".
  name: string
  // Other names a user might give a pantry item for this ingredient, e.g.
  // "whole milk", "2% milk". The display name is matched too, so it need not repeat.
  aliases: string[]
  // True for things assumed to be in every kitchen (salt, oil, water). Staples never
  // count as missing and do not affect a recipe's score.
  staple: boolean
}

// One line of a recipe: how much of an ingredient it needs.
export interface RecipeIngredient {
  // Id of an Ingredient in the same data set.
  ingredientId: string
  // Amount in `unit`; greater than zero.
  quantity: number
  // The same small fixed set of units that pantry items use, so amounts compare
  // directly.
  unit: PantryUnit
}

export interface Recipe {
  // Unique id, e.g. "veggie-fried-rice".
  id: string
  name: string
  // How many servings the ingredient amounts make; a whole number, at least 1.
  servings: number
  ingredients: RecipeIngredient[]
  // Every piece of equipment the recipe needs. A recipe is only suggested if the user
  // has all of them. An empty list means no equipment (a no-cook recipe).
  equipment: Equipment[]
  // Method, one step per entry, in order.
  steps: string[]
}

// The whole bundled data set, as stored in the JSON file.
export interface RecipeBook {
  ingredients: Ingredient[]
  recipes: Recipe[]
}
