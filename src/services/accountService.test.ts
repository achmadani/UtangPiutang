import { beforeEach, describe, expect, it, vi } from 'vitest'

const log: string[] = []
const state = { online: true, synced: true, providerId: 'google.com', code: null as string | null, reauthError: null as unknown }

vi.mock('./firebase', () => ({ getDb: () => ({}) }))
vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, path: string) => ({ path }),
  writeBatch: () => {
    const ops: string[] = []
    return {
      delete: (ref: { path: string }) => void ops.push(ref.path),
      commit: async () => void log.push(`commit:${ops.length}:${ops[ops.length - 1]}`),
    }
  },
  getDocsFromServer: async (col: { path: string }) => {
    log.push(`get:${col.path}`)
    const mk = (p: string) => ({ id: p.split('/').pop()!, ref: { path: p } })
    if (col.path === 'users/u1/transactions') return { docs: [mk('users/u1/transactions/t1')] }
    if (col.path === 'users/u1/transactions/t1/payments')
      return { docs: [mk('users/u1/transactions/t1/payments/p1'), mk('users/u1/transactions/t1/payments/p2')] }
    if (col.path === 'users/u1/contacts') return { docs: [mk('users/u1/contacts/c1')] }
    return { docs: [] }
  },
}))
vi.mock('./authService', () => ({
  authService: {
    currentUser: () => ({ uid: 'u1', providerIds: ['google.com'] }),
    reauthenticate: vi.fn(async () => {
      log.push('reauth')
      if (state.reauthError) throw state.reauthError
      return { providerId: state.providerId, appleAuthorizationCode: state.code }
    }),
    revokeAppleToken: vi.fn(async () => void log.push('revoke')),
    deleteCurrentUser: vi.fn(async () => void log.push('deleteUser')),
    signOut: vi.fn(async () => void log.push('signOut')),
  },
}))
vi.mock('./notificationService', () => ({
  notificationService: { cancelAll: vi.fn(async () => void log.push('cancelNotif')) },
}))
vi.mock('./exportService', () => ({ clearExportCache: vi.fn(async () => {}) }))
vi.mock('./settingsService', () => ({
  settingsService: { clear: vi.fn(async () => void log.push('clearSettings')) },
}))
vi.mock('./syncService', () => ({
  syncService: {
    isOnline: async () => state.online,
    waitForPendingWrites: vi.fn(async () => {
      log.push('wait')
      return state.synced
    }),
    clearLocalCache: vi.fn(async () => void log.push('clearCache')),
  },
}))

import { AppError } from '../utils/errors'
import { accountService } from './accountService'
import { authService } from './authService'
import { clearExportCache } from './exportService'

beforeEach(() => {
  log.length = 0
  state.online = true
  state.synced = true
  state.providerId = 'google.com'
  state.code = null
  state.reauthError = null
  vi.clearAllMocks()
  const loc = { replace: vi.fn(), reload: vi.fn() }
  Object.defineProperty(window, 'location', { value: loc, configurable: true })
})

describe('accountService.deleteAccount', () => {
  it('urutan: reauth -> data (payments+tx, lalu kontak) -> hapus user -> cleanup -> reload', async () => {
    const steps: string[] = []
    await accountService.deleteAccount((s) => steps.push(s))
    expect(steps).toEqual(['reauth', 'deleting_data', 'deleting_user', 'cleanup', 'done'])
    expect(log).toEqual([
      'reauth',
      'wait',
      'get:users/u1/transactions',
      'get:users/u1/transactions/t1/payments',
      'commit:3:users/u1/transactions/t1',
      'get:users/u1/contacts',
      'commit:1:users/u1/contacts/c1',
      'deleteUser',
      'cancelNotif',
      'clearSettings',
      'signOut',
      'clearCache',
    ])
    expect(window.location.reload).toHaveBeenCalled()
  })

  it('masih ada tulis tertunda: dibatalkan sebelum data dihapus', async () => {
    state.synced = false
    await expect(accountService.deleteAccount()).rejects.toMatchObject({
      code: 'sync/pending-writes',
      message: 'Masih ada data yang belum tersinkron. Coba lagi saat koneksi stabil.',
    })
    expect(log).toEqual(['reauth', 'wait'])
  })

  it('offline: ditolak sebelum apa pun', async () => {
    state.online = false
    await expect(accountService.deleteAccount()).rejects.toMatchObject({ code: 'offline' })
    expect(log).toEqual([])
  })

  it('uid tidak cocok: berhenti, tidak ada data dihapus', async () => {
    state.reauthError = new AppError('auth/user-mismatch', 'beda')
    await expect(accountService.deleteAccount()).rejects.toMatchObject({ code: 'auth/user-mismatch' })
    expect(log).toEqual(['reauth'])
  })

  it('dibatalkan saat reauth: tidak ada data dihapus', async () => {
    state.reauthError = new AppError('auth/cancelled', 'batal')
    await expect(accountService.deleteAccount()).rejects.toMatchObject({ code: 'auth/cancelled' })
    expect(log).toEqual(['reauth'])
  })

  it('Apple: revoke dicoba ulang sekali lalu lanjut meski gagal', async () => {
    state.providerId = 'apple.com'
    state.code = 'abc'
    vi.mocked(authService.revokeAppleToken).mockRejectedValue(new Error('x'))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await accountService.deleteAccount()
    expect(authService.revokeAppleToken).toHaveBeenCalledTimes(2)
    expect(authService.deleteCurrentUser).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('requires-recent-login dari deleteUser diteruskan', async () => {
    vi.mocked(authService.deleteCurrentUser).mockRejectedValueOnce(
      new AppError('auth/requires-recent-login', 'ulang'),
    )
    await expect(accountService.deleteAccount()).rejects.toMatchObject({
      code: 'auth/requires-recent-login',
    })
    expect(window.location.reload).not.toHaveBeenCalled()
  })
})

describe('accountService: clearExportCache', () => {
  it('logout memanggil clearExportCache best-effort (gagal tidak menghalangi)', async () => {
    vi.mocked(clearExportCache).mockClear()
    vi.mocked(clearExportCache).mockRejectedValueOnce(new Error('x'))
    const reload = vi.fn()
    vi.stubGlobal('location', { ...window.location, replace: vi.fn(), reload })
    await accountService.logout({ force: true })
    expect(clearExportCache).toHaveBeenCalledTimes(1)
    expect(authService.signOut).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
