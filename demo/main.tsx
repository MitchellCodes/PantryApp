// Entry point for the demo build used to record the video. It is the real app, wired
// to a stand-in sign-in and a pantry kept in memory, so no Google account, Firebase
// project or network is needed. Nothing here ships to the live site.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '../src/index.css'
import App from '../src/App.tsx'
import { FakeAuthService } from '../src/data/auth/FakeAuthService'
import { LocalStorageEquipmentStore } from '../src/data/equipment/LocalStorageEquipmentStore'
import { InMemoryPantryRepository } from '../src/data/pantry/InMemoryPantryRepository'
import { BundledRecipeSource } from '../src/data/recipes/BundledRecipeSource'
import { LocalStorageThemeStore } from '../src/data/theme/LocalStorageThemeStore'
import type { PantryItem } from '../src/domain/PantryItem'
import { AuthProvider } from '../src/features/auth/AuthProvider'
import { EquipmentProvider } from '../src/features/meals/EquipmentProvider'
import { RecipeProvider } from '../src/features/meals/RecipeProvider'
import { UserPantryProvider } from '../src/features/pantry/UserPantryProvider'
import { ThemeProvider } from '../src/features/theme/ThemeProvider'

// Starts signed out, so the video can show the landing page; "Sign in with Google"
// then signs in this stand-in user.
const authService = new FakeAuthService({
  signInUser: {
    uid: 'demo-uid',
    displayName: 'Demo User',
    email: 'demo@example.com',
    photoUrl: null,
  },
})
const themeStore = new LocalStorageThemeStore()
const equipmentStore = new LocalStorageEquipmentStore()
const recipeSource = new BundledRecipeSource()

// Today plus a number of days, as an ISO "YYYY-MM-DD" date in local time.
function isoDate(daysFromToday: number): string {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

// A student's kitchen: a few things about to go off, plus staples for egg fried rice.
function demoItems(): PantryItem[] {
  const added = isoDate(-3)
  const make = (
    id: string,
    name: string,
    category: string,
    quantity: number,
    unit: PantryItem['unit'],
    location: PantryItem['location'],
    expiryDays: number | null,
  ): PantryItem => ({
    id,
    name,
    category,
    quantity,
    unit,
    location,
    expiryDate: expiryDays === null ? null : isoDate(expiryDays),
    addedDate: added,
  })
  return [
    make('d1', 'Milk', 'dairy', 500, 'ml', 'fridge', -1),
    make('d2', 'Yogurt', 'dairy', 450, 'g', 'fridge', 0),
    make('d3', 'Spinach', 'vegetables', 200, 'g', 'fridge', 1),
    make('d4', 'Eggs', 'dairy', 6, 'count', 'fridge', 2),
    make('d5', 'Garlic', 'vegetables', 6, 'count', 'pantry', 14),
    make('d6', 'Frozen vegetables', 'vegetables', 500, 'g', 'freezer', 90),
    make('d7', 'Rice', 'grains', 1000, 'g', 'pantry', null),
    make('d8', 'Soy sauce', 'sauces', 250, 'ml', 'pantry', null),
    make('d9', 'Cooking oil', 'oils', 500, 'ml', 'pantry', null),
  ]
}

// One repository per signed-in user, starting with the demo items.
function createPantryRepository() {
  return new InMemoryPantryRepository(demoItems())
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider store={themeStore}>
      <AuthProvider service={authService}>
        <UserPantryProvider createRepository={createPantryRepository}>
          <RecipeProvider source={recipeSource}>
            <EquipmentProvider store={equipmentStore}>
              <BrowserRouter>
                <App />
              </BrowserRouter>
            </EquipmentProvider>
          </RecipeProvider>
        </UserPantryProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
)
