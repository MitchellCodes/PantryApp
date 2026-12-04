import { Navigate, Route, Routes } from 'react-router'
import { PantryScreen } from './features/pantry/PantryScreen'
import { SettingsScreen } from './features/settings/SettingsScreen'
import { UseSoonScreen } from './features/use-soon/UseSoonScreen'
import { APP_PATHS, DEFAULT_PATH } from './routing/paths'
import { AppShell } from './routing/AppShell'

function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path={APP_PATHS.pantry} element={<PantryScreen />} />
        <Route path={APP_PATHS.useSoon} element={<UseSoonScreen />} />
        <Route path={APP_PATHS.settings} element={<SettingsScreen />} />
        <Route path="*" element={<Navigate to={DEFAULT_PATH} replace />} />
      </Route>
    </Routes>
  )
}

export default App
