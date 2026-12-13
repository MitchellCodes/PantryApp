import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from './App'
import { FAKE_USER, FakeAuthService } from './data/auth/FakeAuthService'
import { InMemoryPantryRepository } from './data/pantry/InMemoryPantryRepository'
import { AuthProvider } from './features/auth/AuthProvider'
import { UserPantryProvider } from './features/pantry/UserPantryProvider'

// A fake whose sign-in always fails, to test the error message.
class FailingSignInService extends FakeAuthService {
  override signInWithGoogle(): Promise<void> {
    return Promise.reject(new Error('network down'))
  }
}

// Gives the signed-in app an empty in-memory pantry instead of Firestore.
function createFakePantry() {
  return new InMemoryPantryRepository()
}

function renderApp(service: FakeAuthService, path = '/') {
  return render(
    <AuthProvider service={service}>
      <UserPantryProvider createRepository={createFakePantry}>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </UserPantryProvider>
    </AuthProvider>,
  )
}

const signInButton = () =>
  screen.queryByRole('button', { name: 'Sign in with Google' })
const mainNav = () => screen.queryByRole('navigation', { name: 'Main' })

describe('auth-aware app: loading', () => {
  it('shows a loading status, not the landing page or tabs, until auth resolves', () => {
    renderApp(new FakeAuthService({ resolved: false }))

    expect(screen.getByRole('status')).toHaveTextContent('Loading…')
    expect(signInButton()).not.toBeInTheDocument()
    expect(mainNav()).not.toBeInTheDocument()
  })

  it('moves on to the landing page when auth resolves to signed out', () => {
    const service = new FakeAuthService({ resolved: false })
    renderApp(service)

    act(() => service.resolveInitialState(null))

    expect(signInButton()).toBeInTheDocument()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('moves on to the tabs when auth resolves to a returning user', () => {
    const service = new FakeAuthService({ resolved: false })
    renderApp(service, '/pantry')

    act(() => service.resolveInitialState(FAKE_USER))

    expect(mainNav()).toBeInTheDocument()
    expect(signInButton()).not.toBeInTheDocument()
  })
})

describe('auth-aware app: signed out', () => {
  it('shows the landing page with its landmarks, intro, and repo link', () => {
    renderApp(new FakeAuthService())

    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Pantry' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0)
    expect(signInButton()).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Source code on GitHub' }),
    ).toHaveAttribute('href', 'https://github.com/MitchellCodes/PantryApp')
    expect(mainNav()).not.toBeInTheDocument()
  })

  it('links to the privacy policy', () => {
    renderApp(new FakeAuthService())

    expect(
      screen.getByRole('link', { name: 'Privacy policy' }),
    ).toHaveAttribute(
      'href',
      'https://github.com/MitchellCodes/PantryApp/blob/main/docs/privacy-policy.md',
    )
  })

  it('redirects a deep link such as /pantry to the landing page', () => {
    renderApp(new FakeAuthService(), '/pantry')

    expect(signInButton()).toBeInTheDocument()
    expect(mainNav()).not.toBeInTheDocument()
  })

  it('shows the tabs after signing in', async () => {
    const user = userEvent.setup()
    renderApp(new FakeAuthService())

    await user.click(signInButton()!)

    expect(mainNav()).toBeInTheDocument()
    expect(signInButton()).not.toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Pantry' }),
    ).toBeInTheDocument()
  })

  it('shows an error message when sign-in fails and stays on the landing page', async () => {
    const user = userEvent.setup()
    renderApp(new FailingSignInService())

    await user.click(signInButton()!)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sign-in failed. Please try again.',
    )
    expect(signInButton()).toBeEnabled()
    expect(mainNav()).not.toBeInTheDocument()
  })
})

describe('auth-aware app: signed in', () => {
  it('sends the home route to the Pantry tab', () => {
    renderApp(new FakeAuthService({ initialUser: FAKE_USER }), '/')

    expect(mainNav()).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pantry' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('shows who is signed in on the Settings screen', () => {
    renderApp(new FakeAuthService({ initialUser: FAKE_USER }), '/settings')

    expect(screen.getByText(/Signed in as/)).toHaveTextContent('Test User')
  })

  it('signs out from Settings and returns to the landing page', async () => {
    const user = userEvent.setup()
    renderApp(new FakeAuthService({ initialUser: FAKE_USER }), '/settings')

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(signInButton()).toBeInTheDocument()
    expect(mainNav()).not.toBeInTheDocument()
  })
})
