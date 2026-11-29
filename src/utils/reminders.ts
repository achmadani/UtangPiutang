import type {
  AppSettings,
  Contact,
  ReminderKind,
  ReminderSpec,
  Transaction,
} from '../types'
import { isActive, remaining } from './calc'
import { addDays, parseDateString } from './date'
import { formatRupiah } from './format'
import { MAX_SCHEDULED_REMINDERS } from './limits'

function fnv1a32(text: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h >>> 0
}

/**
 * ID notifikasi deterministik (int32 positif, wajib di Android):
 *   base = fnv1a32(transactionId) % 1_000_000_000
 *   id   = base * 2 + (kind === 'h' ? 1 : 0) + 1      // rentang 1..2_000_000_000
 */
export function notificationIdFor(transactionId: string, kind: ReminderKind): number {
  const base = fnv1a32(transactionId) % 1_000_000_000
  return base * 2 + (kind === 'h' ? 1 : 0) + 1
}

/**
 * Rencana notifikasi lengkap (sumber kebenaran; notificationService.sync() menerapkannya).
 * Lihat docs/architecture.md §10.
 */
export function buildReminderPlan(
  transactions: readonly Transaction[],
  contactsById: ReadonlyMap<string, Contact>,
  settings: AppSettings,
  now: Date,
): ReminderSpec[] {
  if (!settings.notificationsEnabled) return []
  const specs: ReminderSpec[] = []

  for (const tx of transactions) {
    if (tx.dueDate == null || !isActive(tx)) continue
    const name = contactsById.get(tx.contactId)?.name ?? 'kontak'
    const rp = formatRupiah(remaining(tx.amount, tx.paidAmount))
    const prefix = tx.type === 'utang' ? `Utang ke ${name}` : `Piutang dari ${name}`

    const kinds: [ReminderKind, string, string, string][] = [
      ['h_minus_1', addDays(tx.dueDate, -1), 'Jatuh tempo besok', 'besok'],
      ['h', tx.dueDate, 'Jatuh tempo hari ini', 'hari ini'],
    ]
    for (const [kind, day, title, when] of kinds) {
      const at = parseDateString(day)
      at.setHours(settings.reminderHour, 0, 0, 0)
      if (at.getTime() <= now.getTime()) continue
      specs.push({
        id: notificationIdFor(tx.id, kind),
        transactionId: tx.id,
        kind,
        at,
        title,
        body: `${prefix} sisa ${rp} jatuh tempo ${when}.`,
      })
    }
  }

  specs.sort((a, b) => a.at.getTime() - b.at.getTime() || a.id - b.id)
  return specs.slice(0, MAX_SCHEDULED_REMINDERS)
}
