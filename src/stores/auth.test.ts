import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '../types'
import { AppError } from '../utils/errors'

const mocks = vi.hoisted(() => ({
  ready: vi.fn(),
  onAuthChange: vi.fn(),
  signInWithGoogle: vi.fn(),
  signInWithApple: vi.fn(),
}))

vi.mock('../services/authService', () => ({ authService: mocks }))

import { useAuthStore } from './auth'

const user: AuthUser = { uid: 'u1', displayName: null, email: 'a@b.c', photoURL: null, providerIds: ['google.com'] }

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.resetAllMocks()
  })

  it('init mengambil user dari authService.ready dan mengikuti perubahan', async () => {
    mocks.ready.mockResolvedValue(user)
    let push: (u: AuthUser | null) => void = () => undefined
    mocks.onAuthChange.mockImplementation((cb: typeof push) => {
      push = cb
      return () => undefined
    })
    const store = useAuthStore()
    await store.init()
    expect(store.ready).toBe(true)
    expect(store.uid).toBe('u1')
    expect(store.displayName).toBe('a@b.c')
    push(null)
    expect(store.isLoggedIn).toBe(false)
  })

  it('signIn sukses', async () => {
    mocks.signInWithGoogle.mockResolvedValue(user)
    const store = useAuthStore()
    expect(await store.signIn('google.com')).toBe(true)
    expect(store.uid).toBe('u1')
    expect(store.error).toBeNull()
    expect(store.signingIn).toBe(false)
  })

  it('batal login: tanpa pesan error', async () => {
    mocks.signInWithGoogle.mockRejectedValue(new AppError('auth/cancelled', 'Dibatalkan'))
    const store = useAuthStore()
    expect(await store.signIn('google.com')).toBe(false)
    expect(store.error).toBeNull()
    expect(store.isLoggedIn).toBe(false)
  })

  it('gagal login: pesan error tersimpan', async () => {
    mocks.signInWithGoogle.mockRejectedValue(new AppError('offline', 'Tidak ada koneksi internet.'))
    const store = useAuthStore()
    expect(await store.signIn('google.com')).toBe(false)
    expect(store.error).toBe('Tidak ada koneksi internet.')
  })
})
