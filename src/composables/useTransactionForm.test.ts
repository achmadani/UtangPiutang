import { describe, expect, it } from 'vitest'
import type { Transaction } from '../types'
import { useTransactionForm } from './useTransactionForm'

const tx: Transaction = {
  id: 't1', contactId: 'c1', type: 'utang', amount: 100000, paidAmount: 40000, date: '2026-11-01',
  dueDate: '2026-12-01', note: 'a', status: 'lunas_sebagian', createdAt: new Date(), updatedAt: new Date(), pending: false,
}

describe('useTransactionForm', () => {
  it('default: tanggal hari ini, kosong tidak valid', () => {
    const { form, validate, errors } = useTransactionForm()
    expect(form.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(validate()).toBe(false)
    expect(errors.value.contactId).toBeTruthy()
    expect(errors.value.amount).toBeTruthy()
  })
  it('jatuh tempo sebelum tanggal ditolak; sama diterima; kosong = null', () => {
    const { form, validate, errors, toInput } = useTransactionForm({ contactId: 'c1', amount: 1000, date: '2026-11-10' })
    form.dueDate = '2026-11-09'
    expect(validate()).toBe(false)
    expect(errors.value.dueDate).toBeTruthy()
    form.dueDate = '2026-11-10'
    expect(validate()).toBe(true)
    form.dueDate = ''
    expect(toInput().dueDate).toBeNull()
  })
  it('ubah nominal < paidAmount ditolak', () => {
    const f = useTransactionForm()
    f.load(tx)
    f.form.amount = 30000
    expect(f.validate(40000)).toBe(false)
    expect(f.errors.value.amount).toBeTruthy()
    f.form.amount = 40000
    expect(f.validate(40000)).toBe(true)
  })
  it('changes hanya field berbeda', () => {
    const f = useTransactionForm()
    f.load(tx)
    expect(f.changes(tx)).toEqual({})
    f.form.note = ' b '
    f.form.dueDate = ''
    expect(f.changes(tx)).toEqual({ note: 'b', dueDate: null })
  })
})

describe('useTransactionForm default', () => {
  it('jenis default transaksi baru adalah piutang', () => {
    expect(useTransactionForm().form.type).toBe('piutang')
  })
})
