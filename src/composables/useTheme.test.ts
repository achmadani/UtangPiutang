import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => false, getPlatform: () => 'web' } }))
vi.mock('../services/settingsService', () => ({
  settingsService: { load: vi.fn(), save: vi.fn(async () => {}), clear: vi.fn() },
}))
vi.mock('../services/notificationService', () => ({ notificationService: {} }))

import { useSettingsStore } from '../stores/settings'
import { useTheme } from './useTheme'

type Cb = (e: { matches: boolean }) => void
function mockMedia(initial: boolean, legacy = false) {
  const state = { matches: initial, cbs: [] as Cb[] }
  const mql: Record<string, unknown> = {
    get matches() {
      return state.matches
    },
    addListener: (cb: Cb) => state.cbs.push(cb),
    removeListener: (cb: Cb) => void (state.cbs = state.cbs.filter((c) => c !== cb)),
  }
  if (!legacy) {
    mql.addEventListener = (_: string, cb: Cb) => state.cbs.push(cb)
    mql.removeEventListener = (_: string, cb: Cb) => void (state.cbs = state.cbs.filter((c) => c !== cb))
  }
  vi.stubGlobal('matchMedia', () => mql)
  return {
    set(v: boolean) {
      state.matches = v
      state.cbs.forEach((cb) => cb({ matches: v }))
    },
    count: () => state.cbs.length,
  }
}

const isDark = () => document.documentElement.classList.contains('dark')

beforeEach(() => {
  setActivePinia(createPinia())
  document.documentElement.className = ''
  document.documentElement.style.colorScheme = ''
})

describe('useTheme', () => {
  it('light dan dark', async () => {
    mockMedia(true)
    const store = useSettingsStore()
    effectScope().run(() => useTheme())
    store.settings.theme = 'light'
    await nextTick()
    expect(isDark()).toBe(false)
    expect(document.documentElement.style.colorScheme).toBe('light')
    store.settings.theme = 'dark'
    await nextTick()
    expect(isDark()).toBe(true)
    expect(document.documentElement.style.colorScheme).toBe('dark')
    expect(document.querySelector('meta[name="color-scheme"]')?.getAttribute('content')).toBe('dark')
  })

  it('system mengikuti media query dan perubahannya', async () => {
    const media = mockMedia(true)
    const store = useSettingsStore()
    effectScope().run(() => useTheme())
    expect(isDark()).toBe(true)
    media.set(false)
    expect(isDark()).toBe(false)
    media.set(true)
    expect(isDark()).toBe(true)
    store.settings.theme = 'light'
    await nextTick()
    media.set(true)
    expect(isDark()).toBe(false) // setting eksplisit mengabaikan sistem
  })

  it('fallback addListener untuk WebView lama + cleanup', () => {
    const media = mockMedia(false, true)
    const scope = effectScope()
    scope.run(() => useTheme())
    expect(media.count()).toBe(1)
    media.set(true)
    expect(isDark()).toBe(true)
    scope.stop()
    expect(media.count()).toBe(0)
  })
})
