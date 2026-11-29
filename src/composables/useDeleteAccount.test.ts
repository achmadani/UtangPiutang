import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../services/accountService', () => ({ accountService: { deleteAccount: vi.fn() } }))
vi.mock('../services/authService', () => ({ authService: { ready: vi.fn(), onAuthChange: vi.fn() } }))
vi.mock('../services/transactionService', () => ({ transactionService: { listen: vi.fn(() => () => {}) } }))
vi.mock('../services/contactService', () => ({ contactService: { listen: vi.fn(() => () => {}) } }))

import { accountService } from '../services/accountService'
import { AppError } from '../utils/errors'
import { deleteAccountErrorMessage, isDeleteConfirmed, useDeleteAccount } from './useDeleteAccount'

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('useDeleteAccount', () => {
  it('wajib ketik HAPUS persis', () => {
    expect(isDeleteConfirmed('HAPUS')).toBe(true)
    expect(isDeleteConfirmed(' HAPUS ')).toBe(true)
    expect(isDeleteConfirmed('hapus')).toBe(false)
  })

  it('tanpa konfirmasi tidak memanggil service', async () => {
    const d = useDeleteAccount()
    d.openDialog()
    await d.submit()
    expect(accountService.deleteAccount).not.toHaveBeenCalled()
  })

  it('error offline -> pesan ramah, dialog tetap terbuka', async () => {
    vi.mocked(accountService.deleteAccount).mockRejectedValueOnce(new AppError('offline', 'x'))
    const d = useDeleteAccount()
    d.openDialog()
    d.confirmText.value = 'HAPUS'
    await d.submit()
    expect(d.error.value).toContain('koneksi')
    expect(d.open.value).toBe(true)
    expect(d.running.value).toBe(false)
  })

  it('tidak bisa ditutup saat berjalan', async () => {
    let release!: () => void
    vi.mocked(accountService.deleteAccount).mockImplementationOnce(
      () => new Promise<void>((r) => (release = r)),
    )
    const d = useDeleteAccount()
    d.openDialog()
    d.confirmText.value = 'HAPUS'
    const p = d.submit()
    d.close()
    expect(d.open.value).toBe(true)
    release()
    await p
  })

  it('pesan error per kode', () => {
    expect(deleteAccountErrorMessage(new AppError('auth/cancelled', 'x'))).toContain('dibatalkan')
    expect(deleteAccountErrorMessage(new AppError('auth/user-mismatch', 'x'))).toContain('berbeda')
  })
})
