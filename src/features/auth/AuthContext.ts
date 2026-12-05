import { createContext } from 'react'
import type { AppUser } from '../../data/auth/AuthService'

// Three mutually exclusive situations, like a Java sealed interface with three
// implementations. Checking `status` tells the compiler whether `user` exists.
export type AuthState =
  | { status: 'loading' } // still working out whether someone is signed in
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: AppUser }

export type AuthContextValue = AuthState & {
  signIn(): Promise<void>
  signOut(): Promise<void>
}

// A React "context" is a value any component below the provider can read without
// passing it through props. It is null until AuthProvider supplies one.
export const AuthContext = createContext<AuthContextValue | null>(null)
