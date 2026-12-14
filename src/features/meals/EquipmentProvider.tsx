import { useMemo, useState, type ReactNode } from 'react'
import type { EquipmentStore } from '../../data/equipment/EquipmentStore'
import { EQUIPMENT, type Equipment } from '../../domain/Recipe'
import {
  EquipmentContext,
  type EquipmentContextValue,
} from './EquipmentContext'

interface EquipmentProviderProps {
  store: EquipmentStore
  children: ReactNode
}

// Holds the ticked equipment and saves every change. The first time (nothing saved)
// everything is ticked, so a new user sees all recipes and unticks what they lack.
export function EquipmentProvider({ store, children }: EquipmentProviderProps) {
  // Read the saved choice once, when the provider first renders.
  const [state, setState] = useState(() => {
    const saved = store.load()
    return {
      equipment: saved ?? [...EQUIPMENT],
      hasSavedChoice: saved !== null,
    }
  })

  const value = useMemo<EquipmentContextValue>(
    () => ({
      equipment: state.equipment,
      hasSavedChoice: state.hasSavedChoice,
      toggle: (item: Equipment) => {
        const ticked = state.equipment.includes(item)
        // Rebuilt from the fixed list so the order never depends on click order.
        const next = EQUIPMENT.filter((known) =>
          known === item ? !ticked : state.equipment.includes(known),
        )
        setState({ equipment: next, hasSavedChoice: true })
        store.save(next)
      },
    }),
    [state, store],
  )

  return (
    <EquipmentContext.Provider value={value}>
      {children}
    </EquipmentContext.Provider>
  )
}
