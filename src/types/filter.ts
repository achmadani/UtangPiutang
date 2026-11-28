import type { DateString } from './common'
import type { TransactionStatus, TransactionType } from './transaction'

/** 'aktif' = belum_lunas + lunas_sebagian. */
export type StatusFilter = TransactionStatus | 'aktif' | 'semua'
export type TypeFilter = TransactionType | 'semua'

export type TransactionSort =
  | 'date_desc'
  | 'date_asc'
  | 'due_asc'
  | 'amount_desc'
  | 'remaining_desc'

export interface TransactionFilter {
  /** Dicocokkan (case-insensitive, trim) ke nama kontak dan catatan transaksi. '' = semua. */
  query: string
  type: TypeFilter
  status: StatusFilter
  /** Batas bawah inklusif untuk Transaction.date. null = tanpa batas. */
  dateFrom: DateString | null
  /** Batas atas inklusif untuk Transaction.date. null = tanpa batas. */
  dateTo: DateString | null
  /** Batasi ke satu kontak. null = semua kontak. */
  contactId: string | null
  sort: TransactionSort
}
