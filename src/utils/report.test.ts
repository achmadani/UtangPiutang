import { describe, expect, it } from 'vitest'
import type { TransactionType } from '../types'
import {
  formatCompactRupiah,
  monthlyFlow,
  monthsForPeriod,
  niceTicks,
  overdueRanking,
  periodFilter,
  reportSummary,
  roundedPercents,
  topByContact,
} from './report'

let seq = 0
function tx(o: {
  contactId?: string
  type?: TransactionType
  amount?: number
  paidAmount?: number
  date?: string
  dueDate?: string | null
}) {
  return {
    id: `t${seq++}`,
    contactId: 'a',
    type: 'piutang' as TransactionType,
    amount: 1000,
    paidAmount: 0,
    date: '2026-06-15',
    dueDate: null,
    ...o,
  }
}
const contacts = new Map([
  ['a', { name: 'Ani' }],
  ['b', { name: 'Budi' }],
  ['c', { name: '  ' }],
])
const TODAY = '2026-11-29'

describe('periodFilter', () => {
  const list = [
    tx({ date: '2025-12-31' }),
    tx({ date: '2026-01-01' }),
    tx({ date: '2025-12-01' }),
    tx({ date: '2025-11-30' }),
    tx({ date: '2026-11-30' }),
  ]
  it('semua', () => expect(periodFilter(list, 'semua', TODAY)).toHaveLength(5))
  it('tahun ini: batas 1 Jan', () => {
    expect(periodFilter(list, 'tahun-ini', TODAY).map((t) => t.date)).toEqual(['2026-01-01', '2026-11-30'])
  })
  it('12 bulan: mulai Des 2025 s.d. Nov 2026', () => {
    const r = periodFilter(list, '12-bulan', TODAY).map((t) => t.date)
    expect(r).toContain('2025-12-01')
    expect(r).not.toContain('2025-11-30')
    expect(r).toContain('2026-11-30')
  })
  it('12 bulan di bulan Januari melintasi tahun', () => {
    const r = periodFilter([tx({ date: '2025-02-01' }), tx({ date: '2025-01-31' })], '12-bulan', '2026-01-10')
    expect(r.map((t) => t.date)).toEqual(['2025-02-01'])
  })
})

describe('monthsForPeriod', () => {
  it('tahun ini = nomor bulan', () => expect(monthsForPeriod('tahun-ini', TODAY)).toBe(11))
  it('lainnya 12', () => {
    expect(monthsForPeriod('semua', TODAY)).toBe(12)
    expect(monthsForPeriod('12-bulan', TODAY)).toBe(12)
  })
})

describe('roundedPercents', () => {
  it('berjumlah 100', () => {
    for (const vals of [[1, 1, 1], [1, 1, 1, 1, 1, 1], [33, 33, 34], [1, 2, 3, 4, 5, 6, 7]]) {
      expect(roundedPercents(vals).reduce((a, b) => a + b, 0)).toBe(100)
    }
  })
  it('total 0', () => expect(roundedPercents([0, 0])).toEqual([0, 0]))
})

describe('topByContact', () => {
  it('kosong bila semua lunas atau jenis lain', () => {
    const r = topByContact([tx({ paidAmount: 1000 }), tx({ type: 'utang' })], contacts, 'piutang')
    expect(r).toEqual({ items: [], other: null, total: 0 })
  })
  it('menjumlah sisa per kontak, urut turun', () => {
    const r = topByContact(
      [tx({ contactId: 'a', amount: 1000, paidAmount: 400 }), tx({ contactId: 'b', amount: 5000 }), tx({ contactId: 'a', amount: 200 })],
      contacts,
      'piutang',
    )
    expect(r.items.map((i) => [i.name, i.value])).toEqual([['Budi', 5000], ['Ani', 800]])
    expect(r.total).toBe(5800)
    expect(r.other).toBeNull()
  })
  it('kontak terhapus / nama kosong', () => {
    const r = topByContact([tx({ contactId: 'zzz' }), tx({ contactId: 'c' })], contacts, 'piutang')
    expect(r.items.map((i) => i.name)).toEqual(['Kontak terhapus', 'Kontak terhapus'])
  })
  it('n teratas + Lainnya, persen berjumlah 100', () => {
    const txs = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => tx({ contactId: id, amount: 1000 }))
    const r = topByContact(txs, contacts, 'piutang', 5)
    expect(r.items).toHaveLength(5)
    expect(r.other).toMatchObject({ name: 'Lainnya', value: 2000, contactId: null })
    const sum = r.items.reduce((s, i) => s + i.percent, 0) + r.other!.percent
    expect(sum).toBe(100)
    expect(r.total).toBe(7000)
  })
})

