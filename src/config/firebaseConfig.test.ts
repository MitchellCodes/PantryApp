import { describe, expect, it } from 'vitest'
import { parseFirebaseConfig } from './firebaseConfig'

const complete = {
  VITE_FIREBASE_API_KEY: 'test-key',
  VITE_FIREBASE_AUTH_DOMAIN: 'test.example.com',
  VITE_FIREBASE_PROJECT_ID: 'test-project',
  VITE_FIREBASE_STORAGE_BUCKET: 'test-bucket',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '123',
  VITE_FIREBASE_APP_ID: 'test-app-id',
}

describe('parseFirebaseConfig', () => {
  it('maps environment variables to config fields', () => {
    expect(parseFirebaseConfig(complete)).toEqual({
      apiKey: 'test-key',
      authDomain: 'test.example.com',
      projectId: 'test-project',
      storageBucket: 'test-bucket',
      messagingSenderId: '123',
      appId: 'test-app-id',
    })
  })

  it('names every missing variable in the error', () => {
    expect(() => parseFirebaseConfig({})).toThrow(/VITE_FIREBASE_API_KEY/)
    expect(() => parseFirebaseConfig({})).toThrow(/VITE_FIREBASE_APP_ID/)
  })

  it('treats empty and whitespace-only values as missing', () => {
    const env = {
      ...complete,
      VITE_FIREBASE_PROJECT_ID: '',
      VITE_FIREBASE_APP_ID: '   ',
    }
    expect(() => parseFirebaseConfig(env)).toThrow(
      /VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID/,
    )
  })

  it('does not include setting values in the error message', () => {
    const env = { ...complete, VITE_FIREBASE_APP_ID: '' }
    expect(() => parseFirebaseConfig(env)).not.toThrow(/test-key/)
  })
})
