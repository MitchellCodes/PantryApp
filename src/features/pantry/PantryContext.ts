import { createContext } from 'react'
import type { NewPantryItem, PantryItem } from '../../domain/PantryItem'

// What the list is doing right now. Checking `status` tells the compiler which
// other fields exist (like a Java sealed interface).
export type PantryState =
  | { status: 'loading' } // subscribed, first list not received yet
  | { status: 'ready'; items: PantryItem[] }
  | { status: 'error'; error: Error } // the live query failed and has stopped

export type PantryContextValue = PantryState & {
  add(item: NewPantryItem): Promise<PantryItem>
  update(item: PantryItem): Promise<void>
  remove(id: string): Promise<void>
  // Deletes every item the user has stored (used by account deletion).
  removeAll(): Promise<void>
}

// A React "context" is a value any component below the provider can read without
// passing it through props. It is null until PantryProvider supplies one.
export const PantryContext = createContext<PantryContextValue | null>(null)
