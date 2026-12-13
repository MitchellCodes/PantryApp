import { useMemo, type ReactNode } from 'react'
import type { PantryRepository } from '../../data/pantry/PantryRepository'
import { useAuth } from '../auth/useAuth'
import { PantryProvider } from './PantryProvider'

interface UserPantryProviderProps {
  // Builds the repository for one user. The real app passes the Firestore version.
  createRepository: (uid: string) => PantryRepository
  children: ReactNode
}

// Connects sign-in to the pantry: once someone is signed in it creates a repository
// for their uid and provides it; when signed out or loading there is no pantry.
export function UserPantryProvider({
  createRepository,
  children,
}: UserPantryProviderProps) {
  const auth = useAuth()
  const uid = auth.status === 'signedIn' ? auth.user.uid : null

  // One repository per uid, so a different user gets a fresh one.
  const repository = useMemo(
    () => (uid === null ? null : createRepository(uid)),
    [uid, createRepository],
  )

  if (repository === null) {
    return <>{children}</>
  }
  return <PantryProvider repository={repository}>{children}</PantryProvider>
}
