import { describe, expect, it, vi } from 'vitest'

let tap: ((id: string) => void) | null = null
vi.mock('../services/notificationService', () => ({
  notificationService: {
    onTap: vi.fn((cb: (id: string) => void) => {
      tap = cb
      return () => {}
    }),
  },
}))

import { setupNotificationTap } from './notificationTap'

describe('setupNotificationTap', () => {
  it('menunggu router siap sebelum navigasi ke detail transaksi', async () => {
    let ready!: () => void
    const router = {
      isReady: () => new Promise<void>((r) => (ready = r)),
      push: vi.fn(),
    }
    setupNotificationTap(router as never)
    tap!('tx1')
    await Promise.resolve()
    expect(router.push).not.toHaveBeenCalled()
    ready()
    await new Promise((r) => setTimeout(r))
    expect(router.push).toHaveBeenCalledWith({ name: 'transaction-detail', params: { id: 'tx1' } })
  })
})
