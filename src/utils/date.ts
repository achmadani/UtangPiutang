import type { DateString } from '../types'
import { notImplemented } from './notImplemented'

/**
 * Semua fungsi memperlakukan DateString sebagai tanggal kalender LOKAL perangkat.
 * Dilarang memakai `new Date('YYYY-MM-DD')` (diparse sebagai UTC). Gunakan parseDateString.
 */

/** true jika format 'YYYY-MM-DD' DAN tanggalnya ada di kalender (tolak '2026-02-30'). */
export function isValidDateString(value: unknown): value is DateString {
  return notImplemented('isValidDateString', value)
}

/** Date -> 'YYYY-MM-DD' berdasarkan komponen lokal (getFullYear/getMonth/getDate). */
export function toDateString(date: Date): DateString {
  return notImplemented('toDateString', date)
}

/** Tanggal hari ini (lokal). `now` untuk keperluan test. */
export function todayString(now: Date = new Date()): DateString {
  return notImplemented('todayString', now)
}

/** 'YYYY-MM-DD' -> Date pukul 00:00 lokal. Throw AppError('validation') jika tidak valid. */
export function parseDateString(value: DateString): Date {
  return notImplemented('parseDateString', value)
}

/** Tambah/kurang hari, aman terhadap pergantian bulan/tahun/kabisat. */
export function addDays(value: DateString, days: number): DateString {
  return notImplemented('addDays', value, days)
}

/** Selisih hari kalender `to - from` (integer, aman DST). */
export function diffDays(from: DateString, to: DateString): number {
  return notImplemented('diffDays', from, to)
}

/** Format tampilan, mis. '2026-11-28' -> '28 Nov 2026' (locale id-ID). */
export function formatTanggal(value: DateString): string {
  return notImplemented('formatTanggal', value)
}
