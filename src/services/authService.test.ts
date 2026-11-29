import { beforeEach, describe, expect, it, vi } from 'vitest'

const fb = vi.hoisted(() => ({
  popup: vi.fn(),
  authCb: null as null | ((u: unknown) => void),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false, getPlatform: () => 'web' },
}))
vi.mock('@capacitor-firebase/authentication', () => ({ FirebaseAuthentication: {} }))
vi.mock('./firebase', () => ({ getFirebaseAuth: () => ({ currentUser: null }) }))
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {},
  OAuthProvider: class {},
  deleteUser: vi.fn(),
  reauthenticateWithPopup: vi.fn(),
  signInWithCredential: vi.fn(),
  signOut: vi.fn(),
  signInWithPopup: fb.popup,
  onAuthStateChanged: (_auth: unknown, cb: (u: unknown) => void) => {
    fb.authCb = cb
    cb(null)
    return () => undefined
  },
}))

import { authService } from './authService'

describe('authService', () => {
  beforeEach(() => {
    fb.popup.mockReset()
  })

  it('currentUser langsung terisi setelah login (sebelum onAuthStateChanged berikutnya)', async () => {
    await authService.ready()
    expect(authService.currentUser()).toBeNull()
    fb.popup.mockResolvedValue({
      user: { uid: 'u1', displayName: 'A', email: 'a@b.c', photoURL: null, providerData: [{ providerId: 'google.com' }] },
    })
    const user = await authService.signInWithGoogle()
    expect(user.uid).toBe('u1')
    expect(authService.currentUser()?.uid).toBe('u1')
  })

  it('availableProviders tidak memuat Apple selama flag nonaktif', () => {
    expect(authService.availableProviders()).toEqual(['google.com'])
  })
})
