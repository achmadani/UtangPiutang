import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({
  replace: vi.fn(),
  confirm: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  track: vi.fn(),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ replace: h.replace }) }))
vi.mock('./useConfirm', () => ({ useConfirm: () => ({ confirm: h.confirm }) }))
vi.mock('./useToast', () => ({ useToast: () => ({ success: h.success, error: h.error }) }))
vi.mock('./useWriteTracker', () => ({ useWriteTracker: () => h.track }))
vi.mock('../services/transactionService', () => ({ transactionService: { remove: vi.fn() } }))
vi.mock('../stores/auth', () => ({ useAuthStore: () => ({ uid: 'u1' }) }))

import { transactionService } from '../services/transactionService'
import type { Transaction } from '../types'
import { AppError } from '../utils/errors'
import { useDeleteTransaction } from './useDeleteTransaction'

const tx = { id: 't1' } as Transaction

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
})

describe('useDeleteTransaction', () => {
  it('batal konfirmasi: tidak menghapus', async () => {
    h.confirm.mockResolvedValue(false)
    const d = useDeleteTransaction(() => tx)
    await d.removeTransaction()
    expect(transactionService.remove).not.toHaveBeenCalled()
    expect(h.replace).not.toHaveBeenCalled()
  })
  it('sukses: toast + replace ke daftar', async () => {
    h.confirm.mockResolvedValue(true)
    vi.mocked(transactionService.remove).mockResolvedValue({ id: 't1', committed: Promise.resolve() })
    const d = useDeleteTransaction(() => tx)
    await d.removeTransaction()
    expect(transactionService.remove).toHaveBeenCalledWith('u1', tx)
    expect(h.success).toHaveBeenCalledWith('Transaksi dihapus')
    expect(h.replace).toHaveBeenCalledWith({ name: 'transactions' })
  })
  it('error (offline): toast pesan, tidak berpindah halaman', async () => {
    h.confirm.mockResolvedValue(true)
    vi.mocked(transactionService.remove).mockRejectedValue(
      new AppError('transaction/payments-not-synced', 'Butuh koneksi internet untuk menghapus transaksi.'),
    )
    const d = useDeleteTransaction(() => tx)
    await d.removeTransaction()
    expect(h.error).toHaveBeenCalledWith('Butuh koneksi internet untuk menghapus transaksi.')
    expect(h.replace).not.toHaveBeenCalled()
    expect(d.deleting.value).toBe(false)
  })
})
