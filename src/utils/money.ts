import { notImplemented } from './notImplemented'

/** true jika integer aman, > 0, dan <= MAX_AMOUNT. Tolak NaN, Infinity, pecahan, 0, negatif. */
export function isValidAmount(value: unknown): value is number {
  return notImplemented('isValidAmount', value)
}

/**
 * Parse input pengguna ke integer Rupiah. Abaikan 'Rp', spasi, dan titik ribuan.
 * Contoh: '1.250.000' -> 1250000, 'Rp 5.000' -> 5000, '' -> null, '12,5' -> null,
 * '-500' -> null, 'abc' -> null. Hasil > MAX_AMOUNT -> null.
 */
export function parseAmountInput(input: string): number | null {
  return notImplemented('parseAmountInput', input)
}
