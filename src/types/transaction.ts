import type { DateString } from './common'

/**
 * - 'utang'   : SAYA berutang ke kontak (saya wajib bayar).
 * - 'piutang' : KONTAK berutang ke saya (saya menagih).
 */
export type TransactionType = 'utang' | 'piutang'

/** Status disimpan di Firestore untuk keperluan data, tetapi UI WAJIB memakai deriveStatus(). */
export type TransactionStatus = 'belum_lunas' | 'lunas_sebagian' | 'lunas'

export interface Transaction {
  id: string
  contactId: string
  type: TransactionType
  /** Nominal pokok, integer Rupiah, 1..1_000_000_000_000. */
  amount: number
  /** Denormalisasi: jumlah semua pembayaran, integer >= 0. Diubah HANYA oleh paymentService. */
  paidAmount: number
  date: DateString
  /** null jika tanpa jatuh tempo. Jika ada, >= date. */
  dueDate: DateString | null
  note: string
  /** Nilai tersimpan; bisa tertinggal jika ada konflik multi-device. Gunakan deriveStatus(). */
  status: TransactionStatus
  createdAt: Date
  updatedAt: Date
  pending: boolean
}

/** Data form transaksi. */
export interface TransactionInput {
  contactId: string
  type: TransactionType
  amount: number
  date: DateString
  dueDate: DateString | null
  note: string
}

export type TransactionCreateInput = TransactionInput
/** Hanya field yang berubah. paidAmount & status TIDAK boleh diisi dari form. */
export type TransactionUpdateInput = Partial<TransactionInput>
export type TransactionField = keyof TransactionInput
