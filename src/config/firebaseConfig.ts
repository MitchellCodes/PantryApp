// Firebase web settings. These values are public identifiers, not secrets, but they
// still live in environment variables (see .env.example), never in source.
//
// This is the only module outside main.tsx, App.tsx and src/routing/ allowed to read
// import.meta.env, so the rest of the app stays independent of Vite.

export interface FirebaseConfig {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket: string
  messagingSenderId: string
  appId: string
}

// Maps each field of FirebaseConfig to the environment variable that supplies it.
const ENV_NAMES: Record<keyof FirebaseConfig, string> = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  storageBucket: 'VITE_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'VITE_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'VITE_FIREBASE_APP_ID',
}

// Pure function (easy to unit test): validates a plain object of settings.
// Throws one error that lists every missing variable name, never any values.
export function parseFirebaseConfig(
  env: Record<string, unknown>,
): FirebaseConfig {
  const fields = Object.keys(ENV_NAMES) as (keyof FirebaseConfig)[]
  const missing: string[] = []
  const config = {} as FirebaseConfig

  for (const field of fields) {
    const name = ENV_NAMES[field]
    const value = env[name]
    if (typeof value === 'string' && value.trim() !== '') {
      config[field] = value.trim()
    } else {
      missing.push(name)
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing Firebase settings: ${missing.join(', ')}. ` +
        'Copy .env.example to .env.local and fill in the values ' +
        '(on Vercel, set them in the project settings).',
    )
  }
  return config
}

// Reads the settings at call time (not at import time) from Vite's environment.
export function getFirebaseConfig(): FirebaseConfig {
  return parseFirebaseConfig(import.meta.env)
}
