import { useAuth } from '../auth/useAuth'
import { DeleteAccountSetting } from './DeleteAccountSetting'
import { settingsStrings } from './strings'
import { ThemeSetting } from './ThemeSetting'

export function SettingsScreen() {
  const auth = useAuth()

  return (
    <section>
      <h1>{settingsStrings.title}</h1>
      <p>{settingsStrings.placeholder}</p>

      <ThemeSetting />

      {auth.status === 'signedIn' && (
        <section aria-labelledby="account-heading">
          <h2 id="account-heading">{settingsStrings.accountHeading}</h2>
          <p>
            {settingsStrings.signedInAs}{' '}
            {auth.user.displayName ?? auth.user.email ?? auth.user.uid}
          </p>
          <button type="button" onClick={() => void auth.signOut()}>
            {settingsStrings.signOut}
          </button>
          <DeleteAccountSetting />
        </section>
      )}
    </section>
  )
}
