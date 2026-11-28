import type {
  ContactBalance,
  DashboardSummary,
  DateString,
  DueItem,
  Payment,
  Transaction,
  TransactionStatus,
} from '../types'
import { notImplemented } from './notImplemented'

/** Subset Transaction yang dibutuhkan perhitungan (memudahkan test). */
export type CalcTransaction = Pick<Transaction, 'type' | 'amount' | 'paidAmount'>

/** Sisa = max(0, amount - paidAmount). Tidak pernah negatif. */
export function remaining(amount: number, paidAmount: number): number {
  return notImplemented('remaining', amount, paidAmount)
}

/**
 * Sumber kebenaran status.
 * paidAmount <= 0 -> 'belum_lunas'; paidAmount >= amount -> 'lunas'; selain itu 'lunas_sebagian'.
 */
export function deriveStatus(amount: number, paidAmount: number): TransactionStatus {
  return notImplemented('deriveStatus', amount, paidAmount)
}

/** true jika remaining > 0. */
export function isActive(tx: CalcTransaction): boolean {
  return notImplemented('isActive', tx)
}

/** Jumlah amount semua pembayaran. [] -> 0. */
export function sumPayments(payments: readonly Pick<Payment, 'amount'>[]): number {
  return notImplemented('sumPayments', payments)
}

/** Ringkasan dashboard dari semua transaksi (sisa per jenis). [] -> semua 0. */
export function dashboardSummary(transactions: readonly CalcTransaction[]): DashboardSummary {
  return notImplemented('dashboardSummary', transactions)
}

/** Saldo satu kontak. Kontak tanpa transaksi -> semua 0, transactionCount 0. */
export function contactBalance(
  transactions: readonly Transaction[],
  contactId: string,
): ContactBalance {
  return notImplemented('contactBalance', transactions, contactId)
}

/** Saldo semua kontak sekaligus (satu kali iterasi). Kontak tanpa transaksi tidak ada di Map. */
export function contactBalances(transactions: readonly Transaction[]): Map<string, ContactBalance> {
  return notImplemented('contactBalances', transactions)
}

/** true jika ada transaksi (status apa pun) milik contactId. */
export function contactHasTransactions(
  transactions: readonly Pick<Transaction, 'contactId'>[],
  contactId: string,
): boolean {
  return notImplemented('contactHasTransactions', transactions, contactId)
}

/**
 * Daftar jatuh tempo untuk dashboard.
 * Masuk jika: isActive, dueDate != null, dan diffDays(today, dueDate) <= withinDays
 * (termasuk semua yang lewat jatuh tempo, tanpa batas bawah).
 * state: < 0 'overdue', = 0 'today', > 0 'soon'.
 * Urut: dueDate naik, lalu remaining turun, lalu id naik (stabil).
 */
export function dueItems(
  transactions: readonly Transaction[],
  today: DateString,
  withinDays: number,
): DueItem[] {
  return notImplemented('dueItems', transactions, today, withinDays)
}
