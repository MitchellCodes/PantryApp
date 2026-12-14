import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider,
  deleteUser,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signOut,
  type Auth,
} from 'firebase/auth'
import type { FirebaseConfig } from '../../config/firebaseConfig'
import type {
  AppUser,
  AuthListener,
  AuthService,
  Unsubscribe,
} from './AuthService'

// The only fields we read from Firebase's user object. Declared here so toAppUser
// can be tested with plain objects, and Firebase's own User type stays in this file.
interface FirebaseUserLike {
  uid: string
  displayName: string | null
  email: string | null
  photoURL: string | null
}

export function toAppUser(user: FirebaseUserLike): AppUser {
  return {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoUrl: user.photoURL,
  }
}

// Error codes that mean "the user closed or replaced the popup", not a failure.
const CANCELLED_CODES = [
  'auth/popup-closed-by-user',
  'auth/cancelled-popup-request',
]

function isCancelled(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code
  return typeof code === 'string' && CANCELLED_CODES.includes(code)
}

export class FirebaseAuthService implements AuthService {
  private auth: Auth | null = null
  private readonly getConfig: () => FirebaseConfig

  // Takes a function that supplies the config, so nothing is read or initialized
  // until the service is actually used (no work at import time).
  constructor(getConfig: () => FirebaseConfig) {
    this.getConfig = getConfig
  }

  async signInWithGoogle(): Promise<void> {
    try {
      await signInWithPopup(this.getAuth(), new GoogleAuthProvider())
    } catch (error) {
      if (!isCancelled(error)) {
        throw error
      }
    }
  }

  signOut(): Promise<void> {
    return signOut(this.getAuth())
  }

  async reauthenticateWithGoogle(): Promise<boolean> {
    const user = this.getAuth().currentUser
    if (user === null) {
      throw new Error('Not signed in')
    }
    try {
      // Firebase rejects with auth/user-mismatch if a different Google account
      // is chosen in the popup.
      await reauthenticateWithPopup(user, new GoogleAuthProvider())
      return true
    } catch (error) {
      if (isCancelled(error)) {
        return false
      }
      throw error
    }
  }

  async deleteAccount(): Promise<void> {
    const user = this.getAuth().currentUser
    if (user === null) {
      throw new Error('Not signed in')
    }
    await deleteUser(user)
  }

  onAuthStateChanged(listener: AuthListener): Unsubscribe {
    return onAuthStateChanged(this.getAuth(), (user) => {
      listener(user ? toAppUser(user) : null)
    })
  }

  // Initializes Firebase on first use and reuses it afterwards.
  private getAuth(): Auth {
    if (this.auth === null) {
      const app =
        getApps().length > 0 ? getApp() : initializeApp(this.getConfig())
      this.auth = getAuth(app)
    }
    return this.auth
  }
}
