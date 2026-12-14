import { useCallback, useRef, useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { usePantry } from '../pantry/usePantry'

// Which of the three steps failed, so the screen can say what happened:
// - reauthenticate: nothing was deleted
// - removeData: the pantry data may be partly deleted; the account still exists
// - deleteAccount: the data is gone but the account still exists
export type DeleteAccountStep =
  'reauthenticate' | 'removeData' | 'deleteAccount'

export type DeleteAccountState =
  | { status: 'idle' } // nothing has been run yet
  | { status: 'cancelled' } // the user closed the Google popup; nothing was deleted
  | { status: 'working' }
  | { status: 'done' } // account deleted; the user is now signed out
  | { status: 'failed'; step: DeleteAccountStep }

export interface DeleteAccount {
  state: DeleteAccountState
  // Runs the whole flow. Never rejects: problems are reported through `state`.
  deleteAccount(): Promise<void>
}

// Runs the account deletion flow in a fixed order:
//   1. reauthenticate (the Google popup), 2. delete the pantry data, 3. delete the
//   account. Data goes before the account because the security rules only let a
//   signed-in user delete their own documents. Any failure stops the flow, so the
//   account is never deleted while data removal is unfinished.
export function useDeleteAccount(): DeleteAccount {
  const auth = useAuth()
  const pantry = usePantry()
  const [state, setState] = useState<DeleteAccountState>({ status: 'idle' })

  // A ref changes immediately (state only updates on the next render), so a
  // double click cannot start two deletions.
  const running = useRef(false)

  const { reauthenticate, deleteAccount: removeAccount } = auth
  const { removeAll } = pantry

  const deleteAccount = useCallback(async () => {
    if (running.current) return
    running.current = true
    setState({ status: 'working' })

    let step: DeleteAccountStep = 'reauthenticate'
    try {
      const verified = await reauthenticate()
      if (!verified) {
        // The user closed the popup: not an error, and nothing is deleted. A
        // separate status lets the screen tell them so.
        setState({ status: 'cancelled' })
        return
      }
      step = 'removeData'
      await removeAll()
      step = 'deleteAccount'
      await removeAccount()
      setState({ status: 'done' })
    } catch {
      setState({ status: 'failed', step })
    } finally {
      running.current = false
    }
  }, [reauthenticate, removeAll, removeAccount])

  return { state, deleteAccount }
}
