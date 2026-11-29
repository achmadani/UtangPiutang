import { beforeEach, describe, expect, it, vi } from 'vitest'

const h = vi.hoisted(() => ({ confirm: vi.fn(), error: vi.fn(), stop: vi.fn(), ending: vi.fn() }))
vi.mock('./useConfirm', () => ({ useConfirm: () => ({ confirm: h.confirm }) }))
vi.mock('./useToast', () => ({ useToast: () => ({ error: h.error }) }))
vi.mock('./useSessionExpiry', () => ({ stopSessionData: h.stop, setSessionEnding: h.ending }))
vi.mock('../services/accountService', () => ({ accountService: { logout: vi.fn() } }))

import { accountService } from '../services/accountService'
import { AppError } from '../utils/errors'
import { useLogout } from './useLogout'

beforeEach(() => vi.clearAllMocks())

describe('useLogout', () => {
  it('batal: tidak memanggil logout', async () => {
    h.confirm.mockResolvedValue(false)
    await useLogout().logout()
    expect(accountService.logout).not.toHaveBeenCalled()
  })
  it('sukses: logout non-force dengan beforeSignOut', async () => {
    h.confirm.mockResolvedValue(true)
    vi.mocked(accountService.logout).mockResolvedValue(undefined)
    await useLogout().logout()
    expect(accountService.logout).toHaveBeenCalledTimes(1)
    expect(accountService.logout).toHaveBeenCalledWith({ force: false, beforeSignOut: h.stop })
  })
  it('ada pending: konfirmasi kedua lalu force', async () => {
    h.confirm.mockResolvedValue(true)
    vi.mocked(accountService.logout)
      .mockRejectedValueOnce(new AppError('sync/pending-writes', 'x'))
      .mockResolvedValueOnce(undefined)
    await useLogout().logout()
    expect(h.confirm).toHaveBeenCalledTimes(2)
    expect(accountService.logout).toHaveBeenLastCalledWith({ force: true, beforeSignOut: h.stop })
  })
  it('ada pending, konfirmasi kedua dibatalkan: tidak force', async () => {
    h.confirm.mockResolvedValueOnce(true).mockResolvedValueOnce(false)
    vi.mocked(accountService.logout).mockRejectedValueOnce(new AppError('sync/pending-writes', 'x'))
    await useLogout().logout()
    expect(accountService.logout).toHaveBeenCalledTimes(1)
  })
  it('error lain: toast', async () => {
    h.confirm.mockResolvedValue(true)
    vi.mocked(accountService.logout).mockRejectedValueOnce(new AppError('offline', 'Offline'))
    await useLogout().logout()
    expect(h.error).toHaveBeenCalledWith('Offline')
  })
})
