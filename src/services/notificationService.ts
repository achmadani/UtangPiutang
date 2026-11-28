import type { NotificationPermission, ReminderSpec, Unsubscribe } from '../types'
import { notImplemented } from '../utils/notImplemented'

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

export const notificationService: NotificationService = {
  isSupported: () => notImplemented('notificationService.isSupported'),
  checkPermission: () => notImplemented('notificationService.checkPermission'),
  requestPermission: () => notImplemented('notificationService.requestPermission'),
  sync: (plan) => notImplemented('notificationService.sync', plan),
  cancelAll: () => notImplemented('notificationService.cancelAll'),
  onTap: (callback) => notImplemented('notificationService.onTap', callback),
}
