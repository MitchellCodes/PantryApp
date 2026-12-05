import { useState } from 'react'
import { authStrings } from './strings'
import { useAuth } from './useAuth'
import './auth.css'

const t = authStrings.landing

// The signed-out home page. Static content plus one button; it loads no data.
export function LandingPage() {
  const { signIn } = useAuth()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function handleSignIn() {
    setPending(true)
    setFailed(false)
    try {
      await signIn()
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="landing">
      <main className="landing__main">
        <h1>{t.title}</h1>
        <p className="landing__tagline">{t.tagline}</p>

        <h2>{t.featuresHeading}</h2>
        <ul className="landing__features">
          {t.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>

        <button
          type="button"
          className="landing__signin"
          onClick={handleSignIn}
          disabled={pending}
        >
          {pending ? t.signingIn : t.signIn}
        </button>
        {failed && (
          <p role="alert" className="landing__error">
            {t.signInError}
          </p>
        )}
      </main>
      <footer className="landing__footer">
        <a href={t.privacyUrl}>{t.privacyLabel}</a>
        <a href={t.repoUrl}>{t.repoLabel}</a>
      </footer>
    </div>
  )
}
