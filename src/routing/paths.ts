// Route paths for the app, kept in one place. Plain strings with no router
// imports, so feature code can use them freely.
export const APP_PATHS = {
  pantry: '/pantry',
  useSoon: '/use-soon',
  meals: '/meals',
  settings: '/settings',
} as const

// A union type of the path strings: '/pantry' | '/use-soon' | '/meals' | '/settings'.
// Similar to a Java enum, it lets the compiler reject paths that do not exist.
export type AppPath = (typeof APP_PATHS)[keyof typeof APP_PATHS]

export const DEFAULT_PATH: AppPath = APP_PATHS.pantry

// The signed-out landing page lives here. It is not a tab, so it is not in APP_PATHS.
export const HOME_PATH = '/'
