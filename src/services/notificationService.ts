import { Capacitor } from '@capacitor/core'
import { LocalNotifications, type PermissionStatus } from '@capacitor/local-notifications'
import type { NotificationPermission, ReminderExtra, ReminderSpec, Unsubscribe } from '../types'

const CHANNEL_ID = 'due-reminders'
const SOURCE = 'due-reminder'

/**
 * Wrapper @capacitor/local-notifications. Web: isSupported() false dan semua fungsi no-op
 * (kecuali requestPermission -> 'denied').
 */
export interface NotificationService {
  isSupported(): boolean
  checkPermission(): Promise<NotificationPermission>
  requestPermission(): Promise<NotificationPermission>
  /**
   * Terapkan rencana (hasil buildReminderPlan) secara penuh dan idempoten:
   * getPending -> cancel semua yang extra.source === 'due-reminder' -> schedule semua spec.
   * Android: channelId 'due-reminders' (dibuat sekali via createChannel, importance 4).
   * Permission bukan 'granted' -> hanya cancel, tidak schedule.
   */
  sync(plan: readonly ReminderSpec[]): Promise<void>
  /** Cancel semua notifikasi pending dengan extra.source === 'due-reminder'. */
  cancelAll(): Promise<void>
  /** Listener 'localNotificationActionPerformed' -> callback(transactionId). */
  onTap(callback: (transactionId: string) => void): Unsubscribe
}

function isNative(): boolean {
  return Capacitor.isNativePlatform()
}

function mapPermission(status: PermissionStatus): NotificationPermission {
  const v = status.display
  if (v === 'granted') return 'granted'
  if (v === 'denied') return 'denied'
  return 'prompt'
}

let channelReady = false
async function ensureChannel(): Promise<void> {
  if (channelReady || Capacitor.getPlatform() !== 'android') return
  await LocalNotifications.createChannel({
    id: CHANNEL_ID,
    name: 'Pengingat jatuh tempo',
    description: 'Pengingat transaksi yang akan jatuh tempo',
    importance: 4,
    // 0 = VISIBILITY_PRIVATE: nominal tidak tampil di lock screen.
    visibility: 0,
  })
  channelReady = true
}

async function cancelOwned(): Promise<void> {
  const { notifications } = await LocalNotifications.getPending()
  const owned = notifications
    .filter((n) => (n.extra as Partial<ReminderExtra> | undefined)?.source === SOURCE)
    .map((n) => ({ id: n.id }))
  if (owned.length > 0) await LocalNotifications.cancel({ notifications: owned })
}

export const notificationService: NotificationService = {
  isSupported: isNative,

  async checkPermission() {
    if (!isNative()) return 'denied'
    return mapPermission(await LocalNotifications.checkPermissions())
  },

  async requestPermission() {
    if (!isNative()) return 'denied'
    return mapPermission(await LocalNotifications.requestPermissions())
  },

  async sync(plan) {
    if (!isNative()) return
    await cancelOwned()
    if (plan.length === 0) return
    if ((await notificationService.checkPermission()) !== 'granted') return
    await ensureChannel()
    await LocalNotifications.schedule({
      notifications: plan.map((spec) => {
        const extra: ReminderExtra = {
          source: SOURCE,
          transactionId: spec.transactionId,
          kind: spec.kind,
        }
        return {
          id: spec.id,
          title: spec.title,
          body: spec.body,
          schedule: { at: spec.at, allowWhileIdle: true },
          isExactNotification: false,
          channelId: CHANNEL_ID,
          extra,
        }
      }),
    })
  },

  async cancelAll() {
    if (!isNative()) return
    await cancelOwned()
  },

  onTap(callback) {
    if (!isNative()) return () => {}
    let removed = false
    let handle: { remove: () => Promise<void> } | null = null
    void LocalNotifications.addListener('localNotificationActionPerformed', (event) => {
      const extra = event.notification.extra as Partial<ReminderExtra> | undefined
      if (extra?.source === SOURCE && typeof extra.transactionId === 'string') {
        callback(extra.transactionId)
      }
    }).then((h) => {
      if (removed) void h.remove()
      else handle = h
    })
    return () => {
      removed = true
      void handle?.remove()
    }
  },
}
