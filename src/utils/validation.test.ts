import { describe, expect, it } from 'vitest'
import type { ContactInput, PaymentInput, TransactionInput } from '../types'
import {
  assertOk,
  validateContactInput,
  validatePaymentInput,
  validateTransactionInput,
} from './validation'

function errorsOf(r: { ok: boolean; errors?: unknown }): Record<string, string> {
  return r.ok ? {} : (r.errors as Record<string, string>)
}

describe('validateContactInput', () => {
  const ok: ContactInput = { name: 'Budi', phone: '', note: '' }
  it('valid', () => {
    expect(validateContactInput(ok)).toEqual({ ok: true })
    expect(validateContactInput({ ...ok, phone: '+62 812-3456' })).toEqual({ ok: true })
    expect(validateContactInput({ ...ok, name: 'a'.repeat(100) })).toEqual({ ok: true })
  })
  it('nama kosong/spasi/101', () => {
    expect(errorsOf(validateContactInput({ ...ok, name: '' })).name).toBe('Nama wajib diisi')
    expect(errorsOf(validateContactInput({ ...ok, name: '   ' })).name).toBeTruthy()
    expect(errorsOf(validateContactInput({ ...ok, name: 'a'.repeat(101) })).name).toBeTruthy()
  })
  it('phone', () => {
    expect(errorsOf(validateContactInput({ ...ok, phone: 'abc' })).phone).toBeTruthy()
    expect(errorsOf(validateContactInput({ ...ok, phone: '1'.repeat(31) })).phone).toBeTruthy()
    expect(validateContactInput({ ...ok, phone: '1'.repeat(30) })).toEqual({ ok: true })
  })
  it('note 501', () => {
    expect(errorsOf(validateContactInput({ ...ok, note: 'x'.repeat(501) })).note).toBeTruthy()
    expect(validateContactInput({ ...ok, note: 'x'.repeat(500) })).toEqual({ ok: true })
  })
})

describe('validateTransactionInput', () => {
  const ok: TransactionInput = {
    contactId: 'c1',
    type: 'utang',
    amount: 100000,
    date: '2026-11-01',
    dueDate: '2026-11-30',
    note: '',
  }
  const ctx = { paidAmount: 0 }
  const err = (o: Partial<TransactionInput>, c = ctx) =>
    errorsOf(validateTransactionInput({ ...ok, ...o }, c))
  it('valid', () => {
    expect(validateTransactionInput(ok, ctx)).toEqual({ ok: true })
    expect(validateTransactionInput({ ...ok, dueDate: null }, ctx)).toEqual({ ok: true })
    expect(validateTransactionInput({ ...ok, dueDate: ok.date }, ctx)).toEqual({ ok: true })
  })
  it('amount 0/negatif/pecahan', () => {
    expect(err({ amount: 0 }).amount).toBe('Nominal harus lebih dari 0')
    expect(err({ amount: -5 }).amount).toBeTruthy()
    expect(err({ amount: 1.5 }).amount).toBeTruthy()
  })
  it('type, contactId, date', () => {
    expect(err({ type: 'lain' as never }).type).toBeTruthy()
    expect(err({ contactId: '' }).contactId).toBeTruthy()
    expect(err({ date: '2026-02-30' }).date).toBeTruthy()
  })
  it('dueDate sebelum date / tidak valid', () => {
    expect(err({ dueDate: '2026-10-31' }).dueDate).toBeTruthy()
    expect(err({ dueDate: 'xx' }).dueDate).toBeTruthy()
  })
  it('edit: amount vs paidAmount', () => {
    const c = { paidAmount: 60000 }
    expect(err({ amount: 59999 }, c).amount).toBe(
      'Nominal tidak boleh lebih kecil dari yang sudah dibayar',
    )
    expect(validateTransactionInput({ ...ok, amount: 60000 }, c)).toEqual({ ok: true })
  })
  it('note 501', () => {
    expect(err({ note: 'x'.repeat(501) }).note).toBeTruthy()
  })
})

describe('validatePaymentInput', () => {
  const ok: PaymentInput = { amount: 5000, date: '2026-11-10', note: '' }
  const ctx = { remaining: 10000, transactionDate: '2026-11-01' }
  const err = (o: Partial<PaymentInput>, c = ctx) => errorsOf(validatePaymentInput({ ...ok, ...o }, c))
  it('valid, termasuk = sisa', () => {
    expect(validatePaymentInput(ok, ctx)).toEqual({ ok: true })
    expect(validatePaymentInput({ ...ok, amount: 10000 }, ctx)).toEqual({ ok: true })
  })
  it('amount 0/negatif/pecahan', () => {
    expect(err({ amount: 0 }).amount).toBeTruthy()
    expect(err({ amount: -1 }).amount).toBeTruthy()
    expect(err({ amount: 1.5 }).amount).toBeTruthy()
  })
  it('melebihi sisa memuat nominal', () => {
    expect(err({ amount: 10001 }).amount).toBe('Melebihi sisa Rp 10.000')
  })
  it('sisa 0 -> sudah lunas', () => {
    expect(err({}, { ...ctx, remaining: 0 }).amount).toBe('Transaksi sudah lunas')
  })
  it('date tidak valid & note', () => {
    expect(err({ date: '2026-13-01' }).date).toBeTruthy()
    expect(err({ note: 'x'.repeat(501) }).note).toBeTruthy()
  })
  it('date sebelum tanggal transaksi ditolak; sama dengan tanggal transaksi boleh', () => {
    expect(err({ date: '2026-10-31' }).date).toBe('Tanggal bayar tidak boleh sebelum tanggal transaksi')
    expect(err({ date: '2026-11-01' }).date).toBeUndefined()
  })
})

describe('assertOk', () => {
  it('ok: tidak melempar', () => {
    expect(() => assertOk({ ok: true })).not.toThrow()
  })
  it('gagal: AppError validation dengan pesan error pertama', () => {
    expect(() => assertOk({ ok: false, errors: { name: 'Nama wajib diisi' } })).toThrow('Nama wajib diisi')
    try {
      assertOk({ ok: false, errors: {} }, 'cadangan')
    } catch (e) {
      expect(e).toMatchObject({ code: 'validation', message: 'cadangan' })
    }
  })
})
