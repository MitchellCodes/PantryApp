import { useNavigate } from 'react-router'
import type { AppPath } from './paths'

// Wraps React Router's navigation so feature code never imports the router.
// A "hook" is a function starting with `use` that React components call to
// get access to framework features. This one returns a function that moves
// the app to another screen.
export function useAppNavigate(): (path: AppPath) => void {
  const navigate = useNavigate()
  return (path) => {
    void navigate(path)
  }
}
