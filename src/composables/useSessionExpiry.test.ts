import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const logout = vi.hoisted(() => vi.fn())
vi.mock('../services/accountService', () => ({ accountService: { logout } }))
vi.mock('../services/contactService', () => ({ contactService: { listen: vi.fn() } }))
vi.mock('../services/transactionService', () => ({ transactionService: { listen: vi.fn() } }))

import { expireSession, setSessionEnding } from './useSessionExpiry'

describe('expireSession', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    logout.mockReset()
    logout.mockResolvedValue(undefined)
    setSessionEnding(false)
    sessionStorage.clear()
  })

  it('diabaikan saat logout disengaja berjalan', () => {
    setSessionEnding(true)
    expireSession()
    expect(logout).not.toHaveBeenCalled()
    expect(sessionStorage.getItem('logout-notice')).toBeNull()
  })

  it('logout paksa sekali dengan beforeSignOut; panggilan ganda diabaikan', () => {
    expireSession()
    expireSession()
    expect(logout).toHaveBeenCalledTimes(1)
    expect(logout.mock.calls[0]![0]).toMatchObject({ force: true })
    expect(typeof logout.mock.calls[0]![0].beforeSignOut).toBe('function')
    expect(sessionStorage.getItem('logout-notice')).toContain('Sesi berakhir')
  })
})
