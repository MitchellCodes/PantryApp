import type {
  AppUser,
  AuthListener,
  AuthService,
  Unsubscribe,
} from './AuthService'

export const FAKE_USER: AppUser = {
  uid: 'fake-uid',
  displayName: 'Test User',
  email: 'test@example.com',
  photoUrl: null,
}

interface FakeAuthOptions {
  // Whether the initial state is already known. false simulates "still loading"
  // until resolveInitialState() is called.
  resolved?: boolean
  // Who is signed in at the start.
  initialUser?: AppUser | null
  // Who signInWithGoogle() signs in.
  signInUser?: AppUser
}

// In-memory AuthService for tests. No network, no Firebase.
export class FakeAuthService implements AuthService {
  private resolved: boolean
  private user: AppUser | null
  private readonly signInUser: AppUser
  private readonly listeners = new Set<AuthListener>()

  constructor(options: FakeAuthOptions = {}) {
    this.resolved = options.resolved ?? true
    this.user = options.initialUser ?? null
    this.signInUser = options.signInUser ?? FAKE_USER
  }

  signInWithGoogle(): Promise<void> {
    this.setUser(this.signInUser)
    return Promise.resolve()
  }

  signOut(): Promise<void> {
    this.setUser(null)
    return Promise.resolve()
  }

  onAuthStateChanged(listener: AuthListener): Unsubscribe {
    this.listeners.add(listener)
    if (this.resolved) {
      listener(this.user)
    }
    return () => {
      this.listeners.delete(listener)
    }
  }

  // Test helper: finish the "loading" phase with the given user.
  resolveInitialState(user: AppUser | null): void {
    this.resolved = true
    this.setUser(user)
  }

  private setUser(user: AppUser | null): void {
    this.resolved = true
    this.user = user
    for (const listener of [...this.listeners]) {
      listener(user)
    }
  }
}
