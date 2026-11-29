import type { TransactionType } from './transaction'

/** Pilihan periode filter laporan (disimpan di query `?periode=`). */
export type ReportPeriod = 'semua' | 'tahun-ini' | '12-bulan'

/** Satu baris pie/donut: kontak teratas atau "Lainnya". */
export interface TopContactItem {
  /** null untuk baris "Lainnya". */
  contactId: string | null
  name: string
  /** Total sisa (Rupiah, integer). */
  value: number
  /** Persen bulat; seluruh baris berjumlah tepat 100 (largest remainder). */
  percent: number
}

export interface TopContactsResult {
  /** Maks n kontak teratas (urut turun). */
  items: TopContactItem[]
  /** Gabungan sisa kontak di luar n teratas; null bila tidak ada. */
  other: TopContactItem | null
  total: number
}

export interface MonthlyFlowPoint {
  /** 'YYYY-MM' */
  key: string
  /** Label singkat Indonesia, mis. 'Mei'. */
  label: string
  /** Total amount utang baru pada bulan tsb. */
  utang: number
  /** Total amount piutang baru pada bulan tsb. */
  piutang: number
}

export interface OverdueItem {
  contactId: string
  name: string
  type: TransactionType
  /** Total sisa yang lewat jatuh tempo. */
  total: number
  /** Jumlah transaksi yang lewat jatuh tempo. */
  count: number
  /** dueDate paling lama (terawal). */
  oldestDueDate: string
}

export interface ReportSummary {
  transactionCount: number
  paidCount: number
  /** Rata-rata amount (dibulatkan); 0 bila kosong. */
  averageAmount: number
  /** Jumlah kontak yang masih punya sisa > 0. */
  activeContactCount: number
}
