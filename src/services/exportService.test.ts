import { beforeEach, describe, expect, it, vi } from 'vitest'

const native = { value: false }
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => native.value } }))
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: { writeFile: vi.fn(async () => ({ uri: 'file:///cache/x.csv' })) },
}))
vi.mock('@capacitor/share', () => ({ Share: { share: vi.fn(async () => ({})) } }))

import { Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { exportService } from './exportService'

const now = new Date(2026, 10, 29, 9, 5)

beforeEach(() => vi.clearAllMocks())

describe('exportService', () => {
  it('web: unduh via anchor', async () => {
    native.value = false
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const r = await exportService.exportTransactionsCsv([], new Map(), now)
    expect(r).toEqual({ fileName: 'utang-piutang-20261129-0905.csv', rowCount: 0, method: 'download' })
    expect(click).toHaveBeenCalled()
  })

  it('native: tulis ke Cache lalu share', async () => {
    native.value = true
    const r = await exportService.exportTransactionsCsv([], new Map(), now)
    expect(r.method).toBe('share')
    expect(Filesystem.writeFile).toHaveBeenCalledWith(
      expect.objectContaining({ path: r.fileName, directory: 'CACHE', encoding: 'utf8' }),
    )
    expect(Share.share).toHaveBeenCalledWith(expect.objectContaining({ files: ['file:///cache/x.csv'] }))
  })

  it('native: share dibatalkan bukan error; gagal tulis -> export/failed', async () => {
    native.value = true
    vi.mocked(Share.share).mockRejectedValueOnce(new Error('Share canceled'))
    await expect(exportService.exportTransactionsCsv([], new Map(), now)).resolves.toBeTruthy()
    vi.mocked(Filesystem.writeFile).mockRejectedValueOnce(new Error('disk'))
    await expect(exportService.exportTransactionsCsv([], new Map(), now)).rejects.toMatchObject({
      code: 'export/failed',
    })
  })
})
