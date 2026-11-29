import { describe, expect, it } from 'vitest'
import {
  addDays,
  diffDays,
  formatTanggal,
  isValidDateString,
  parseDateString,
  todayString,
  toDateString,
} from './date'
import { isAppError } from './errors'

describe('isValidDateString', () => {
  it.each(['2026-11-28', '2024-02-29', '2026-12-31'])('valid %s', (v) =>
    expect(isValidDateString(v)).toBe(true),
  )
  it.each(['2026-02-29', '2026-13-01', '2026-1-5', '', '2026-04-31', '2026-00-10', '2026-01-00', 'abc', ' 2026-01-01'])(
    'tidak valid %j',
    (v) => expect(isValidDateString(v)).toBe(false),
  )
  it('menolak non-string', () => {
    expect(isValidDateString(null)).toBe(false)
    expect(isValidDateString(undefined)).toBe(false)
    expect(isValidDateString(20261128)).toBe(false)
  })
})

describe('toDateString / todayString', () => {
  it('memakai komponen lokal', () => {
    expect(toDateString(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(toDateString(new Date(2026, 0, 5, 0, 0))).toBe('2026-01-05')
  })
  it('todayString memakai now', () => {
    expect(todayString(new Date(2026, 10, 28, 12))).toBe('2026-11-28')
  })
})

describe('parseDateString', () => {
  it('jam 0 lokal', () => {
    const d = parseDateString('2026-11-28')
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()]).toEqual([
      2026, 10, 28, 0, 0,
    ])
  })
  it('throw AppError validation jika tidak valid', () => {
    try {
      parseDateString('2026-02-30')
      expect.unreachable()
    } catch (e) {
      expect(isAppError(e)).toBe(true)
      expect((e as { code: string }).code).toBe('validation')
    }
  })
})

describe('addDays', () => {
  it.each([
    ['2026-01-31', 1, '2026-02-01'],
    ['2026-03-01', -1, '2026-02-28'],
    ['2024-02-28', 1, '2024-02-29'],
    ['2026-12-31', 1, '2027-01-01'],
    ['2026-11-28', 0, '2026-11-28'],
    ['2026-11-28', 30, '2026-12-28'],
  ])('%s + %s = %s', (v, n, o) => expect(addDays(v, n)).toBe(o))
})

describe('diffDays', () => {
  it.each([
    ['2026-11-28', '2026-11-29', 1],
    ['2026-11-28', '2026-11-28', 0],
    ['2026-11-28', '2026-11-20', -8],
    ['2026-12-31', '2027-01-01', 1],
    ['2026-03-01', '2026-04-01', 31],
    ['2026-01-01', '2027-01-01', 365],
  ])('%s -> %s = %s', (a, b, o) => expect(diffDays(a, b)).toBe(o))
})

describe('formatTanggal', () => {
  it('format id-ID', () => {
    expect(formatTanggal('2026-11-28')).toBe('28 Nov 2026')
    expect(formatTanggal('2026-01-05')).toBe('5 Jan 2026')
  })
})
