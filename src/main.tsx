import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './index.css'
import App from './App.tsx'
import { getFirebaseConfig } from './config/firebaseConfig'
import { FirebaseAuthService } from './data/auth/FirebaseAuthService'
import { AuthProvider } from './features/auth/AuthProvider'

// Created once. Construction does nothing yet: Firebase starts (and the config is
// read) only when the provider first subscribes.
const authService = new FirebaseAuthService(getFirebaseConfig)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider service={authService}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </StrictMode>,
)
