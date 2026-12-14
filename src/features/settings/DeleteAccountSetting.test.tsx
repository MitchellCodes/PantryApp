import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import App from '../../App'
import { LocalStorageThemeStore } from '../../data/theme/LocalStorageThemeStore'
import { FAKE_USER, FakeAuthService } from '../../data/auth/FakeAuthService'
import { InMemoryPantryRepository } from '../../data/pantry/InMemoryPantryRepository'
import { AuthProvider } from '../auth/AuthProvider'
import { PantryProvider } from '../pantry/PantryProvider'
import { UserPantryProvider } from '../pantry/UserPantryProvider'
import { ThemeProvider } from '../theme/ThemeProvider'
import { DeleteAccountSetting } from './DeleteAccountSetting'
import { SettingsScreen } from './SettingsScreen'

// These tests are written before the component exists (they fail until it is
// written). DeleteAccountSetting is the "Delete my account and data" part of the
// Settings screen. The flow logic itself is tested in useDeleteAccount.test.tsx;
// here the tests check what the user sees and can do. Real services are replaced
// by the fake auth service and the in-memory repository, and vi.spyOn records which
// of their methods were called.

const OPEN = 'Delete my account and data'
const CONFIRM = 'Yes, delete my account and data'

function setup(options: { reauthenticates?: boolean } = {}) {
  const auth = new FakeAuthService({
    initialUser: FAKE_USER,
    reauthenticates: options.reauthenticates ?? true,
  })
  const repo = new InMemoryPantryRepository()
  const reauthenticate = vi.spyOn(auth, 'reauthenticateWithGoogle')
  const removeAll = vi.spyOn(repo, 'removeAll')
  const deleteAccount = vi.spyOn(auth, 'deleteAccount')
  const authStates: unknown[] = []
  auth.onAuthStateChanged((user) => authStates.push(user))
  return { auth, repo, reauthenticate, removeAll, deleteAccount, authStates }
}

function renderSetting(auth: FakeAuthService, repo: InMemoryPantryRepository) {
  return render(
    <AuthProvider service={auth}>
      <PantryProvider repository={repo}>
        <DeleteAccountSetting />
      </PantryProvider>
    </AuthProvider>,
  )
}

// Opens the confirmation step and presses the confirming button.
async function confirmDeletion(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: OPEN }))
  await user.click(screen.getByRole('button', { name: CONFIRM }))
}

