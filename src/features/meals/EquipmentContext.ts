import { createContext } from 'react'
import type { Equipment } from '../../domain/Recipe'

export interface EquipmentContextValue {
  // The equipment the user has ticked, in the fixed equipment order.
  equipment: Equipment[]
  // Whether the user has ever saved a choice (false on a first visit, when everything
  // starts ticked). The Meals screen uses it to decide whether the section starts open.
  hasSavedChoice: boolean
  // Ticks the item if it is unticked, unticks it if it is ticked, and saves the result.
  toggle(item: Equipment): void
}

// A React "context" is a value any component below the provider can read without
// passing it through props. It is null until EquipmentProvider supplies one.
export const EquipmentContext = createContext<EquipmentContextValue | null>(
  null,
)
