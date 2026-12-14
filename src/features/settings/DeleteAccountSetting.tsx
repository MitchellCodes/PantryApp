import { useState } from 'react'
import { settingsStrings } from './strings'
import { useDeleteAccount } from './useDeleteAccount'

// "Delete my account and data": a button that opens a confirmation step, then runs
// the deletion flow from useDeleteAccount. This component only shows state and
// forwards clicks; the order of the steps lives in the hook.
export function DeleteAccountSetting() {
  const { state, deleteAccount } = useDeleteAccount()
  // Whether the confirmation step is open (local to this screen).
  const [confirming, setConfirming] = useState(false)
  const strings = settingsStrings.deleteAccount
  const working = state.status === 'working'

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => {
          setConfirming(true)
        }}
      >
        {strings.open}
      </button>
    )
  }

  return (
    <div>
      <p>{strings.question}</p>
      <p>{strings.explanation}</p>
      <button
        type="button"
        disabled={working}
        onClick={() => void deleteAccount()}
      >
        {strings.confirm}
      </button>
      <button
        type="button"
        disabled={working}
        onClick={() => {
          setConfirming(false)
        }}
      >
        {strings.cancel}
      </button>
      {working && <p role="status">{strings.working}</p>}
      {state.status === 'failed' && (
        <p role="alert">{strings.failed[state.step]}</p>
      )}
    </div>
  )
}
