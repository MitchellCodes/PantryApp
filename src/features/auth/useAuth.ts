import { useContext } from 'react'
import { AuthContext, type AuthContextValue } from './AuthContext'

// Components call useAuth() to read the sign-in state and the signIn/signOut actions.
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (value === null) {
    throw new Error('useAuth must be used inside an AuthProvider')
  }
  return value
}
