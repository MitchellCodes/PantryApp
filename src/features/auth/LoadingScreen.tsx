import { authStrings } from './strings'
import './auth.css'

// Shown while the app works out whether someone is signed in, so a returning user
// does not see the landing page flash first. role="status" makes screen readers
// announce the text politely.
export function LoadingScreen() {
  return (
    <main className="auth-loading">
      <p role="status">{authStrings.loading}</p>
    </main>
  )
}
