import { describe, expect, it, vi } from 'vitest'
import type { AppUser } from './AuthService'
import { FAKE_USER, FakeAuthService } from './FakeAuthService'
import { toAppUser } from './FirebaseAuthService'

describe('FakeAuthService', () => {
  it('reports signed out immediately by default', () => {
    const listener = vi.fn()
    new FakeAuthService().onAuthStateChanged(listener)
    expect(listener).toHaveBeenCalledExactlyOnceWith(null)
  })

  it('reports the initial user', () => {
    const listener = vi.fn()
    new FakeAuthService({ initialUser: FAKE_USER }).onAuthStateChanged(listener)
    expect(listener).toHaveBeenCalledExactlyOnceWith(FAKE_USER)
  })

  it('does not call the listener while loading, then calls it once resolved', () => {
    const service = new FakeAuthService({ resolved: false })
    const listener = vi.fn()
    service.onAuthStateChanged(listener)
    expect(listener).not.toHaveBeenCalled()

    service.resolveInitialState(FAKE_USER)
    expect(listener).toHaveBeenCalledExactlyOnceWith(FAKE_USER)
  })

  it('signs in and out, notifying listeners', async () => {
    const service = new FakeAuthService()
    const listener = vi.fn()
    service.onAuthStateChanged(listener)

    await service.signInWithGoogle()
    expect(listener).toHaveBeenLastCalledWith(FAKE_USER)

    await service.signOut()
    expect(listener).toHaveBeenLastCalledWith(null)
  })

  it('signs in as the configured user', async () => {
    const other: AppUser = { ...FAKE_USER, uid: 'other', displayName: null }
    const service = new FakeAuthService({ signInUser: other })
    const listener = vi.fn()
    service.onAuthStateChanged(listener)
    await service.signInWithGoogle()
    expect(listener).toHaveBeenLastCalledWith(other)
  })

  it('stops notifying after unsubscribe', async () => {
    const service = new FakeAuthService()
    const listener = vi.fn()
    const unsubscribe = service.onAuthStateChanged(listener)
    unsubscribe()
    listener.mockClear()

    await service.signInWithGoogle()
    expect(listener).not.toHaveBeenCalled()
  })

  it('a late subscriber sees the current user', async () => {
    const service = new FakeAuthService()
    await service.signInWithGoogle()
    const listener = vi.fn()
    service.onAuthStateChanged(listener)
    expect(listener).toHaveBeenCalledExactlyOnceWith(FAKE_USER)
  })
})

describe('toAppUser', () => {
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

  it('keeps missing fields as null', () => {
    expect(
      toAppUser({ uid: 'u2', displayName: null, email: null, photoURL: null }),
    ).toEqual({ uid: 'u2', displayName: null, email: null, photoUrl: null })
  })
})
