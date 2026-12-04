import { Navigate, Route, Routes } from 'react-router'
import { APP_PATHS, DEFAULT_PATH } from './routing/paths'

// Temporary inline screens; step 4 replaces them with the real placeholder
// screens under src/features/.
function App() {
  return (
    <Routes>
      <Route path={APP_PATHS.pantry} element={<h1>Pantry</h1>} />
      <Route path={APP_PATHS.useSoon} element={<h1>Use Soon</h1>} />
      <Route path={APP_PATHS.settings} element={<h1>Settings</h1>} />
      <Route path="*" element={<Navigate to={DEFAULT_PATH} replace />} />
    </Routes>
  )
}

export default App
