import { settingsStrings } from './strings'

export function SettingsScreen() {
  return (
    <section>
      <h1>{settingsStrings.title}</h1>
      <p>{settingsStrings.placeholder}</p>
    </section>
  )
}
