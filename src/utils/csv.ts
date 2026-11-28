import type { Contact, Transaction } from '../types'
import { notImplemented } from './notImplemented'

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
 * Angka TIDAK melalui fungsi ini (ditulis apa adanya tanpa pemisah ribuan).
 */
export function escapeCsvField(value: string): string {
  return notImplemented('escapeCsvField', value)
}

/**
 * Hasil lengkap: CSV_BOM + header + baris, dipisah CSV_EOL, diakhiri CSV_EOL.
 * Urut tx.date naik lalu id. Kontak hilang -> nama '(kontak terhapus)'.
 * Jenis/Status memakai TYPE_LABEL/STATUS_LABEL, Status dari deriveStatus().
 * Jatuh Tempo kosong jika null.
 */
export function buildTransactionsCsv(
  transactions: readonly Transaction[],
  contactsById: ReadonlyMap<string, Contact>,
): string {
  return notImplemented('buildTransactionsCsv', transactions, contactsById)
}

/** 'utang-piutang-YYYYMMDD-HHmm.csv' dari waktu lokal. */
export function csvFileName(now: Date): string {
  return notImplemented('csvFileName', now)
}
