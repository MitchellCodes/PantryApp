import { Navigate, Route, Routes } from 'react-router'
import { LandingPage } from './features/auth/LandingPage'
import { LoadingScreen } from './features/auth/LoadingScreen'
import { useAuth } from './features/auth/useAuth'
import { MealsScreen } from './features/meals/MealsScreen'
import { PantryScreen } from './features/pantry/PantryScreen'
import { SettingsScreen } from './features/settings/SettingsScreen'
import { UseSoonScreen } from './features/use-soon/UseSoonScreen'
import { APP_PATHS, DEFAULT_PATH, HOME_PATH } from './routing/paths'
import { AppShell } from './routing/AppShell'

function App() {
  const auth = useAuth()

  if (auth.status === 'loading') {
    return <LoadingScreen />
  }

  // Signed out: only the landing page at the home route exists. Any other URL
  // (for example a bookmarked /pantry) redirects there.
  if (auth.status === 'signedOut') {
    return (
      <Routes>
        <Route path={HOME_PATH} element={<LandingPage />} />
        <Route path="*" element={<Navigate to={HOME_PATH} replace />} />
      </Routes>
    )
  }

  // Signed in: the tabs. The home route and unknown paths go to Pantry.
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path={APP_PATHS.pantry} element={<PantryScreen />} />
        <Route path={APP_PATHS.useSoon} element={<UseSoonScreen />} />
        <Route path={APP_PATHS.meals} element={<MealsScreen />} />
        <Route path={APP_PATHS.settings} element={<SettingsScreen />} />
        <Route path="*" element={<Navigate to={DEFAULT_PATH} replace />} />
      </Route>
    </Routes>
  )
}

export default App
