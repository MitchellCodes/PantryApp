import { useTheme } from '../theme/useTheme'
import { settingsStrings } from './strings'

// One button that flips between light and dark mode.
export function ThemeSetting() {
  const { theme, toggleTheme } = useTheme()

  return (
    <section aria-labelledby="appearance-heading">
      <h2 id="appearance-heading">{settingsStrings.appearanceHeading}</h2>
      <button type="button" onClick={toggleTheme}>
        {theme === 'dark'
          ? settingsStrings.switchToLight
          : settingsStrings.switchToDark}
      </button>
    </section>
  )
}
