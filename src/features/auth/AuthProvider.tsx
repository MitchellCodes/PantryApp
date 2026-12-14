import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { AuthService } from '../../data/auth/AuthService'
import {
  AuthContext,
  type AuthContextValue,
  type AuthState,
} from './AuthContext'

interface AuthProviderProps {
  service: AuthService
  children: ReactNode
}

// Subscribes to the AuthService and shares the result with the whole app.
// The service is passed in, so the real app gives it Firebase and tests give it a fake.
export function AuthProvider({ service, children }: AuthProviderProps) {
  const [state, setState] = useState<AuthState>({ status: 'loading' })

  // Runs after the first render. The function it returns is the cleanup React
  // calls when the provider goes away: here it unsubscribes the listener.
  useEffect(() => {
    return service.onAuthStateChanged((user) => {
      setState(user ? { status: 'signedIn', user } : { status: 'signedOut' })
    })
  }, [service])

  // useMemo keeps the same object between renders unless state or service
  // changed, so consumers do not re-render needlessly.
  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      signIn: () => service.signInWithGoogle(),
      signOut: () => service.signOut(),
      reauthenticate: () => service.reauthenticateWithGoogle(),
      deleteAccount: () => service.deleteAccount(),
    }),
    [state, service],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
