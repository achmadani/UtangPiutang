import type { Transaction } from './transaction'

/** Semua nilai = SISA (amount - paidAmount), bukan nominal pokok. */
export interface DashboardSummary {
  /** Sisa utang saya (type 'utang'). */
  totalUtang: number
  /** Sisa piutang saya (type 'piutang'). */
  totalPiutang: number
  /** totalPiutang - totalUtang. Positif = orang lain berutang lebih banyak ke saya. */
  saldoBersih: number
  activeUtangCount: number
  activePiutangCount: number
}

export interface ContactBalance extends DashboardSummary {
  contactId: string
  /** Jumlah semua transaksi kontak (termasuk lunas). */
  transactionCount: number
}

export type DueState = 'overdue' | 'today' | 'soon'

export interface DueItem {
  transaction: Transaction
  remaining: number
  /** dueDate - today dalam hari. Negatif = lewat jatuh tempo. */
  daysUntilDue: number
  state: DueState
}
