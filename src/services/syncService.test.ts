import { beforeEach, describe, expect, it, vi } from 'vitest'

const fs = vi.hoisted(() => ({
  wait: vi.fn(),
  terminate: vi.fn(async () => {}),
  clear: vi.fn(async () => {}),
}))
vi.mock('firebase/firestore', () => ({
  waitForPendingWrites: fs.wait,
  terminate: fs.terminate,
  clearIndexedDbPersistence: fs.clear,
}))
vi.mock('./firebase', () => ({ getDb: () => ({ db: true }) }))

import { syncService } from './syncService'

beforeEach(() => {
  vi.clearAllMocks()
  vi.useRealTimers()
})

describe('syncService', () => {
  it('waitForPendingWrites sukses -> true', async () => {
    fs.wait.mockResolvedValue(undefined)
    expect(await syncService.waitForPendingWrites(1000)).toBe(true)
  })
  it('waitForPendingWrites timeout -> false', async () => {
    vi.useFakeTimers()
    fs.wait.mockReturnValue(new Promise(() => {}))
    const p = syncService.waitForPendingWrites(3000)
    await vi.advanceTimersByTimeAsync(3000)
    expect(await p).toBe(false)
  })
  it('clearLocalCache: terminate lalu clearIndexedDbPersistence', async () => {
    await syncService.clearLocalCache()
    expect(fs.terminate).toHaveBeenCalledTimes(1)
    expect(fs.clear).toHaveBeenCalledTimes(1)
    expect(fs.terminate.mock.invocationCallOrder[0]).toBeLessThan(fs.clear.mock.invocationCallOrder[0]!)
  })
  it('clearLocalCache: gagal clear tidak melempar', async () => {
    fs.clear.mockRejectedValueOnce(new Error('x'))
    await expect(syncService.clearLocalCache()).resolves.toBeUndefined()
  })
})
