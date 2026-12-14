import type { NewPantryItem, PantryItem } from '../../domain/PantryItem'
import type { Unsubscribe } from '../auth/AuthService'
import type {
  PantryErrorListener,
  PantryItemsListener,
  PantryRepository,
} from './PantryRepository'

// In-memory PantryRepository for tests and UI work without Firebase. It follows the
// same contract as the Firestore version: live updates to every subscriber after
// each change, ids assigned on add, update rejects for a missing item.
export class InMemoryPantryRepository implements PantryRepository {
  private readonly items = new Map<string, PantryItem>()
  private readonly listeners = new Set<PantryItemsListener>()
  private nextId = 1

  constructor(initialItems: PantryItem[] = []) {
    for (const item of initialItems) {
      this.items.set(item.id, { ...item })
    }
  }

  // Like the real service, the first list arrives asynchronously, after subscribe
  // returns. Callers must not assume a synchronous call.
  subscribe(
    onItems: PantryItemsListener,
    // The in-memory store never fails, so errors are never reported.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _onError: PantryErrorListener,
  ): Unsubscribe {
    let active = true
    const listener: PantryItemsListener = (items) => {
      if (active) onItems(items)
    }
    this.listeners.add(listener)
    void Promise.resolve().then(() => {
      if (active) listener(this.snapshot())
    })
    return () => {
      active = false
      this.listeners.delete(listener)
    }
  }

  add(item: NewPantryItem): Promise<PantryItem> {
    const created: PantryItem = { ...item, id: `item-${this.nextId++}` }
    this.items.set(created.id, created)
    this.notify()
    return Promise.resolve({ ...created })
  }

  update(item: PantryItem): Promise<void> {
    if (!this.items.has(item.id)) {
      return Promise.reject(new Error(`No pantry item with id ${item.id}`))
    }
    this.items.set(item.id, { ...item })
    this.notify()
    return Promise.resolve()
  }

  remove(id: string): Promise<void> {
    if (this.items.delete(id)) {
      this.notify()
    }
    return Promise.resolve()
  }

  removeAll(): Promise<void> {
    if (this.items.size > 0) {
      this.items.clear()
      this.notify()
    }
    return Promise.resolve()
  }

  // Copies, so a caller changing a returned item can't change the stored one.
  private snapshot(): PantryItem[] {
    return [...this.items.values()].map((item) => ({ ...item }))
  }

  private notify(): void {
    for (const listener of [...this.listeners]) {
      listener(this.snapshot())
    }
  }
}
