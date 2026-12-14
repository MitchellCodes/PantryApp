// The app's view of authentication. UI code depends only on this file, never on
// Firebase, so the auth provider can be swapped and tests can use a fake.
// (Like a Java interface: FirebaseAuthService and FakeAuthService both implement it.)

// The signed-in user as a plain data object. Fields from the Google account may be
// absent, so they are nullable.
export interface AppUser {
  uid: string
  displayName: string | null
  email: string | null
  photoUrl: string | null
}

// Call it to stop receiving updates.
export type Unsubscribe = () => void

// Receives the current user, or null when signed out.
export type AuthListener = (user: AppUser | null) => void

export interface AuthService {
  // Opens the Google sign-in popup. Resolves when sign-in finishes or the user
  // cancels the popup (listen with onAuthStateChanged to learn the result).
  // Rejects on real failures such as a network error.
  signInWithGoogle(): Promise<void>

  signOut(): Promise<void>

  // Asks the signed-in user to prove who they are again (the Google popup).
  // Resolves true when verified, false when the user cancels the popup. Rejects on
  // real failures (network error, or the user picked a different Google account)
  // and when nobody is signed in. Call it right before deleteAccount().
  reauthenticateWithGoogle(): Promise<boolean>

  // Permanently deletes the app's record of the signed-in user (not their Google
  // account). On success the user is signed out, so listeners receive null. Rejects
  // when nobody is signed in, or when Firebase requires a more recent sign-in.
  deleteAccount(): Promise<void>

  // Subscribes to sign-in state. The listener is not called until the service has
  // worked out the initial state (a returning user is restored asynchronously), so
  // "no call yet" means "still loading". After that it is called on every change.
  onAuthStateChanged(listener: AuthListener): Unsubscribe
}
