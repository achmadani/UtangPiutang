import { describe, expect, it } from 'vitest'
import type { Contact, Transaction, TransactionFilter } from '../types'
import { DEFAULT_FILTER, filterTransactions, normalizeSearch, sortTransactions } from './filter'

function tx(id: string, over: Partial<Transaction> = {}): Transaction {
  return {
    id,
    contactId: 'c1',
    type: 'utang',
    amount: 100,
    paidAmount: 0,
    date: '2026-11-01',
    dueDate: null,
    note: '',
    status: 'belum_lunas',
    createdAt: new Date(0),
    updatedAt: new Date(0),
    pending: false,
    ...over,
  }
}
function contact(id: string, name: string): Contact {
  return { id, name, phone: '', note: '', createdAt: new Date(0), updatedAt: new Date(0), pending: false }
}
const contacts = new Map<string, Contact>([
  ['c1', contact('c1', 'Budi Santoso')],
  ['c2', contact('c2', 'José')],
])
const f = (o: Partial<TransactionFilter> = {}): TransactionFilter => ({ ...DEFAULT_FILTER, ...o })
const ids = (l: Transaction[]) => l.map((t) => t.id)

describe('normalizeSearch', () => {
  it('normalisasi', () => {
    expect(normalizeSearch(' Budi  SANTOSO ')).toBe('budi santoso')
    expect(normalizeSearch('José')).toBe('jose')
    expect(normalizeSearch('')).toBe('')
  })
})

describe('filterTransactions', () => {
  const data = [
    tx('a', { note: 'Beli Motor', date: '2026-11-01' }),
    tx('b', { contactId: 'c2', type: 'piutang', date: '2026-11-10', paidAmount: 50 }),
    tx('c', { date: '2026-11-20', paidAmount: 100, status: 'belum_lunas' }),
    tx('d', { contactId: 'ghost', date: '2026-11-25' }),
  ]
  it('default mengembalikan semua', () => {
    expect(filterTransactions(data, contacts, f())).toHaveLength(4)
  })
  it('query nama kontak case-insensitive, diakritik, dan note', () => {
    expect(ids(filterTransactions(data, contacts, f({ query: 'BUDI' })))).toEqual(['c', 'a'])
    expect(ids(filterTransactions(data, contacts, f({ query: 'jose' })))).toEqual(['b'])
    expect(ids(filterTransactions(data, contacts, f({ query: ' motor ' })))).toEqual(['a'])
    expect(filterTransactions(data, contacts, f({ query: 'zzz' }))).toEqual([])
  })
  it('type', () => {
    expect(ids(filterTransactions(data, contacts, f({ type: 'piutang' })))).toEqual(['b'])
  })
  it('status memakai deriveStatus, bukan tx.status', () => {
    expect(ids(filterTransactions(data, contacts, f({ status: 'aktif' })))).toEqual(['d', 'b', 'a'])
    expect(ids(filterTransactions(data, contacts, f({ status: 'lunas' })))).toEqual(['c'])
    expect(ids(filterTransactions(data, contacts, f({ status: 'lunas_sebagian' })))).toEqual(['b'])
    expect(ids(filterTransactions(data, contacts, f({ status: 'belum_lunas' })))).toEqual(['d', 'a'])
  })
  it('tanggal inklusif', () => {
    expect(
      ids(filterTransactions(data, contacts, f({ dateFrom: '2026-11-10', dateTo: '2026-11-20' }))),
    ).toEqual(['c', 'b'])
    expect(ids(filterTransactions(data, contacts, f({ dateFrom: '2026-11-25' })))).toEqual(['d'])
    expect(ids(filterTransactions(data, contacts, f({ dateTo: '2026-11-01' })))).toEqual(['a'])
  })
  it('dateFrom > dateTo -> []', () => {
    expect(filterTransactions(data, contacts, f({ dateFrom: '2026-12-01', dateTo: '2026-11-01' }))).toEqual([])
  })
  it('contactId', () => {
    expect(ids(filterTransactions(data, contacts, f({ contactId: 'c2' })))).toEqual(['b'])
  })
  it('tidak memutasi input', () => {
    const copy = [...data]
    filterTransactions(data, contacts, f({ sort: 'date_asc' }))
    expect(data).toEqual(copy)
    expect(ids(data)).toEqual(['a', 'b', 'c', 'd'])
  })
})

describe('sortTransactions', () => {
  const data = [
    tx('b', { date: '2026-11-02', amount: 300, paidAmount: 250, dueDate: '2026-12-01' }),
    tx('a', { date: '2026-11-02', amount: 100, dueDate: null }),
    tx('c', { date: '2026-11-05', amount: 300, dueDate: '2026-11-30' }),
    tx('d', { date: '2026-11-01', amount: 50, dueDate: '2026-11-30' }),
  ]
  it('date_desc', () => expect(ids(sortTransactions(data, 'date_desc'))).toEqual(['c', 'a', 'b', 'd']))
  it('date_asc', () => expect(ids(sortTransactions(data, 'date_asc'))).toEqual(['d', 'a', 'b', 'c']))
  it('due_asc null di akhir, tie id', () =>
    expect(ids(sortTransactions(data, 'due_asc'))).toEqual(['c', 'd', 'b', 'a']))
  it('amount_desc', () =>
    expect(ids(sortTransactions(data, 'amount_desc'))).toEqual(['b', 'c', 'a', 'd']))
  it('remaining_desc', () =>
    expect(ids(sortTransactions(data, 'remaining_desc'))).toEqual(['c', 'a', 'b', 'd']))
  it('tidak memutasi', () => {
    sortTransactions(data, 'date_asc')
    expect(ids(data)).toEqual(['b', 'a', 'c', 'd'])
  })
})
