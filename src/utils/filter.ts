import type { Contact, Transaction, TransactionFilter } from '../types'
import { deriveStatus, remaining } from './calc'

export const DEFAULT_FILTER: Readonly<TransactionFilter> = {
  query: '',
  type: 'semua',
  status: 'semua',
  dateFrom: null,
  dateTo: null,
  contactId: null,
  sort: 'date_desc',
}

/** lowercase, trim, spasi ganda -> satu, hapus diakritik (NFD). */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Filter in-memory. Status memakai deriveStatus(), BUKAN tx.status.
 * Lalu diurutkan dengan sortTransactions. Tidak memutasi input.
 */
export function filterTransactions(
  transactions: readonly Transaction[],
  contactsById: ReadonlyMap<string, Contact>,
  filter: TransactionFilter,
): Transaction[] {
  const { dateFrom, dateTo } = filter
  if (dateFrom != null && dateTo != null && dateFrom > dateTo) return []
  const q = normalizeSearch(filter.query)

  const out = transactions.filter((tx) => {
    if (filter.type !== 'semua' && tx.type !== filter.type) return false
    if (filter.contactId != null && tx.contactId !== filter.contactId) return false
    if (filter.status !== 'semua') {
      const st = deriveStatus(tx.amount, tx.paidAmount)
      if (filter.status === 'aktif') {
        if (st === 'lunas') return false
      } else if (st !== filter.status) return false
    }
    if (dateFrom != null && tx.date < dateFrom) return false
    if (dateTo != null && tx.date > dateTo) return false
    if (q) {
      const name = normalizeSearch(contactsById.get(tx.contactId)?.name ?? '')
      const note = normalizeSearch(tx.note ?? '')
      if (!name.includes(q) && !note.includes(q)) return false
    }
    return true
  })
  return sortTransactions(out, filter.sort)
}

function cmpId(a: Transaction, b: Transaction): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

function cmpStr(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

/**
 * Urutan stabil, tie-breaker akhir: id naik.
 * due_asc: dueDate null ditaruh paling akhir.
 */
export function sortTransactions(
  transactions: readonly Transaction[],
  sort: TransactionFilter['sort'],
): Transaction[] {
  const primary = (a: Transaction, b: Transaction): number => {
    switch (sort) {
      case 'date_desc':
        return cmpStr(b.date, a.date)
      case 'date_asc':
        return cmpStr(a.date, b.date)
      case 'due_asc':
        if (a.dueDate == null && b.dueDate == null) return 0
        if (a.dueDate == null) return 1
        if (b.dueDate == null) return -1
        return cmpStr(a.dueDate, b.dueDate)
      case 'amount_desc':
        return b.amount - a.amount
      case 'remaining_desc':
        return remaining(b.amount, b.paidAmount) - remaining(a.amount, a.paidAmount)
    }
  }
  return [...transactions].sort((a, b) => primary(a, b) || cmpId(a, b))
}
