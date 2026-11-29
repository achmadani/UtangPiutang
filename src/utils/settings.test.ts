import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, normalizeSettings, normalizeTheme } from './settings'

describe('normalizeSettings', () => {
  it.each([null, undefined, 'x', 42, {}, []])('%j -> default', (v) =>
    expect(normalizeSettings(v)).toEqual(DEFAULT_SETTINGS),
  )
  it('jam di luar rentang / non-integer -> 8', () => {
    expect(normalizeSettings({ reminderHour: 25 }).reminderHour).toBe(8)
    expect(normalizeSettings({ reminderHour: -1 }).reminderHour).toBe(8)
    expect(normalizeSettings({ reminderHour: 7.5 }).reminderHour).toBe(8)
    expect(normalizeSettings({ reminderHour: '9' }).reminderHour).toBe(8)
  })
  it('dueSoonDays di luar rentang -> 7', () => {
    expect(normalizeSettings({ dueSoonDays: 0 }).dueSoonDays).toBe(7)
    expect(normalizeSettings({ dueSoonDays: 31 }).dueSoonDays).toBe(7)
  })
  it('mempertahankan nilai valid dan batas', () => {
    expect(
      normalizeSettings({ version: 1, notificationsEnabled: true, reminderHour: 0, dueSoonDays: 30 }),
    ).toEqual({ version: 1, notificationsEnabled: true, reminderHour: 0, dueSoonDays: 30, theme: 'system' })
    expect(normalizeSettings({ reminderHour: 23, dueSoonDays: 1 })).toMatchObject({
      reminderHour: 23,
      dueSoonDays: 1,
    })
  })
  it('notificationsEnabled non-boolean -> false', () => {
    expect(normalizeSettings({ notificationsEnabled: 'true' }).notificationsEnabled).toBe(false)
  })
  it('theme: nilai valid dipertahankan, tidak valid -> system', () => {
    expect(normalizeSettings({ theme: 'dark' }).theme).toBe('dark')
    expect(normalizeSettings({ theme: 'light' }).theme).toBe('light')
    expect(normalizeSettings({ theme: 'biru' }).theme).toBe('system')
    expect(normalizeSettings({ theme: 1 }).theme).toBe('system')
    expect(normalizeSettings({}).theme).toBe('system')
    expect(normalizeTheme(null)).toBe('system')
  })
})
