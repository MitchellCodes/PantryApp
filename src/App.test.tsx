import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from './App'
import { FAKE_USER, FakeAuthService } from './data/auth/FakeAuthService'
import { InMemoryPantryRepository } from './data/pantry/InMemoryPantryRepository'
import { AuthProvider } from './features/auth/AuthProvider'
import { UserPantryProvider } from './features/pantry/UserPantryProvider'

// Gives the signed-in app an empty in-memory pantry instead of Firestore.
function createFakePantry() {
  return new InMemoryPantryRepository()
}

// MemoryRouter keeps the "current URL" in memory instead of the browser's
// address bar, so each test can start at any route. The shell only shows when
// signed in, so these tests use a fake auth service that starts signed in.
function renderAt(path: string) {
  return render(
    <AuthProvider service={new FakeAuthService({ initialUser: FAKE_USER })}>
      <UserPantryProvider createRepository={createFakePantry}>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </UserPantryProvider>
    </AuthProvider>,
  )
}

describe('App tab navigation', () => {
  it('shows a main navigation landmark with the three tabs as links', () => {
    renderAt('/pantry')

    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(nav).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Pantry' })).toHaveAttribute(
      'href',
      '/pantry',
    )
    expect(screen.getByRole('link', { name: 'Use Soon' })).toHaveAttribute(
      'href',
      '/use-soon',
    )
    expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute(
      'href',
      '/settings',
    )
  })

  it.each([
    ['/pantry', 'Pantry'],
    ['/use-soon', 'Use Soon'],
    ['/settings', 'Settings'],
  ])('renders the %s screen and marks its tab as current', (path, name) => {
    renderAt(path)

    expect(screen.getByRole('heading', { level: 1, name })).toBeInTheDocument()
    expect(screen.getByRole('link', { name })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('switches screens when a tab is clicked', async () => {
    const user = userEvent.setup()
    renderAt('/pantry')

    await user.click(screen.getByRole('link', { name: 'Use Soon' }))

    expect(
      screen.getByRole('heading', { level: 1, name: 'Use Soon' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Use Soon' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: 'Pantry' })).not.toHaveAttribute(
      'aria-current',
    )

    await user.click(screen.getByRole('link', { name: 'Settings' }))

    expect(
      screen.getByRole('heading', { level: 1, name: 'Settings' }),
    ).toBeInTheDocument()
  })

  it('redirects unknown paths to the Pantry screen', () => {
    renderAt('/does-not-exist')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Pantry' }),
    ).toBeInTheDocument()
  })
})
