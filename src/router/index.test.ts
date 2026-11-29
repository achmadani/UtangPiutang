import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '../types'

const state = vi.hoisted(() => ({ user: null as AuthUser | null }))

vi.mock('../services/authService', () => ({
  authService: {
    ready: () => Promise.resolve(state.user),
    currentUser: () => state.user,
    onAuthChange: () => () => undefined,
    availableProviders: () => ['google.com'],
    platform: () => 'web',
  },
}))

const user: AuthUser = { uid: 'u1', displayName: 'A', email: 'a@b.c', photoURL: null, providerIds: ['google.com'] }

async function freshRouter() {
  const { default: router } = await import('./index')
  await router.replace('/login').catch(() => undefined)
  return router
}

describe('router guard', () => {
  beforeEach(() => {
    state.user = null
  })

  it('belum login -> /login dengan query redirect', async () => {
    const router = await freshRouter()
    await router.push('/kontak')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/kontak')
  })

  it('sudah login membuka /login -> beranda', async () => {
    state.user = user
    const router = await freshRouter()
    await router.push('/login')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })

  it('sudah login boleh membuka halaman terproteksi', async () => {
    state.user = user
    const router = await freshRouter()
    await router.push('/pengaturan')
    expect(router.currentRoute.value.name).toBe('settings')
  })

  it('path tidak dikenal -> redirect ke beranda (lalu login jika belum masuk)', async () => {
    state.user = user
    const router = await freshRouter()
    await router.push('/tidak-ada')
    expect(router.currentRoute.value.name).toBe('dashboard')
  })
})
