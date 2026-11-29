import { describe, expect, it } from 'vitest'
import { MAX_AMOUNT } from './limits'
import { isValidAmount, parseAmountInput } from './money'

describe('isValidAmount', () => {
  it.each([1, 1_000_000_000_000, 250000])('menerima %s', (v) => expect(isValidAmount(v)).toBe(true))
  it.each([0, -1, 1.5, NaN, Infinity, -Infinity, '100', null, undefined, MAX_AMOUNT + 1])(
    'menolak %s',
    (v) => expect(isValidAmount(v)).toBe(false),
  )
})

describe('parseAmountInput', () => {
  it.each([
    ['1.250.000', 1250000],
    ['Rp 5.000', 5000],
    ['rp5.000', 5000],
    [' 7500 ', 7500],
    ['1.000.000.000.000', 1_000_000_000_000],
  ])('%j -> %s', (i, o) => expect(parseAmountInput(i)).toBe(o))
  it.each(['', '   ', '0', '-500', '12,5', 'abc', '1.000.000.000.001', '1e5', '99999999999999999999'])(
    '%j -> null',
    (i) => expect(parseAmountInput(i)).toBeNull(),
  )
})
