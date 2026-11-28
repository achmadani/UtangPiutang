import { describe, expect, it } from 'vitest'
import { formatRupiah } from './format'

describe('formatRupiah', () => {
  it('memformat 1250000 menjadi Rp 1.250.000', () => {
    expect(formatRupiah(1250000)).toBe('Rp 1.250.000')
  })

  it('memformat 0 menjadi Rp 0', () => {
    expect(formatRupiah(0)).toBe('Rp 0')
  })
})