describe('DeleteAccountSetting', () => {
  // At first only the opening button shows: no confirmation text, and nothing has
  // been deleted.
  it('shows only the delete button at first', () => {
    const { auth, repo, reauthenticate, removeAll, deleteAccount } = setup()
    renderSetting(auth, repo)

    expect(screen.getByRole('button', { name: OPEN })).toBeEnabled()
    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull()
    expect(reauthenticate).not.toHaveBeenCalled()
    expect(removeAll).not.toHaveBeenCalled()
    expect(deleteAccount).not.toHaveBeenCalled()
  })

  // Clicking the button asks first. The text must say what is deleted and that the
  // Google account is not, and still nothing is deleted.
  it('asks for confirmation and explains what is deleted', async () => {
    const user = userEvent.setup()
    const { auth, repo, reauthenticate, removeAll, deleteAccount } = setup()
    renderSetting(auth, repo)

    await user.click(screen.getByRole('button', { name: OPEN }))

    expect(screen.getByText(/permanently deletes/i)).toHaveTextContent(
      /pantry items/i,
    )
    expect(screen.getByText(/permanently deletes/i)).toHaveTextContent(
      /Google account is not affected/i,
    )
    expect(screen.getByRole('button', { name: CONFIRM })).toBeEnabled()
    expect(reauthenticate).not.toHaveBeenCalled()
    expect(removeAll).not.toHaveBeenCalled()
    expect(deleteAccount).not.toHaveBeenCalled()
  })

  // Cancel closes the confirmation, deletes nothing, and the opening button returns.
  it('deletes nothing when the confirmation is cancelled', async () => {
    const user = userEvent.setup()
    const { auth, repo, reauthenticate, removeAll, deleteAccount } = setup()
    renderSetting(auth, repo)

    await user.click(screen.getByRole('button', { name: OPEN }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('button', { name: CONFIRM })).toBeNull()
    expect(screen.getByRole('button', { name: OPEN })).toBeInTheDocument()
    expect(reauthenticate).not.toHaveBeenCalled()
    expect(removeAll).not.toHaveBeenCalled()
    expect(deleteAccount).not.toHaveBeenCalled()
  })

  // Confirming runs the flow: the data and account are deleted and the user is
  // signed out.
  it('deletes the data and the account when confirmed', async () => {
    const user = userEvent.setup()
    const { auth, repo, reauthenticate, removeAll, deleteAccount, authStates } =
      setup()
    renderSetting(auth, repo)

    await confirmDeletion(user)

    expect(reauthenticate).toHaveBeenCalledOnce()
    expect(removeAll).toHaveBeenCalledOnce()
    expect(deleteAccount).toHaveBeenCalledOnce()
    expect(authStates.at(-1)).toBeNull()
  })

  // The whole app, not just the setting: once the account is deleted the user is
  // signed out, the tabs disappear, and the signed-out landing page (the home route)
  // with its sign-in button is shown.
  it('returns to the landing page after the account is deleted', async () => {
    const user = userEvent.setup()
    const { auth } = setup()
    render(
      <AuthProvider service={auth}>
        <UserPantryProvider
          createRepository={() => new InMemoryPantryRepository()}
        >
          <MemoryRouter initialEntries={['/settings']}>
            <App />
          </MemoryRouter>
        </UserPantryProvider>
      </AuthProvider>,
    )

    await confirmDeletion(user)

    expect(
      await screen.findByRole('button', { name: 'Sign in with Google' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
  })

  // While the deletion runs the buttons are disabled (no double submit, no cancel
  // halfway) and a status message says what is happening.
  it('disables the buttons and shows progress while deleting', async () => {
    const user = userEvent.setup()
    const { auth, repo, reauthenticate } = setup()
    let finishReauth: (verified: boolean) => void = () => {}
    reauthenticate.mockImplementation(
      () =>
        new Promise<boolean>((resolve) => {
          finishReauth = resolve
        }),
    )
    renderSetting(auth, repo)

    await confirmDeletion(user)

    expect(screen.getByRole('button', { name: CONFIRM })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Deleting your account…',
    )

    await act(async () => {
      finishReauth(true)
    })
  })

  // The user confirms, then closes the Google popup (not the Cancel button).
  // Nothing is deleted, and a message says so and tells them to pick the account they
  // are currently logged in with. It is not an error alert. The confirmation stays open, so the
  // confirm button is still there and enabled again (it was disabled while working)
  // and they can try again or press Cancel.
  it('says nothing was deleted when the popup is closed', async () => {
    const user = userEvent.setup()
    const { auth, repo, removeAll, deleteAccount } = setup({
      reauthenticates: false,
    })
    renderSetting(auth, repo)

    await confirmDeletion(user)

    expect(removeAll).not.toHaveBeenCalled()
    expect(deleteAccount).not.toHaveBeenCalled()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Nothing was deleted because the Google window was closed. To continue, try again and pick the Google account you are currently logged in with.',
    )
    expect(screen.getByRole('button', { name: CONFIRM })).toBeEnabled()
  })

  // Closing the confirmation with Cancel and opening it again starts fresh: the
  // earlier "nothing was deleted" message must not linger.
  it('forgets an old message when the confirmation is closed and reopened', async () => {
    const user = userEvent.setup()
    const { auth, repo } = setup({ reauthenticates: false })
    renderSetting(auth, repo)

    await confirmDeletion(user)
    expect(screen.getByRole('status')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await user.click(screen.getByRole('button', { name: OPEN }))

    expect(screen.queryByRole('status')).toBeNull()
  })

  // Each failing step gets its own message, so the user knows what state they are in.
  // The buttons come back so they can retry.
  it.each([
    [
      'reauthenticate',
      "We couldn't verify your Google account, so nothing was deleted. Please try again and pick the Google account you are currently logged in with.",
    ],
    [
      'removeData',
      "We couldn't delete all of your pantry data, so your account was kept. Check your connection and try again.",
    ],
    [
      'deleteAccount',
      "Your pantry data was deleted, but we couldn't delete your account. Please try again.",
    ],
  ])('shows a message when the %s step fails', async (step, message) => {
    const user = userEvent.setup()
    const { auth, repo, reauthenticate, removeAll, deleteAccount } = setup()
    if (step === 'reauthenticate') {
      reauthenticate.mockRejectedValue(new Error('x'))
    } else if (step === 'removeData') {
      removeAll.mockRejectedValue(new Error('x'))
    } else {
      deleteAccount.mockRejectedValue(new Error('x'))
    }
    renderSetting(auth, repo)

    await confirmDeletion(user)

    expect(screen.getByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: CONFIRM })).toBeEnabled()
  })

  // The component is part of the Settings screen for a signed-in user, next to
  // sign out.
  it('appears on the Settings screen', () => {
    const { auth, repo } = setup()
    render(
      <ThemeProvider store={new LocalStorageThemeStore()}>
        <AuthProvider service={auth}>
          <PantryProvider repository={repo}>
            <SettingsScreen />
          </PantryProvider>
        </AuthProvider>
      </ThemeProvider>,
    )

    expect(screen.getByRole('button', { name: OPEN })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  })
})
