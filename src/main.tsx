import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { getFirebaseConfig } from './config/firebaseConfig'
import { FirebaseAuthService } from './data/auth/FirebaseAuthService'
import { FirestorePantryRepository } from './data/pantry/FirestorePantryRepository'
import { AuthProvider } from './features/auth/AuthProvider'
import { UserPantryProvider } from './features/pantry/UserPantryProvider'

// Created once. Construction does nothing yet: Firebase starts (and the config is
// read) only when the provider first subscribes.
const authService = new FirebaseAuthService(getFirebaseConfig)

// Builds one user's pantry storage. Like the auth service, it does nothing until used.
function createPantryRepository(uid: string) {
  return new FirestorePantryRepository(getFirebaseConfig, uid)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider service={authService}>
      <UserPantryProvider createRepository={createPantryRepository}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </UserPantryProvider>
    </AuthProvider>
  </StrictMode>,
)
