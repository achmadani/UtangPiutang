import type { DateString } from './common'

export interface Payment {
  id: string
  transactionId: string
  /** Integer Rupiah > 0, tidak boleh melebihi sisa saat dibuat. */
  amount: number
  date: DateString
  note: string
  createdAt: Date
  pending: boolean
}

/** Pembayaran tidak bisa diedit; koreksi = hapus lalu tambah baru. */
export interface PaymentInput {
  amount: number
  date: DateString
  note: string
}

export type PaymentField = keyof PaymentInput
