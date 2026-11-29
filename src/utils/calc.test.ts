import { describe, expect, it } from 'vitest'
import type { Transaction } from '../types'
import {
  contactBalance,
  contactBalances,
  contactHasTransactions,
  dashboardSummary,
  deriveStatus,
  dueItems,
  isActive,
  overpaid,
  remaining,
  sumPayments,
} from './calc'

let seq = 0
function tx(over: Partial<Transaction> = {}): Transaction {
  seq++
  return {
    id: `t${seq}`,
    contactId: 'c1',
    type: 'utang',
    amount: 100000,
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

describe('remaining', () => {
  it.each([
    [100000, 0, 100000],
    [100000, 40000, 60000],
    [100000, 100000, 0],
    [100000, 150000, 0],
  ])('(%s, %s) = %s', (a, p, o) => expect(remaining(a, p)).toBe(o))
})

describe('deriveStatus', () => {
  it('semua kasus', () => {
    expect(deriveStatus(100, 0)).toBe('belum_lunas')
    expect(deriveStatus(100, 1)).toBe('lunas_sebagian')
    expect(deriveStatus(100, 99)).toBe('lunas_sebagian')
    expect(deriveStatus(100, 100)).toBe('lunas')
    expect(deriveStatus(100, 150)).toBe('lunas')
    expect(deriveStatus(100, -5)).toBe('belum_lunas')
  })
})

describe('isActive', () => {
  it('tanpa pembayaran aktif, lunas tidak, bayar lebih tidak', () => {
    expect(isActive({ type: 'utang', amount: 100, paidAmount: 0 })).toBe(true)
    expect(isActive({ type: 'utang', amount: 100, paidAmount: 100 })).toBe(false)
    expect(isActive({ type: 'utang', amount: 100, paidAmount: 120 })).toBe(false)
  })
})

describe('sumPayments', () => {
  it('menjumlah', () => {
    expect(sumPayments([])).toBe(0)
    expect(sumPayments([{ amount: 1000 }, { amount: 2500 }])).toBe(3500)
  })
})

describe('dashboardSummary', () => {
  it('kosong -> 0', () => {
    expect(dashboardSummary([])).toEqual({
      totalUtang: 0,
      totalPiutang: 0,
      saldoBersih: 0,
      activeUtangCount: 0,
      activePiutangCount: 0,
    })
  })
  it('campuran, sebagian lunas, lunas tidak dihitung', () => {
    const s = dashboardSummary([
      tx({ type: 'utang', amount: 100000, paidAmount: 40000 }),
      tx({ type: 'utang', amount: 50000, paidAmount: 50000 }),
      tx({ type: 'piutang', amount: 200000, paidAmount: 0 }),
      tx({ type: 'piutang', amount: 30000, paidAmount: 30000 }),
    ])
    expect(s).toEqual({
      totalUtang: 60000,
      totalPiutang: 200000,
      saldoBersih: 140000,
      activeUtangCount: 1,
      activePiutangCount: 1,
    })
  })
  it('saldoBersih bisa negatif', () => {
    const s = dashboardSummary([
      tx({ type: 'utang', amount: 500000 }),
      tx({ type: 'piutang', amount: 100000 }),
    ])
    expect(s.saldoBersih).toBe(-400000)
  })
  it('bayar lebih tidak membuat total negatif', () => {
    const s = dashboardSummary([tx({ type: 'utang', amount: 100, paidAmount: 500 })])
    expect(s.totalUtang).toBe(0)
    expect(s.activeUtangCount).toBe(0)
  })
})

describe('contactBalance / contactBalances', () => {
  const all = [
    tx({ contactId: 'a', type: 'utang', amount: 100000, paidAmount: 25000 }),
    tx({ contactId: 'a', type: 'piutang', amount: 40000 }),
    tx({ contactId: 'a', type: 'piutang', amount: 10000, paidAmount: 10000 }),
    tx({ contactId: 'b', type: 'piutang', amount: 70000 }),
  ]
  it('kontak tanpa transaksi', () => {
    expect(contactBalance(all, 'zzz')).toEqual({
      contactId: 'zzz',
      totalUtang: 0,
      totalPiutang: 0,
      saldoBersih: 0,
      activeUtangCount: 0,
      activePiutangCount: 0,
      transactionCount: 0,
    })
  })
  it('hanya transaksi kontak, count termasuk lunas', () => {
    expect(contactBalance(all, 'a')).toEqual({
      contactId: 'a',
      totalUtang: 75000,
      totalPiutang: 40000,
      saldoBersih: -35000,
      activeUtangCount: 1,
      activePiutangCount: 1,
      transactionCount: 3,
    })
  })
  it('contactBalances sama dengan contactBalance per kontak', () => {
    const m = contactBalances(all)
    expect([...m.keys()].sort()).toEqual(['a', 'b'])
    expect(m.get('a')).toEqual(contactBalance(all, 'a'))
    expect(m.get('b')).toEqual(contactBalance(all, 'b'))
    expect(m.has('zzz')).toBe(false)
    expect(contactBalances([]).size).toBe(0)
  })
})

describe('contactHasTransactions', () => {
  it('true/false', () => {
    const list = [{ contactId: 'a' }, { contactId: 'b' }]
    expect(contactHasTransactions(list, 'a')).toBe(true)
    expect(contactHasTransactions(list, 'c')).toBe(false)
    expect(contactHasTransactions([], 'a')).toBe(false)
  })
  it('transaksi lunas tetap dihitung', () => {
    expect(contactHasTransactions([tx({ contactId: 'x', paidAmount: 100000 })], 'x')).toBe(true)
  })
})

describe('dueItems', () => {
  const today = '2026-11-28'
  it('state & batas', () => {
    const items = dueItems(
      [
        tx({ id: 'over', dueDate: '2026-11-20' }),
        tx({ id: 'today', dueDate: '2026-11-28' }),
        tx({ id: 'edge', dueDate: '2026-12-05' }),
        tx({ id: 'far', dueDate: '2026-12-06' }),
        tx({ id: 'null', dueDate: null }),
        tx({ id: 'paid', dueDate: '2026-11-29', paidAmount: 100000 }),
        tx({ id: 'tomorrow', dueDate: '2026-11-29' }),
      ],
      today,
      7,
    )
    expect(items.map((i) => [i.transaction.id, i.state, i.daysUntilDue])).toEqual([
      ['over', 'overdue', -8],
      ['today', 'today', 0],
      ['tomorrow', 'soon', 1],
      ['edge', 'soon', 7],
    ])
  })
  it('remaining dihitung dari sisa', () => {
    const [i] = dueItems([tx({ dueDate: today, paidAmount: 30000 })], today, 7)
    expect(i!.remaining).toBe(70000)
  })
  it('urut dueDate naik, remaining turun, id naik', () => {
    const items = dueItems(
      [
        tx({ id: 'd', dueDate: '2026-11-30', amount: 100 }),
        tx({ id: 'b', dueDate: '2026-11-29', amount: 100 }),
        tx({ id: 'c', dueDate: '2026-11-29', amount: 500 }),
        tx({ id: 'a', dueDate: '2026-11-29', amount: 100 }),
      ],
      today,
      7,
    )
    expect(items.map((i) => i.transaction.id)).toEqual(['c', 'a', 'b', 'd'])
  })
  it('lewat jatuh tempo jauh tetap masuk', () => {
    expect(dueItems([tx({ dueDate: '2020-01-01' })], today, 7)).toHaveLength(1)
  })
})

describe('overpaid', () => {
  it('kelebihan bayar tidak pernah negatif', () => {
    expect(overpaid(100, 150)).toBe(50)
    expect(overpaid(100, 100)).toBe(0)
    expect(overpaid(100, 40)).toBe(0)
    expect(remaining(100, 150)).toBe(0)
  })
})
