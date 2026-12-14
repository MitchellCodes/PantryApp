// Vitest works like JUnit: describe groups tests, it is one test, expect is an
// assertion. vi.fn() creates a mock listener that records how it was called
// (like a Mockito mock).
import { describe, expect, it, vi } from 'vitest'
import type { AppUser } from './AuthService'
import { FAKE_USER, FakeAuthService } from './FakeAuthService'
import { toAppUser } from './FirebaseAuthService'

// Why test a fake? It stands in for Firebase in every later UI test. If it behaved
// differently from the real service, those tests would pass while the real app
// broke. These tests pin down the contract that AuthService promises, which the
// real implementation has to match as well.
describe('FakeAuthService', () => {
  // A new fake calls a new subscriber right away with null, exactly once.
  // Covers the signed-out state.
  it('reports signed out immediately by default', () => {
    const listener = vi.fn()
    new FakeAuthService().onAuthStateChanged(listener)
    expect(listener).toHaveBeenCalledExactlyOnceWith(null)
  })

  // Same, but starting signed in: the listener receives the user.
  // Covers a returning user being restored.
  it('reports the initial user', () => {
    const listener = vi.fn()
    new FakeAuthService({ initialUser: FAKE_USER }).onAuthStateChanged(listener)
    expect(listener).toHaveBeenCalledExactlyOnceWith(FAKE_USER)
  })

  // The "still loading" contract: with resolved: false the listener stays silent
  // until resolveInitialState() is called, then is called exactly once. The
  // loading screen in the UI depends on this.
  it('does not call the listener while loading, then calls it once resolved', () => {
    const service = new FakeAuthService({ resolved: false })
    const listener = vi.fn()
    service.onAuthStateChanged(listener)
    expect(listener).not.toHaveBeenCalled()

    service.resolveInitialState(FAKE_USER)
    expect(listener).toHaveBeenCalledExactlyOnceWith(FAKE_USER)
  })

  // The normal flow: signing in delivers the user, signing out delivers null.
  it('signs in and out, notifying listeners', async () => {
    const service = new FakeAuthService()
    const listener = vi.fn()
    service.onAuthStateChanged(listener)

    await service.signInWithGoogle()
    expect(listener).toHaveBeenLastCalledWith(FAKE_USER)

    await service.signOut()
    expect(listener).toHaveBeenLastCalledWith(null)
  })

  // signInUser controls who gets signed in, so later tests can use a user with
  // specific fields (for example, no display name).
  it('signs in as the configured user', async () => {
    const other: AppUser = { ...FAKE_USER, uid: 'other', displayName: null }
    const service = new FakeAuthService({ signInUser: other })
    const listener = vi.fn()
    service.onAuthStateChanged(listener)
    await service.signInWithGoogle()
    expect(listener).toHaveBeenLastCalledWith(other)
  })

  // After calling the function that onAuthStateChanged returns, later changes no
  // longer reach the listener. This lets a React component clean up on unmount
  // and avoid updating state after it is gone.
  it('stops notifying after unsubscribe', async () => {
    const service = new FakeAuthService()
    const listener = vi.fn()
    const unsubscribe = service.onAuthStateChanged(listener)
    unsubscribe()
    listener.mockClear()

    await service.signInWithGoogle()
    expect(listener).not.toHaveBeenCalled()
  })

  // Someone who subscribes after sign-in still gets the current user immediately,
  // without waiting for another change. A component that mounts later needs this.
  it('a late subscriber sees the current user', async () => {
    const service = new FakeAuthService()
    await service.signInWithGoogle()
    const listener = vi.fn()
    service.onAuthStateChanged(listener)
    expect(listener).toHaveBeenCalledExactlyOnceWith(FAKE_USER)
  })
})

// Account deletion contract: reauthenticate, then delete. Added for the account
// deletion feature; the tests above are unchanged.
describe('FakeAuthService account deletion', () => {
  // Normal case: a signed-in user is verified again.
  it('reauthenticates a signed-in user', async () => {
    const service = new FakeAuthService({ initialUser: FAKE_USER })
    await expect(service.reauthenticateWithGoogle()).resolves.toBe(true)
  })

  // Cancelling the popup is not an error: it resolves false. (That the caller then
  // deletes nothing is tested with the delete-account hook, which owns that flow.)
  it('resolves false when the user cancels reauthentication', async () => {
    const service = new FakeAuthService({
      initialUser: FAKE_USER,
      reauthenticates: false,
    })
    await expect(service.reauthenticateWithGoogle()).resolves.toBe(false)
  })

  // Nobody to verify: a real failure, not a cancel.
  it('rejects reauthentication when signed out', async () => {
    await expect(
      new FakeAuthService().reauthenticateWithGoogle(),
    ).rejects.toThrow('Not signed in')
  })

  // Deleting the account signs the user out, so listeners (and the UI) see null.
  it('deleting the account signs the user out', async () => {
    const service = new FakeAuthService({ initialUser: FAKE_USER })
    const listener = vi.fn()
    service.onAuthStateChanged(listener)

    await service.deleteAccount()
    expect(listener).toHaveBeenLastCalledWith(null)
  })

  // Nothing to delete when signed out.
  it('rejects deleting the account when signed out', async () => {
    await expect(new FakeAuthService().deleteAccount()).rejects.toThrow(
      'Not signed in',
    )
  })
})

// toAppUser (in FirebaseAuthService.ts) turns Firebase's user object into our
// plain AppUser. FirebaseAuthService itself (popup, init on first use, ignoring a
// closed popup) has no automated test: that would need mocking Firebase or the
// real service, so only real sign-in with .env.local can verify it.
describe('toAppUser', () => {
  // Each field lands in the right place; Firebase's photoURL becomes photoUrl.
  it('maps Firebase user fields to AppUser, renaming photoURL', () => {
    expect(
      toAppUser({
        uid: 'u1',
        displayName: 'Ada',
        email: 'ada@example.com',
        photoURL: 'https://example.com/a.png',
      }),
    ).toEqual({
      uid: 'u1',
      displayName: 'Ada',
      email: 'ada@example.com',
      photoUrl: 'https://example.com/a.png',
    })
  })

  // A Google account may have no name, email or photo. Those must come through as
  // null, not undefined or a crash.
  it('keeps missing fields as null', () => {
    expect(
      toAppUser({ uid: 'u2', displayName: null, email: null, photoURL: null }),
    ).toEqual({ uid: 'u2', displayName: null, email: null, photoUrl: null })
  })
})
