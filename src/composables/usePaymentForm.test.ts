import { describe, expect, it } from 'vitest'
import { usePaymentForm } from './usePaymentForm'

const ctx = (remaining: number) => () => ({ remaining, transactionDate: '2026-11-01' })

describe('usePaymentForm', () => {
  it('kosong/0 ditolak', () => {
    const f = usePaymentForm(ctx(1000))
    expect(f.validate()).toBe(false)
    expect(f.errors.value.amount).toBeTruthy()
  })
  it('melebihi sisa ditolak dengan nominal sisa; sama dengan sisa diterima', () => {
    const f = usePaymentForm(ctx(60000))
    f.form.amount = 60001
    expect(f.validate()).toBe(false)
    expect(f.errors.value.amount).toContain('60.000')
    f.form.amount = 60000
    expect(f.validate()).toBe(true)
  })
  it('sisa 0 -> sudah lunas', () => {
    const f = usePaymentForm(ctx(0))
    f.form.amount = 1
    expect(f.validate()).toBe(false)
    expect(f.errors.value.amount).toBe('Transaksi sudah lunas')
  })
  it('payInFull mengisi sisa terbaru; reset mengosongkan', () => {
    let rem = 5000
    const f = usePaymentForm(() => ({ remaining: rem, transactionDate: '2026-11-01' }))
    f.payInFull()
    expect(f.form.amount).toBe(5000)
    expect(f.validate()).toBe(true)
    f.reset()
    expect(f.form.amount).toBeNull()
    rem = 100
    f.payInFull()
    expect(f.form.amount).toBe(100)
  })
  it('tanggal tidak valid ditolak', () => {
    const f = usePaymentForm(ctx(1000))
    f.form.amount = 10
    f.form.date = ''
    expect(f.validate()).toBe(false)
    expect(f.errors.value.date).toBeTruthy()
  })
})
