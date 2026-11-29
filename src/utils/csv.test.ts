import { describe, expect, it } from 'vitest'
import type { Contact, Transaction } from '../types'
import {
  CSV_BOM,
  TRANSACTION_CSV_HEADER,
  buildTransactionsCsv,
  csvFileName,
  escapeCsvField,
} from './csv'

function tx(id: string, over: Partial<Transaction> = {}): Transaction {
  return {
    id,
    contactId: 'c1',
    type: 'utang',
    amount: 1250000,
    paidAmount: 0,
    date: '2026-11-01',
    dueDate: '2026-11-30',
    note: '',
    status: 'lunas', // basi, harus diabaikan
    createdAt: new Date(0),
    updatedAt: new Date(0),
    pending: false,
    ...over,
  }
}
const contacts = new Map<string, Contact>([
  [
    'c1',
    { id: 'c1', name: 'Budi', phone: '0812', note: '', createdAt: new Date(0), updatedAt: new Date(0), pending: false },
  ],
])

describe('escapeCsvField', () => {
  it.each([
    ['Budi', 'Budi'],
    ['', ''],
    ['a;b', '"a;b"'],
    ['kata "x"', '"kata ""x"""'],
    ['baris1\nbaris2', '"baris1\nbaris2"'],
    ['a\r\nb', '"a\r\nb"'],
    ['=SUM(A1)', "'=SUM(A1)"],
    ['+62812', "'+62812"],
    ['-', "'-"],
    ['@cmd', "'@cmd"],
    ['\tx', "'\tx"],
    ['=a;b', `"'=a;b"`],
  ])('%j -> %j', (i, o) => expect(escapeCsvField(i)).toBe(o))
})

describe('buildTransactionsCsv', () => {
  it('kosong -> BOM + header saja', () => {
    expect(buildTransactionsCsv([], contacts)).toBe(
      CSV_BOM + TRANSACTION_CSV_HEADER.join(';') + '\r\n',
    )
  })
  it('format baris, urutan, status, kontak hilang', () => {
    const csv = buildTransactionsCsv(
      [
        tx('z', { date: '2026-11-05', contactId: 'ghost', dueDate: null, type: 'piutang', paidAmount: 1250000 }),
        tx('b', { paidAmount: 250000, note: 'a;b' }),
        tx('a'),
      ],
      contacts,
    )
    expect(csv.startsWith(CSV_BOM)).toBe(true)
    expect(csv.endsWith('\r\n')).toBe(true)
    const lines = csv.slice(1).split('\r\n')
    expect(lines.pop()).toBe('')
    expect(lines).toEqual([
      TRANSACTION_CSV_HEADER.join(';'),
      'a;Budi;0812;Utang;2026-11-01;2026-11-30;1250000;0;1250000;Belum Lunas;',
      'b;Budi;0812;Utang;2026-11-01;2026-11-30;1250000;250000;1000000;Lunas Sebagian;"a;b"',
      'z;(kontak terhapus);;Piutang;2026-11-05;;1250000;1250000;0;Lunas;',
    ])
    expect(csv.split('\r\n').join('')).not.toMatch(/[\r\n]/)
  })
})

describe('csvFileName', () => {
  it('format lokal', () => {
    expect(csvFileName(new Date(2026, 10, 28, 9, 5))).toBe('utang-piutang-20261128-0905.csv')
  })
})
