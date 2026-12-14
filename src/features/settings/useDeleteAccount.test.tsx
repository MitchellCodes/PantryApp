import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { FAKE_USER, FakeAuthService } from '../../data/auth/FakeAuthService'
import { InMemoryPantryRepository } from '../../data/pantry/InMemoryPantryRepository'
import { AuthProvider } from '../auth/AuthProvider'
import { PantryProvider } from '../pantry/PantryProvider'
import { useDeleteAccount } from './useDeleteAccount'

// These tests are written before the hook exists (they fail until it is written).
// useDeleteAccount runs the account deletion flow in a fixed order:
//   1. reauthenticateWithGoogle()  2. removeAll() (the pantry data)  3. deleteAccount()
// Data is removed before the account because the security rules only let a signed-in
// user delete their own documents. Each test pins down one path through the flow.
// The real services are replaced by the fake auth service and the in-memory
// repository; vi.spyOn records which of their methods were called, and in what order.

function setup(options: { reauthenticates?: boolean } = {}) {
  const auth = new FakeAuthService({
    initialUser: FAKE_USER,
    reauthenticates: options.reauthenticates ?? true,
  })
  const repo = new InMemoryPantryRepository()
  const reauthenticate = vi.spyOn(auth, 'reauthenticateWithGoogle')
  const removeAll = vi.spyOn(repo, 'removeAll')
  const deleteAccount = vi.spyOn(auth, 'deleteAccount')

  // Records every sign-in state change, so tests can tell whether the user was
  // signed out (null) or is still signed in.
  const authStates: unknown[] = []
  auth.onAuthStateChanged((user) => authStates.push(user))

  const wrapper = ({ children }: { children: ReactNode }) => (
    <AuthProvider service={auth}>
      <PantryProvider repository={repo}>{children}</PantryProvider>
    </AuthProvider>
  )
  const view = renderHook(() => useDeleteAccount(), { wrapper })

  return { view, reauthenticate, removeAll, deleteAccount, authStates }
}

// Position of a spy's first call in the global call order (NaN if never called, so
// an order comparison fails rather than passing by accident).
function firstCall(spy: { mock: { invocationCallOrder: number[] } }): number {
  return spy.mock.invocationCallOrder[0] ?? Number.NaN
}

