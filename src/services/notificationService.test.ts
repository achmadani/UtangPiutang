import { beforeEach, describe, expect, it, vi } from 'vitest'

const calls: string[] = []
const native = { value: true }
const pending = { value: [] as { id: number; extra?: unknown }[] }
const perm = { value: 'granted' }

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: () => native.value,
    getPlatform: () => (native.value ? 'android' : 'web'),
  },
}))
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: vi.fn(async () => ({ display: perm.value })),
    requestPermissions: vi.fn(async () => ({ display: perm.value })),
    createChannel: vi.fn(async () => void calls.push('channel')),
    getPending: vi.fn(async () => ({ notifications: pending.value })),
    cancel: vi.fn(async (o: unknown) => void calls.push(`cancel:${JSON.stringify(o)}`)),
    schedule: vi.fn(async (o: unknown) => {
      calls.push('schedule')
      schedulePayloads.push(o)
    }),
    addListener: vi.fn(),
  },
}))
const schedulePayloads: unknown[] = []

import { LocalNotifications } from '@capacitor/local-notifications'
import type { ReminderSpec } from '../types'
import { notificationService } from './notificationService'

const spec = (id: number): ReminderSpec => ({
  id,
  transactionId: `t${id}`,
  kind: 'h',
  at: new Date(2030, 0, 1, 8),
  title: 'T',
  body: 'B',
})

beforeEach(() => {
  calls.length = 0
  schedulePayloads.length = 0
  native.value = true
  perm.value = 'granted'
  pending.value = []
  vi.clearAllMocks()
})

describe('notificationService', () => {
  it('sync: cancel milik sendiri dulu, lalu schedule dengan isExactNotification false', async () => {
    pending.value = [
      { id: 1, extra: { source: 'due-reminder' } },
      { id: 2, extra: { source: 'lain' } },
    ]
    await notificationService.sync([spec(10), spec(11)])
    expect(calls.findIndex((c) => c.startsWith('cancel'))).toBeLessThan(calls.indexOf('schedule'))
    expect(calls.find((c) => c.startsWith('cancel'))).toBe('cancel:{"notifications":[{"id":1}]}')
    const payload = schedulePayloads[0] as { notifications: Record<string, unknown>[] }
    expect(payload.notifications).toHaveLength(2)
    for (const n of payload.notifications) {
      expect(n.isExactNotification).toBe(false)
      expect(n.channelId).toBe('due-reminders')
      expect((n.extra as { source: string }).source).toBe('due-reminder')
    }
  })

  it('sync: izin belum granted -> hanya cancel', async () => {
    perm.value = 'denied'
    pending.value = [{ id: 1, extra: { source: 'due-reminder' } }]
    await notificationService.sync([spec(10)])
    expect(LocalNotifications.schedule).not.toHaveBeenCalled()
    expect(LocalNotifications.cancel).toHaveBeenCalled()
  })

  it('sync: rencana kosong -> hanya cancel', async () => {
    await notificationService.sync([])
    expect(LocalNotifications.schedule).not.toHaveBeenCalled()
  })

  it('cancelAll tanpa pending tidak memanggil cancel', async () => {
    await notificationService.cancelAll()
    expect(LocalNotifications.cancel).not.toHaveBeenCalled()
  })

  it('web: no-op aman, requestPermission -> denied', async () => {
    native.value = false
    expect(notificationService.isSupported()).toBe(false)
    await notificationService.sync([spec(1)])
    await notificationService.cancelAll()
    expect(await notificationService.requestPermission()).toBe('denied')
    expect(LocalNotifications.getPending).not.toHaveBeenCalled()
    expect(LocalNotifications.schedule).not.toHaveBeenCalled()
  })
})
