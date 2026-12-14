import { useState } from 'react'
import { settingsStrings } from './strings'
import { useDeleteAccount } from './useDeleteAccount'

// "Delete my account and data": a button that opens a confirmation step, then runs
// the deletion flow from useDeleteAccount. This component only shows state and
// forwards clicks; the order of the steps lives in the hook.
export function DeleteAccountSetting() {
  // Whether the confirmation step is open (local to this screen).
  const [confirming, setConfirming] = useState(false)

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => {
          setConfirming(true)
        }}
      >
        {settingsStrings.deleteAccount.open}
      </button>
    )
  }

  return (
    <ConfirmDeletion
      onClose={() => {
        setConfirming(false)
      }}
    />
  )
}

interface ConfirmDeletionProps {
  onClose: () => void
}

// The confirmation step. It owns the hook, so closing it throws away the hook's
// state: reopening starts fresh, with no old message left over.
function ConfirmDeletion({ onClose }: ConfirmDeletionProps) {
  const { state, deleteAccount } = useDeleteAccount()
  const strings = settingsStrings.deleteAccount
  const working = state.status === 'working'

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
      <button type="button" disabled={working} onClick={onClose}>
        {strings.cancel}
      </button>
      {working && <p role="status">{strings.working}</p>}
      {state.status === 'cancelled' && <p role="status">{strings.cancelled}</p>}
      {state.status === 'failed' && (
        <p role="alert">{strings.failed[state.step]}</p>
      )}
    </div>
  )
}
