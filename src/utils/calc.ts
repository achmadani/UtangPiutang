import type {
  ContactBalance,
  DashboardSummary,
  DateString,
  DueItem,
  Payment,
  Transaction,
  TransactionStatus,
} from '../types'
import { diffDays } from './date'

/** Subset Transaction yang dibutuhkan perhitungan (memudahkan test). */
export type CalcTransaction = Pick<Transaction, 'type' | 'amount' | 'paidAmount'>

/** Sisa = max(0, amount - paidAmount). Tidak pernah negatif. */
export function remaining(amount: number, paidAmount: number): number {
  return Math.max(0, amount - paidAmount)
}

/** Kelebihan bayar = max(0, paidAmount - amount). 0 bila tidak ada kelebihan. */
export function overpaid(amount: number, paidAmount: number): number {
  return Math.max(0, paidAmount - amount)
}

/**
 * Sumber kebenaran status.
 * paidAmount <= 0 -> 'belum_lunas'; paidAmount >= amount -> 'lunas'; selain itu 'lunas_sebagian'.
 */
export function deriveStatus(amount: number, paidAmount: number): TransactionStatus {
  if (paidAmount <= 0) return 'belum_lunas'
  if (paidAmount >= amount) return 'lunas'
  return 'lunas_sebagian'
}

/** true jika remaining > 0. */
export function isActive(tx: CalcTransaction): boolean {
  return remaining(tx.amount, tx.paidAmount) > 0
}

/** Jumlah amount semua pembayaran. [] -> 0. */
export function sumPayments(payments: readonly Pick<Payment, 'amount'>[]): number {
  let total = 0
  for (const p of payments) total += p.amount
  return total
}

function emptySummary(): DashboardSummary {
  return {
    totalUtang: 0,
    totalPiutang: 0,
    saldoBersih: 0,
    activeUtangCount: 0,
    activePiutangCount: 0,
  }
}

function addToSummary(s: DashboardSummary, tx: CalcTransaction): void {
  const rem = remaining(tx.amount, tx.paidAmount)
  if (rem <= 0) return
  if (tx.type === 'utang') {
    s.totalUtang += rem
    s.activeUtangCount += 1
  } else {
    s.totalPiutang += rem
    s.activePiutangCount += 1
  }
  s.saldoBersih = s.totalPiutang - s.totalUtang
}

/** Ringkasan dashboard dari semua transaksi (sisa per jenis). [] -> semua 0. */
export function dashboardSummary(transactions: readonly CalcTransaction[]): DashboardSummary {
  const s = emptySummary()
  for (const tx of transactions) addToSummary(s, tx)
  return s
}

/** Saldo satu kontak. Kontak tanpa transaksi -> semua 0, transactionCount 0. */
export function contactBalance(
  transactions: readonly Transaction[],
  contactId: string,
): ContactBalance {
  const b: ContactBalance = { ...emptySummary(), contactId, transactionCount: 0 }
  for (const tx of transactions) {
    if (tx.contactId !== contactId) continue
    b.transactionCount += 1
    addToSummary(b, tx)
  }
  return b
}

/** Saldo semua kontak sekaligus (satu kali iterasi). Kontak tanpa transaksi tidak ada di Map. */
export function contactBalances(transactions: readonly Transaction[]): Map<string, ContactBalance> {
  const map = new Map<string, ContactBalance>()
  for (const tx of transactions) {
    let b = map.get(tx.contactId)
    if (!b) {
      b = { ...emptySummary(), contactId: tx.contactId, transactionCount: 0 }
      map.set(tx.contactId, b)
    }
    b.transactionCount += 1
    addToSummary(b, tx)
  }
  return map
}

/** true jika ada transaksi (status apa pun) milik contactId. */
export function contactHasTransactions(
  transactions: readonly Pick<Transaction, 'contactId'>[],
  contactId: string,
): boolean {
  return transactions.some((tx) => tx.contactId === contactId)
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
  const items: DueItem[] = []
  for (const tx of transactions) {
    if (tx.dueDate == null || !isActive(tx)) continue
    const days = diffDays(today, tx.dueDate)
    if (days > withinDays) continue
    items.push({
      transaction: tx,
      remaining: remaining(tx.amount, tx.paidAmount),
      daysUntilDue: days,
      state: days < 0 ? 'overdue' : days === 0 ? 'today' : 'soon',
    })
  }
  items.sort((a, b) => {
    const da = a.transaction.dueDate!
    const db = b.transaction.dueDate!
    if (da !== db) return da < db ? -1 : 1
    if (a.remaining !== b.remaining) return b.remaining - a.remaining
    return a.transaction.id < b.transaction.id ? -1 : a.transaction.id > b.transaction.id ? 1 : 0
  })
  return items
}
