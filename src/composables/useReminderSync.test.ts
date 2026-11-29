import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick } from 'vue'

const calls: string[] = []
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => false } }))
vi.mock('@capacitor/app', () => ({ App: { addListener: vi.fn() } }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('../services/transactionService', () => ({ transactionService: { listen: vi.fn() } }))
vi.mock('../services/contactService', () => ({ contactService: { listen: vi.fn() } }))
vi.mock('../services/authService', () => ({
  authService: { ready: vi.fn(), onAuthChange: vi.fn() },
}))
vi.mock('../services/settingsService', () => ({
  settingsService: { load: vi.fn(), save: vi.fn(async () => {}), clear: vi.fn() },
}))
vi.mock('../services/notificationService', () => ({
  notificationService: {
    isSupported: () => true,
    checkPermission: vi.fn(async () => 'granted'),
    requestPermission: vi.fn(async () => 'granted'),
    cancelAll: vi.fn(async () => void calls.push('cancelAll')),
    sync: vi.fn(async (plan: unknown[]) => void calls.push(`sync:${plan.length}`)),
    onTap: vi.fn(() => () => {}),
  },
}))

import { notificationService } from '../services/notificationService'
import { useAuthStore } from '../stores/auth'
import { useContactsStore } from '../stores/contacts'
import { useSettingsStore } from '../stores/settings'
import { useTransactionsStore } from '../stores/transactions'
import type { Transaction } from '../types'
import { REMINDER_DEBOUNCE_MS, useReminderSync } from './useReminderSync'

function tx(id: string, dueDate: string): Transaction {
  return {
    id,
    contactId: 'c1',
    type: 'utang',
    amount: 1000,
    paidAmount: 0,
    status: 'belum_lunas',
    date: '2020-01-01',
    dueDate,
    note: '',
    createdAt: new Date(),
    updatedAt: new Date(),
    pending: false,
  } as unknown as Transaction
}

let scope: ReturnType<typeof effectScope>

beforeEach(() => {
  vi.useFakeTimers()
  calls.length = 0
  vi.clearAllMocks()
  setActivePinia(createPinia())
  const auth = useAuthStore()
  auth.user = { uid: 'u1', displayName: null, email: null, photoURL: null, providerIds: ['google.com'] }
  const s = useSettingsStore()
  s.loaded = true
  useTransactionsStore().status = 'ready'
  useContactsStore().status = 'ready'
  scope = effectScope()
})
afterEach(() => {
  scope.stop()
  vi.useRealTimers()
})

describe('useReminderSync', () => {
  it('OFF -> cancelAll, tidak schedule', async () => {
    scope.run(() => useReminderSync())
    await vi.advanceTimersByTimeAsync(10)
    expect(calls).toEqual(['cancelAll'])
    expect(notificationService.sync).not.toHaveBeenCalled()
  })

  it('ON -> sync memakai rencana penuh; data berubah -> debounce lalu sync ulang', async () => {
    const settings = useSettingsStore()
    settings.settings.notificationsEnabled = true
    scope.run(() => useReminderSync())
    await vi.advanceTimersByTimeAsync(10)
    expect(calls).toEqual(['sync:0'])

    useTransactionsStore().items = [tx('t1', '2099-12-31')]
    await nextTick()
    await vi.advanceTimersByTimeAsync(REMINDER_DEBOUNCE_MS - 100)
    expect(calls).toEqual(['sync:0'])
    await vi.advanceTimersByTimeAsync(200)
    expect(calls).toEqual(['sync:0', 'sync:2'])
  })

  it('perubahan beruntun digabung (debounce)', async () => {
    useSettingsStore().settings.notificationsEnabled = true
    scope.run(() => useReminderSync())
    await vi.advanceTimersByTimeAsync(10)
    calls.length = 0
    const store = useTransactionsStore()
    store.items = [tx('a', '2099-01-01')]
    await nextTick()
    await vi.advanceTimersByTimeAsync(1000)
    store.items = [tx('a', '2099-01-01'), tx('b', '2099-01-02')]
    await nextTick()
    await vi.advanceTimersByTimeAsync(REMINDER_DEBOUNCE_MS + 50)
    expect(calls).toEqual(['sync:4'])
  })

  it('setting dimatikan -> cancelAll', async () => {
    const settings = useSettingsStore()
    settings.settings.notificationsEnabled = true
    scope.run(() => useReminderSync())
    await vi.advanceTimersByTimeAsync(10)
    calls.length = 0
    settings.settings.notificationsEnabled = false
    await nextTick()
    await vi.advanceTimersByTimeAsync(10)
    expect(calls).toEqual(['cancelAll'])
  })

  it('store settings: izin ditolak -> tetap OFF', async () => {
    vi.mocked(notificationService.requestPermission).mockResolvedValueOnce('denied')
    const settings = useSettingsStore()
    expect(await settings.setNotificationsEnabled(true)).toBe('denied')
    expect(settings.settings.notificationsEnabled).toBe(false)
    expect(await settings.setNotificationsEnabled(true)).toBe('ok')
    expect(settings.settings.notificationsEnabled).toBe(true)
  })
})
