import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PantryRepository } from '../../data/pantry/PantryRepository'
import {
  PantryContext,
  type PantryContextValue,
  type PantryState,
} from './PantryContext'

interface PantryProviderProps {
  // The signed-in user's repository. The parent creates one per user, so when the
  // user changes the provider switches to the new one. The real app passes the
  // Firestore version and tests pass the in-memory fake.
  repository: PantryRepository
  children: ReactNode
}

// Subscribes to the repository's live query and shares the list with the app.
export function PantryProvider({ repository, children }: PantryProviderProps) {
  const [state, setState] = useState<PantryState>({ status: 'loading' })

  // Runs after render and again whenever `repository` changes. The function it
  // returns is the cleanup: it stops the old subscription before a new one starts
  // and when the provider goes away.
  useEffect(() => {
    // Back to "loading" so one user's items are never shown for another user.
    // (Setting state at the start of an effect is deliberate here.)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ status: 'loading' })
    return repository.subscribe(
      (items) => {
        setState({ status: 'ready', items })
      },
      (error) => {
        setState({ status: 'error', error })
      },
    )
  }, [repository])

  const value = useMemo<PantryContextValue>(
    () => ({
      ...state,
      add: (item) => repository.add(item),
      update: (item) => repository.update(item),
      remove: (id) => repository.remove(id),
      removeAll: () => repository.removeAll(),
    }),
    [state, repository],
  )

  return (
    <PantryContext.Provider value={value}>{children}</PantryContext.Provider>
  )
}
