import type {
  AppSettings,
  Contact,
  ReminderKind,
  ReminderSpec,
  Transaction,
} from '../types'
import { notImplemented } from './notImplemented'

/**
 * ID notifikasi deterministik (int32 positif, wajib di Android):
 *   base = fnv1a32(transactionId) % 1_000_000_000
 *   id   = base * 2 + (kind === 'h' ? 1 : 0) + 1      // rentang 1..2_000_000_000
 * fnv1a32: offset 0x811c9dc5, prime 0x01000193, per code unit UTF-16, hasil unsigned (>>> 0).
 */
export function notificationIdFor(transactionId: string, kind: ReminderKind): number {
  return notImplemented('notificationIdFor', transactionId, kind)
}

/**
 * Rencana notifikasi lengkap (sumber kebenaran; notificationService.sync() menerapkannya).
 * - settings.notificationsEnabled false -> [].
 * - Hanya transaksi isActive dengan dueDate != null.
 * - H-1: (dueDate - 1 hari) jam settings.reminderHour:00 lokal; H: dueDate jam yang sama.
 * - Lewati spec dengan at <= now.
 * - Urut at naik, ambil maksimal MAX_SCHEDULED_REMINDERS.
 * - Judul: 'Jatuh tempo besok' / 'Jatuh tempo hari ini'.
 * - Isi: utang   -> 'Utang ke {nama} sisa {Rp} jatuh tempo {besok|hari ini}.'
 *        piutang -> 'Piutang dari {nama} sisa {Rp} jatuh tempo {besok|hari ini}.'
 *   ({Rp} = formatRupiah(remaining), kontak hilang -> 'kontak').
 */
export function buildReminderPlan(
  transactions: readonly Transaction[],
  contactsById: ReadonlyMap<string, Contact>,
  settings: AppSettings,
  now: Date,
): ReminderSpec[] {
  return notImplemented('buildReminderPlan', transactions, contactsById, settings, now)
}
