import type { Contact, Transaction } from '../types'
import { deriveStatus, remaining } from './calc'
import { STATUS_LABEL, TYPE_LABEL } from './labels'

export const CSV_SEPARATOR = ';'
export const CSV_EOL = '\r\n'
export const CSV_BOM = '﻿'

export const TRANSACTION_CSV_HEADER: readonly string[] = [
  'ID Transaksi',
  'Nama Kontak',
  'No. HP',
  'Jenis',
  'Tanggal',
  'Jatuh Tempo',
  'Jumlah',
  'Terbayar',
  'Sisa',
  'Status',
  'Catatan',
]

/**
 * Escape satu sel teks:
 * 1) Jika diawali = + - @ TAB CR -> prefix apostrof (cegah CSV/formula injection).
 * 2) Jika mengandung ; " CR atau LF -> bungkus dengan "..." dan gandakan ".
 * Angka TIDAK melalui fungsi ini.
 */
export function escapeCsvField(value: string): string {
  let v = value
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`
  if (/[;"\r\n]/.test(v)) v = `"${v.replace(/"/g, '""')}"`
  return v
}

/**
 * Hasil lengkap: CSV_BOM + header + baris, dipisah CSV_EOL, diakhiri CSV_EOL.
 * Urut tx.date naik lalu id. Kontak hilang -> nama '(kontak terhapus)'.
 */
export function buildTransactionsCsv(
  transactions: readonly Transaction[],
  contactsById: ReadonlyMap<string, Contact>,
): string {
  const sorted = [...transactions].sort((a, b) =>
    a.date !== b.date ? (a.date < b.date ? -1 : 1) : a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
  )
  const lines: string[] = [TRANSACTION_CSV_HEADER.map(escapeCsvField).join(CSV_SEPARATOR)]
  for (const tx of sorted) {
    const contact = contactsById.get(tx.contactId)
    lines.push(
      [
        escapeCsvField(tx.id),
        escapeCsvField(contact ? contact.name : '(kontak terhapus)'),
        escapeCsvField(contact ? contact.phone : ''),
        escapeCsvField(TYPE_LABEL[tx.type]),
        tx.date,
        tx.dueDate ?? '',
        String(tx.amount),
        String(tx.paidAmount),
        String(remaining(tx.amount, tx.paidAmount)),
        escapeCsvField(STATUS_LABEL[deriveStatus(tx.amount, tx.paidAmount)]),
        escapeCsvField(tx.note ?? ''),
      ].join(CSV_SEPARATOR),
    )
  }
  return CSV_BOM + lines.join(CSV_EOL) + CSV_EOL
}

/** 'utang-piutang-YYYYMMDD-HHmm.csv' dari waktu lokal. */
export function csvFileName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `utang-piutang-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.csv`
}