describe('monthlyFlow', () => {
  it('12 bulan berakhir di bulan ini, melintasi tahun', () => {
    const r = monthlyFlow([], 12, '2026-03-05')
    expect(r[0].key).toBe('2025-04')
    expect(r[11].key).toBe('2026-03')
    expect(r.map((p) => p.label).slice(0, 3)).toEqual(['Apr', 'Mei', 'Jun'])
  })
  it('menjumlah per bulan dan abaikan di luar rentang', () => {
    const r = monthlyFlow(
      [
        tx({ date: '2026-11-01', amount: 100 }),
        tx({ date: '2026-11-30', amount: 50, type: 'utang' }),
        tx({ date: '2025-11-30', amount: 999 }),
        tx({ date: '2025-12-01', amount: 7 }),
        tx({ date: '2026-12-01', amount: 999 }),
      ],
      12,
      TODAY,
    )
    expect(r[11]).toMatchObject({ key: '2026-11', piutang: 100, utang: 50 })
    expect(r[0]).toMatchObject({ key: '2025-12', piutang: 7 })
    expect(r.reduce((s, p) => s + p.piutang + p.utang, 0)).toBe(157)
  })
  it('tahun ini: 11 batang Jan..Nov', () => {
    const r = monthlyFlow([], monthsForPeriod('tahun-ini', TODAY), TODAY)
    expect(r).toHaveLength(11)
    expect(r[0].label).toBe('Jan')
    expect(r[10].label).toBe('Nov')
  })
})

describe('overdueRanking', () => {
  it('hanya dueDate < today dan masih ada sisa; dikelompokkan per kontak+jenis', () => {
    const r = overdueRanking(
      [
        tx({ contactId: 'a', dueDate: '2026-11-28', amount: 100 }),
        tx({ contactId: 'a', dueDate: '2026-10-01', amount: 300, paidAmount: 100 }),
        tx({ contactId: 'a', dueDate: TODAY, amount: 9999 }),
        tx({ contactId: 'b', dueDate: '2026-01-01', amount: 5000, paidAmount: 5000 }),
        tx({ contactId: 'b', dueDate: '2026-01-01', amount: 150, type: 'utang' }),
        tx({ contactId: 'b', dueDate: null, amount: 9999 }),
      ],
      contacts,
      TODAY,
    )
    expect(r).toEqual([
      { contactId: 'b', name: 'Budi', type: 'utang', total: 150, count: 1, oldestDueDate: '2026-01-01' },
      { contactId: 'a', name: 'Ani', type: 'piutang', total: 300, count: 2, oldestDueDate: '2026-10-01' },
    ].sort((x, y) => y.total - x.total))
  })
  it('batas n dan kontak terhapus', () => {
    const txs = ['x', 'y', 'z'].map((id, i) => tx({ contactId: id, dueDate: '2026-01-01', amount: 100 + i }))
    const r = overdueRanking(txs, contacts, TODAY, 2)
    expect(r).toHaveLength(2)
    expect(r[0].name).toBe('Kontak terhapus')
  })
})

describe('reportSummary', () => {
  it('kosong', () => {
    expect(reportSummary([])).toEqual({ transactionCount: 0, paidCount: 0, averageAmount: 0, activeContactCount: 0 })
  })
  it('menghitung', () => {
    const r = reportSummary([
      tx({ contactId: 'a', amount: 1000, paidAmount: 1000 }),
      tx({ contactId: 'b', amount: 2000 }),
      tx({ contactId: 'b', amount: 500, paidAmount: 100 }),
    ])
    expect(r).toEqual({ transactionCount: 3, paidCount: 1, averageAmount: 1167, activeContactCount: 1 })
  })
})

describe('formatCompactRupiah', () => {
  it.each([
    [0, '0'],
    [999, '999'],
    [1000, '1 rb'],
    [1500, '1,5 rb'],
    [250_000, '250 rb'],
    [999_950, '1 jt'],
    [1_250_000, '1,3 jt'],
    [2_000_000, '2 jt'],
    [3_500_000_000, '3,5 M'],
    [1_000_000_000_000, '1.000 M'],
    [-1500, '-1,5 rb'],
  ])('%i -> %s', (n, s) => expect(formatCompactRupiah(n)).toBe(s))
})

describe('niceTicks', () => {
  it('skala rapi', () => {
    expect(niceTicks(870_000)).toEqual([0, 250_000, 500_000, 750_000, 1_000_000])
    expect(niceTicks(1000, 4)).toEqual([0, 250, 500, 750, 1000])
  })
  it('max 0', () => expect(niceTicks(0)).toHaveLength(5))
})