describe('useDeleteAccount', () => {
  // Nothing happens until the user asks: no calls, and the status is idle.
  it('starts idle and calls nothing', () => {
    const { view, reauthenticate, removeAll, deleteAccount } = setup()
    expect(view.result.current.state).toEqual({ status: 'idle' })
    expect(reauthenticate).not.toHaveBeenCalled()
    expect(removeAll).not.toHaveBeenCalled()
    expect(deleteAccount).not.toHaveBeenCalled()
  })

  // The happy path: verify, then delete the data, then delete the account, in that
  // order. The user ends up signed out and the status is done.
  it('reauthenticates, removes the data, then deletes the account, in order', async () => {
    const { view, reauthenticate, removeAll, deleteAccount, authStates } =
      setup()

    await act(async () => {
      await view.result.current.deleteAccount()
    })

    expect(reauthenticate).toHaveBeenCalledOnce()
    expect(removeAll).toHaveBeenCalledOnce()
    expect(deleteAccount).toHaveBeenCalledOnce()
    expect(firstCall(reauthenticate)).toBeLessThan(firstCall(removeAll))
    expect(firstCall(removeAll)).toBeLessThan(firstCall(deleteAccount))
    expect(view.result.current.state).toEqual({ status: 'done' })
    expect(authStates.at(-1)).toBeNull()
  })

  // While the steps run the status is "working", and a second call must not start
  // a second deletion. (That the screen disables its button while "working" is
  // tested with the Settings screen, where the button exists.)
  it('is working while running and ignores a second request', async () => {
    const { view, reauthenticate, removeAll, deleteAccount } = setup()
    let finishReauth: (verified: boolean) => void = () => {}
    reauthenticate.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          finishReauth = resolve
        }),
    )

    let first: Promise<void> = Promise.resolve()
    act(() => {
      first = view.result.current.deleteAccount()
    })
    expect(view.result.current.state).toEqual({ status: 'working' })

    await act(async () => {
      await view.result.current.deleteAccount()
    })
    expect(reauthenticate).toHaveBeenCalledOnce()

    await act(async () => {
      finishReauth(true)
      await first
    })
    expect(removeAll).toHaveBeenCalledOnce()
    expect(deleteAccount).toHaveBeenCalledOnce()
  })

  // The user closes the Google popup. This is a cancel, not an error: nothing is
  // deleted, the user stays signed in, and the status is "cancelled" (not "failed", and
  // error shown.
  it('deletes nothing when the user cancels reauthentication', async () => {
    const { view, removeAll, deleteAccount, authStates } = setup({
      reauthenticates: false,
    })

    await act(async () => {
      await view.result.current.deleteAccount()
    })

    expect(removeAll).not.toHaveBeenCalled()
    expect(deleteAccount).not.toHaveBeenCalled()
    expect(authStates.at(-1)).toEqual(FAKE_USER)
    expect(view.result.current.state).toEqual({ status: 'cancelled' })
  })

  // Reauthentication really fails (network error, or a different Google account was
  // picked). Nothing is deleted and the failing step is reported.
  it('deletes nothing and reports the step when reauthentication fails', async () => {
    const { view, reauthenticate, removeAll, deleteAccount, authStates } =
      setup()
    reauthenticate.mockRejectedValue(new Error('user-mismatch'))

    await act(async () => {
      await view.result.current.deleteAccount()
    })

    expect(removeAll).not.toHaveBeenCalled()
    expect(deleteAccount).not.toHaveBeenCalled()
    expect(authStates.at(-1)).toEqual(FAKE_USER)
    expect(view.result.current.state).toEqual({
      status: 'failed',
      step: 'reauthenticate',
    })
  })

  // Deleting the data fails. The account must be kept: deleting it now would leave
  // data behind that nobody could reach or remove.
  it('keeps the account when removing the data fails', async () => {
    const { view, removeAll, deleteAccount, authStates } = setup()
    removeAll.mockRejectedValue(new Error('network'))

    await act(async () => {
      await view.result.current.deleteAccount()
    })

    expect(deleteAccount).not.toHaveBeenCalled()
    expect(authStates.at(-1)).toEqual(FAKE_USER)
    expect(view.result.current.state).toEqual({
      status: 'failed',
      step: 'removeData',
    })
  })

  // The data is gone but deleting the account fails. The failing step is reported so
  // the screen can say the data was already removed.
  it('reports the step when deleting the account fails', async () => {
    const { view, removeAll, deleteAccount } = setup()
    deleteAccount.mockRejectedValue(new Error('requires-recent-login'))

    await act(async () => {
      await view.result.current.deleteAccount()
    })

    expect(removeAll).toHaveBeenCalledOnce()
    expect(view.result.current.state).toEqual({
      status: 'failed',
      step: 'deleteAccount',
    })
  })

  // After a failure the user can try again. The retry runs the whole flow from the
  // start and, once everything works, finishes as done.
  it('can be retried after a failure', async () => {
    const { view, reauthenticate, removeAll, deleteAccount } = setup()
    deleteAccount.mockRejectedValueOnce(new Error('network'))

    await act(async () => {
      await view.result.current.deleteAccount()
    })
    expect(view.result.current.state).toEqual({
      status: 'failed',
      step: 'deleteAccount',
    })

    await act(async () => {
      await view.result.current.deleteAccount()
    })
    expect(reauthenticate).toHaveBeenCalledTimes(2)
    expect(removeAll).toHaveBeenCalledTimes(2)
    expect(deleteAccount).toHaveBeenCalledTimes(2)
    expect(view.result.current.state).toEqual({ status: 'done' })
  })

  // The function the screen calls reports problems through `state`, so it never
  // rejects (an unhandled rejection from a click handler would be invisible).
  it('never rejects, even when a step throws', async () => {
    const { view, removeAll } = setup()
    removeAll.mockRejectedValue(new Error('boom'))

    await act(async () => {
      await expect(view.result.current.deleteAccount()).resolves.toBeUndefined()
    })
  })
})
