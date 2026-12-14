import type { PantryUnit } from '../../domain/PantryItem'

// "200 g", "15 ml"; a count is just the number ("2").
export function amountText(quantity: number, unit: PantryUnit): string {
  return unit === 'count' ? String(quantity) : `${quantity} ${unit}`
}
