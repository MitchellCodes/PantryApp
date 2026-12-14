import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { getFirebaseConfig } from './config/firebaseConfig'
import { FirebaseAuthService } from './data/auth/FirebaseAuthService'
import { LocalStorageEquipmentStore } from './data/equipment/LocalStorageEquipmentStore'
import { FirestorePantryRepository } from './data/pantry/FirestorePantryRepository'
import { BundledRecipeSource } from './data/recipes/BundledRecipeSource'
import { LocalStorageThemeStore } from './data/theme/LocalStorageThemeStore'
import { AuthProvider } from './features/auth/AuthProvider'
import { EquipmentProvider } from './features/meals/EquipmentProvider'
import { RecipeProvider } from './features/meals/RecipeProvider'
import { UserPantryProvider } from './features/pantry/UserPantryProvider'
import { ThemeProvider } from './features/theme/ThemeProvider'

// Created once. Construction does nothing yet: Firebase starts (and the config is
// read) only when the provider first subscribes.
const authService = new FirebaseAuthService(getFirebaseConfig)

// Remembers the light/dark choice in this browser. Does nothing until the provider reads it.
const themeStore = new LocalStorageThemeStore()

// Remembers which kitchen equipment is ticked on the Meals screen, per browser.
const equipmentStore = new LocalStorageEquipmentStore()

// The bundled recipes, checked when first loaded.
const recipeSource = new BundledRecipeSource()

// Builds one user's pantry storage. Like the auth service, it does nothing until used.
function createPantryRepository(uid: string) {
  return new FirestorePantryRepository(getFirebaseConfig, uid)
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
