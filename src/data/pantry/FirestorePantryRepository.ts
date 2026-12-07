import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  updateDoc,
  type CollectionReference,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'
import type { FirebaseConfig } from '../../config/firebaseConfig'
import type {
  NewPantryItem,
  PantryItem,
  PantryLocation,
  PantryUnit,
} from '../../domain/PantryItem'
import type { Unsubscribe } from '../auth/AuthService'
import type {
  PantryErrorListener,
  PantryItemsListener,
  PantryRepository,
} from './PantryRepository'

const LOCATIONS: readonly string[] = [
  'fridge',
  'freezer',
  'pantry',
] satisfies PantryLocation[]
const UNITS: readonly string[] = ['g', 'ml', 'count'] satisfies PantryUnit[]

// Converts one stored Firestore document into a PantryItem, or returns null if it
// does not have the expected shape. Stored data is not trusted: a document written
// by an older app version or by hand must not crash the list, so bad ones are
// skipped. Pure function (no Firebase types), so it is easy to unit test.
export function toPantryItem(
  id: string,
  data: Record<string, unknown>,
): PantryItem | null {
  const { name, category, quantity, unit, location, expiryDate, addedDate } =
    data
  if (
    typeof name !== 'string' ||
    typeof category !== 'string' ||
    typeof quantity !== 'number' ||
    !Number.isFinite(quantity) ||
    typeof unit !== 'string' ||
    !UNITS.includes(unit) ||
    typeof location !== 'string' ||
    !LOCATIONS.includes(location) ||
    (expiryDate !== null && typeof expiryDate !== 'string') ||
    typeof addedDate !== 'string'
  ) {
    return null
  }
  return {
    id,
    name,
    category,
    quantity,
    unit: unit as PantryUnit,
    location: location as PantryLocation,
    expiryDate,
    addedDate,
  }
}

// The fields written to Firestore. Listed explicitly so nothing extra (such as an
// id) is ever stored, and the id lives only in the document path.
function toDocumentData(item: NewPantryItem): DocumentData {
  return {
    name: item.name,
    category: item.category,
    quantity: item.quantity,
    unit: item.unit,
    location: item.location,
    expiryDate: item.expiryDate,
    addedDate: item.addedDate,
  }
}

// Stores one user's items as users/<uid>/pantryItems/<id>, matching firestore.rules,
// which let a signed-in user reach only their own uid's documents.
export class FirestorePantryRepository implements PantryRepository {
  private db: Firestore | null = null
  private readonly getConfig: () => FirebaseConfig
  private readonly uid: string

  // Takes a function that supplies the config, so nothing is read or initialized
  // until the repository is used (no work at import time).
  constructor(getConfig: () => FirebaseConfig, uid: string) {
    this.getConfig = getConfig
    this.uid = uid
  }

  subscribe(
    onItems: PantryItemsListener,
    onError: PantryErrorListener,
  ): Unsubscribe {
    return onSnapshot(
      this.itemsCollection(),
      (snapshot) => {
        const items: PantryItem[] = []
        for (const document of snapshot.docs) {
          const item = toPantryItem(document.id, document.data())
          if (item !== null) items.push(item)
        }
        onItems(items)
      },
      (error) => {
        onError(error)
      },
    )
  }

  async add(item: NewPantryItem): Promise<PantryItem> {
    const reference = await addDoc(this.itemsCollection(), toDocumentData(item))
    return { ...item, id: reference.id }
  }

  // updateDoc fails if the document does not exist, as the interface promises.
  update(item: PantryItem): Promise<void> {
    return updateDoc(doc(this.itemsCollection(), item.id), toDocumentData(item))
  }

  // deleteDoc succeeds even if the document is already gone.
  remove(id: string): Promise<void> {
    return deleteDoc(doc(this.itemsCollection(), id))
  }

  private itemsCollection(): CollectionReference {
    return collection(this.getDb(), 'users', this.uid, 'pantryItems')
  }

  // Initializes Firebase on first use and reuses the app the auth service created.
  private getDb(): Firestore {
    if (this.db === null) {
      const app =
        getApps().length > 0 ? getApp() : initializeApp(this.getConfig())
      this.db = getFirestore(app)
    }
    return this.db
  }
}
