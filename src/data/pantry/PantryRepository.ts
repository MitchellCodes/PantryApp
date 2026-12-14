// The app's view of pantry storage. UI code and domain/ depend only on this file,
// never on Firebase, so the database can be swapped and tests can use an in-memory
// fake. (Like a Java interface: a Firestore class and a fake class both implement it.)
//
// A repository instance belongs to one signed-in user: the implementation is created
// with that user's uid, so these methods never take a user id.

import type { NewPantryItem, PantryItem } from '../../domain/PantryItem'
import type { Unsubscribe } from '../auth/AuthService'

// Receives the user's complete, current list of items (in no guaranteed order).
export type PantryItemsListener = (items: PantryItem[]) => void

// Receives a storage failure (e.g. permission denied, network) from a live query.
export type PantryErrorListener = (error: Error) => void

export interface PantryRepository {
  // Live query: calls onItems with the full list soon after subscribing, and again
  // after every change (including changes made on another device). Call the returned
  // function to stop. Failures go to onError and end the subscription.
  subscribe(
    onItems: PantryItemsListener,
    onError: PantryErrorListener,
  ): Unsubscribe

  // Stores a new item and resolves with it, including its newly assigned id.
  add(item: NewPantryItem): Promise<PantryItem>

  // Replaces the stored item with the same id. Rejects if no such item exists.
  update(item: PantryItem): Promise<void>

  // Deletes the item with this id. Resolves normally if it is already gone.
  remove(id: string): Promise<void>

  // Deletes every item this user has stored, including any that the app can no
  // longer read, and resolves when all are gone. Used when the user deletes their
  // account. Resolves normally if there is nothing to delete. If it rejects partway,
  // some items may already be deleted; calling it again deletes the rest.
  removeAll(): Promise<void>
}
