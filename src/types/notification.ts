/** 'h_minus_1' = sehari sebelum jatuh tempo, 'h' = hari jatuh tempo. */
export type ReminderKind = 'h_minus_1' | 'h'

export interface ReminderSpec {
  /** Deterministik: notificationIdFor(transactionId, kind). Rentang 1..2_000_000_000. */
  id: number
  transactionId: string
  kind: ReminderKind
  /** Waktu kirim lokal. */
  at: Date
  title: string
  body: string
}

/** Payload `extra` notifikasi. `source` dipakai untuk mengenali notifikasi milik fitur ini. */
export interface ReminderExtra {
  source: 'due-reminder'
  transactionId: string
  kind: ReminderKind
}

export type NotificationPermission = 'granted' | 'denied' | 'prompt'
