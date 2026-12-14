import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import App from './App'
import { FAKE_USER, FakeAuthService } from './data/auth/FakeAuthService'
import { LocalStorageEquipmentStore } from './data/equipment/LocalStorageEquipmentStore'
import { InMemoryPantryRepository } from './data/pantry/InMemoryPantryRepository'
import { AuthProvider } from './features/auth/AuthProvider'
import { BundledRecipeSource } from './data/recipes/BundledRecipeSource'
import { EquipmentProvider } from './features/meals/EquipmentProvider'
import { RecipeProvider } from './features/meals/RecipeProvider'
import { UserPantryProvider } from './features/pantry/UserPantryProvider'

function renderAt(path: string) {
  return render(
    <AuthProvider service={new FakeAuthService({ initialUser: FAKE_USER })}>
      <UserPantryProvider
        createRepository={() => new InMemoryPantryRepository()}
      >
        <RecipeProvider source={new BundledRecipeSource()}>
          <EquipmentProvider store={new LocalStorageEquipmentStore()}>
            <MemoryRouter initialEntries={[path]}>
              <App />
            </MemoryRouter>
          </EquipmentProvider>
        </RecipeProvider>
      </UserPantryProvider>
    </AuthProvider>,
  )
}

describe('Meals tab', () => {
  // The tab bar order is part of the design: Meals sits between Use Soon and Settings.
  it('sits between Use Soon and Settings in the tab bar', () => {
    renderAt('/pantry')
    const nav = screen.getByRole('navigation', { name: 'Main' })
    const labels = within(nav)
      .getAllByRole('link')
      .map((link) => link.textContent)
    expect(labels).toEqual(['Pantry', 'Use Soon', 'Meals', 'Settings'])
  })

  it('links to /meals', () => {
    renderAt('/pantry')
    expect(screen.getByRole('link', { name: 'Meals' })).toHaveAttribute(
      'href',
      '/meals',
    )
  })

  // Opening /meals shows the Meals screen and marks its tab as the current one.
  it('shows the Meals screen at /meals and marks its tab as current', () => {
    renderAt('/meals')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Meals' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Meals' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})
