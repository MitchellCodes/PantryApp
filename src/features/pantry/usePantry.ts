import { useContext } from 'react'
import { PantryContext, type PantryContextValue } from './PantryContext'

// Components call usePantry() to read the item list and its status, and to
// add, update or remove items.
export function usePantry(): PantryContextValue {
  const value = useContext(PantryContext)
  if (value === null) {
    throw new Error('usePantry must be used inside a PantryProvider')
  }
  return value
}
