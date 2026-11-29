import type { DateString } from '../types'
import { AppError } from './errors'

/**
 * Semua fungsi memperlakukan DateString sebagai tanggal kalender LOKAL perangkat.
 * Dilarang memakai `new Date('YYYY-MM-DD')` (diparse sebagai UTC). Gunakan parseDateString.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0')
}

/** true jika format 'YYYY-MM-DD' DAN tanggalnya ada di kalender (tolak '2026-02-30'). */
export function isValidDateString(value: unknown): value is DateString {
  if (typeof value !== 'string') return false
  const m = DATE_RE.exec(value)
  if (!m) return false
  const y = Number(m[1])
  const mo = Number(m[2])
  const d = Number(m[3])
  if (y < 1 || mo < 1 || mo > 12 || d < 1) return false
  const dt = new Date(2000, mo - 1, d)
  dt.setFullYear(y)
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d
}

/** Date -> 'YYYY-MM-DD' berdasarkan komponen lokal (getFullYear/getMonth/getDate). */
export function toDateString(date: Date): DateString {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Tanggal hari ini (lokal). `now` untuk keperluan test. */
export function todayString(now: Date = new Date()): DateString {
  return toDateString(now)
}

/** 'YYYY-MM-DD' -> Date pukul 00:00 lokal. Throw AppError('validation') jika tidak valid. */
export function parseDateString(value: DateString): Date {
  if (!isValidDateString(value)) {
    throw new AppError('validation', 'Tanggal tidak valid')
  }
  const m = DATE_RE.exec(value)!
  const dt = new Date(2000, Number(m[2]) - 1, Number(m[3]), 0, 0, 0, 0)
  dt.setFullYear(Number(m[1]))
  return dt
}

/** Tambah/kurang hari, aman terhadap pergantian bulan/tahun/kabisat. */
export function addDays(value: DateString, days: number): DateString {
  const dt = parseDateString(value)
  dt.setDate(dt.getDate() + days)
  return toDateString(dt)
}

/** Selisih hari kalender `to - from` (integer, aman DST). */
export function diffDays(from: DateString, to: DateString): number {
  const a = parseDateString(from)
  const b = parseDateString(to)
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
  return Math.round((utcB - utcA) / 86_400_000)
}

/** Format tampilan, mis. '2026-11-28' -> '28 Nov 2026' (locale id-ID). */
export function formatTanggal(value: DateString): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parseDateString(value))
}
