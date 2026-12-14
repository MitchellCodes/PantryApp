import { NavLink, Outlet } from 'react-router'
import { mealsStrings } from '../features/meals/strings'
import { pantryStrings } from '../features/pantry/strings'
import { settingsStrings } from '../features/settings/strings'
import { useSoonStrings } from '../features/use-soon/strings'
import { APP_PATHS } from './paths'
import './AppShell.css'

const TABS = [
  { path: APP_PATHS.pantry, label: pantryStrings.title },
  { path: APP_PATHS.useSoon, label: useSoonStrings.title },
  { path: APP_PATHS.meals, label: mealsStrings.title },
  { path: APP_PATHS.settings, label: settingsStrings.title },
]

// The frame around every screen: the current screen on top (<Outlet />) and
// a tab bar at the bottom. NavLink renders a real <a> link and marks the
// active one with aria-current="page", which screen readers announce.
export function AppShell() {
  return (
    <div className="app-shell">
      <main className="app-shell__content">
        <Outlet />
      </main>
      <nav className="app-shell__tabs" aria-label="Main">
        {TABS.map((tab) => (
          <NavLink key={tab.path} to={tab.path} className="app-shell__tab">
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
