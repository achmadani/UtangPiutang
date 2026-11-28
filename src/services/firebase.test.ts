import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDb, getFirebaseAuth, isFirebaseConfigured, missingFirebaseConfig } from './firebase'
import { isAppError } from '../utils/errors'

const KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
] as const

describe('firebase config', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it('melaporkan key wajib yang kosong tanpa menginisialisasi apa pun', () => {
    for (const key of KEYS) vi.stubEnv(key, '')
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'demo-project')
    expect(missingFirebaseConfig()).toEqual([
      'VITE_FIREBASE_API_KEY',
      'VITE_FIREBASE_AUTH_DOMAIN',
      'VITE_FIREBASE_APP_ID',
    ])
    expect(isFirebaseConfigured()).toBe(false)
  })

  it('nilai berisi spasi saja dianggap kosong', () => {
    for (const key of KEYS) vi.stubEnv(key, 'x')
    vi.stubEnv('VITE_FIREBASE_APP_ID', '   ')
    expect(missingFirebaseConfig()).toEqual(['VITE_FIREBASE_APP_ID'])
  })

  it('getFirebaseAuth/getDb melempar AppError config/firebase-missing saat env kosong', () => {
    for (const key of KEYS) vi.stubEnv(key, '')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    for (const fn of [getFirebaseAuth, getDb]) {
      let caught: unknown
      try {
        fn()
      } catch (error) {
        caught = error
      }
      expect(isAppError(caught) && caught.code).toBe('config/firebase-missing')
    }
  })
})
