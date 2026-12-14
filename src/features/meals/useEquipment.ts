import { useContext } from 'react'
import {
  EquipmentContext,
  type EquipmentContextValue,
} from './EquipmentContext'

// Components call useEquipment() to read the ticked equipment and to tick or untick
// an item.
export function useEquipment(): EquipmentContextValue {
  const value = useContext(EquipmentContext)
  if (value === null) {
    throw new Error('useEquipment must be used inside an EquipmentProvider')
  }
  return value
}
