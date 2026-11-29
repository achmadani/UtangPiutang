import { beforeEach, describe, expect, it, vi } from 'vitest'

const store = new Map<string, string>()
vi.mock('@capacitor/preferences', () => ({
  Preferences: {
    get: vi.fn(async ({ key }: { key: string }) => ({ value: store.get(key) ?? null })),
    set: vi.fn(async ({ key, value }: { key: string; value: string }) => void store.set(key, value)),
    remove: vi.fn(async ({ key }: { key: string }) => void store.delete(key)),
  },
}))

import { DEFAULT_SETTINGS, SETTINGS_KEY } from '../utils/settings'
import { settingsService } from './settingsService'

beforeEach(() => store.clear())

describe('settingsService', () => {
  it('load: kosong -> default', async () => {
    expect(await settingsService.load()).toEqual(DEFAULT_SETTINGS)
  })
  it('load: JSON rusak -> default, tidak throw', async () => {
    store.set(SETTINGS_KEY, '{rusak')
    expect(await settingsService.load()).toEqual(DEFAULT_SETTINGS)
  })
  it('save lalu load; nilai tidak valid dinormalisasi', async () => {
    await settingsService.save({ ...DEFAULT_SETTINGS, notificationsEnabled: true, reminderHour: 99 })
    const loaded = await settingsService.load()
    expect(loaded.notificationsEnabled).toBe(true)
    expect(loaded.reminderHour).toBe(8)
  })
  it('clear menghapus key', async () => {
    await settingsService.save({ ...DEFAULT_SETTINGS, notificationsEnabled: true })
    await settingsService.clear()
    expect(store.has(SETTINGS_KEY)).toBe(false)
    expect((await settingsService.load()).notificationsEnabled).toBe(false)
  })
})
