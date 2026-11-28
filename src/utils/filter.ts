import type { Contact, Transaction, TransactionFilter } from '../types'
import { notImplemented } from './notImplemented'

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
  return notImplemented('normalizeSearch', text)
}

/**
 * Filter in-memory. Status memakai deriveStatus(), BUKAN tx.status.
 * query cocok jika normalizeSearch(namaKontak) atau normalizeSearch(note) mengandung query.
 * dateFrom/dateTo inklusif terhadap tx.date (perbandingan string). dateFrom > dateTo -> [].
 * Lalu diurutkan dengan sortTransactions. Tidak memutasi input.
 */
export function filterTransactions(
  transactions: readonly Transaction[],
  contactsById: ReadonlyMap<string, Contact>,
  filter: TransactionFilter,
): Transaction[] {
  return notImplemented('filterTransactions', transactions, contactsById, filter)
}

/**
 * Urutan stabil, tie-breaker akhir: id naik.
 * due_asc: dueDate null ditaruh paling akhir.
 */
export function sortTransactions(
  transactions: readonly Transaction[],
  sort: TransactionFilter['sort'],
): Transaction[] {
  return notImplemented('sortTransactions', transactions, sort)
}
