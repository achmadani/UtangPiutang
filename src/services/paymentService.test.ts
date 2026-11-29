import { beforeEach, describe, expect, it, vi } from 'vitest'

const fs = vi.hoisted(() => ({ batches: [] as { ops: [string, ...unknown[]][]; commit: ReturnType<typeof vi.fn> }[], n: 0 }))

vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, path: string) => ({ path }),
  doc: (a: { path?: string }, path?: string) =>
    typeof path === 'string' ? { path } : { id: `p${++fs.n}`, path: `${a.path}/p${fs.n}` },
  serverTimestamp: () => 'TS',
  increment: (n: number) => ({ inc: n }),
  onSnapshot: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  writeBatch: () => {
    const b = {
      ops: [] as [string, ...unknown[]][],
      set: (...a: unknown[]) => void b.ops.push(['set', ...a]),
      update: (...a: unknown[]) => void b.ops.push(['update', ...a]),
      delete: (...a: unknown[]) => void b.ops.push(['delete', ...a]),
      commit: vi.fn(() => Promise.resolve()),
    }
    fs.batches.push(b)
    return b
  },
}))
vi.mock('./firebase', () => ({ getDb: () => ({}) }))

import type { Payment, Transaction } from '../types'
import { paymentService } from './paymentService'

const tx: Transaction = {
  id: 't1', contactId: 'c1', type: 'utang', amount: 100000, paidAmount: 40000, date: '2026-11-01',
  dueDate: null, note: '', status: 'lunas_sebagian', createdAt: new Date(), updatedAt: new Date(), pending: false,
}

beforeEach(() => {
  fs.batches.length = 0
})

describe('paymentService.add', () => {
  it('batch: set payment + update tx dengan increment & status', () => {
    const h = paymentService.add('u1', tx, { amount: 60000, date: '2026-11-05', note: ' lunas ' })
    const b = fs.batches[0]!
    expect(b.ops).toHaveLength(2)
    const [set, update] = b.ops
    expect(set![1]).toMatchObject({ path: expect.stringContaining('users/u1/transactions/t1/payments/') })
    expect(set![2]).toEqual({ amount: 60000, date: '2026-11-05', note: 'lunas', createdAt: 'TS' })
    expect(update![1]).toEqual({ path: 'users/u1/transactions/t1' })
    expect(update![2]).toEqual({ paidAmount: { inc: 60000 }, status: 'lunas', updatedAt: 'TS' })
    expect(b.commit).toHaveBeenCalledTimes(1)
    expect(h.id).toMatch(/^p/)
  })
  it('status lunas_sebagian untuk bayar sebagian', () => {
    paymentService.add('u1', tx, { amount: 10000, date: '2026-11-05', note: '' })
    expect((fs.batches[0]!.ops[1]![2] as Record<string, unknown>).status).toBe('lunas_sebagian')
  })
  it('status belum_lunas -> lunas_sebagian pada pembayaran pertama', () => {
    paymentService.add('u1', { ...tx, paidAmount: 0 }, { amount: 1, date: '2026-11-05', note: '' })
    expect((fs.batches[0]!.ops[1]![2] as Record<string, unknown>).status).toBe('lunas_sebagian')
  })
  it('menolak melebihi sisa, nol, tanggal salah, dan transaksi lunas', () => {
    expect(() => paymentService.add('u1', tx, { amount: 60001, date: '2026-11-05', note: '' })).toThrow(/Melebihi sisa/)
    expect(() => paymentService.add('u1', tx, { amount: 0, date: '2026-11-05', note: '' })).toThrow()
    expect(() => paymentService.add('u1', tx, { amount: 10, date: 'x', note: '' })).toThrow()
    expect(() => paymentService.add('u1', { ...tx, paidAmount: 100000 }, { amount: 1, date: '2026-11-05', note: '' })).toThrow(/lunas/)
    expect(fs.batches).toHaveLength(0)
  })
})

describe('paymentService.remove', () => {
  const payment: Payment = { id: 'pay1', transactionId: 't1', amount: 40000, date: '2026-11-02', note: '', createdAt: new Date(), pending: false }
  it('batch: delete payment + increment negatif + status', () => {
    paymentService.remove('u1', tx, payment)
    const [del, update] = fs.batches[0]!.ops
    expect(del).toEqual(['delete', { path: 'users/u1/transactions/t1/payments/pay1' }])
    expect(update![2]).toEqual({ paidAmount: { inc: -40000 }, status: 'belum_lunas', updatedAt: 'TS' })
  })
  it('status lunas_sebagian jika masih ada sisa pembayaran', () => {
    paymentService.remove('u1', { ...tx, paidAmount: 100000 }, payment)
    expect((fs.batches[0]!.ops[1]![2] as Record<string, unknown>).status).toBe('lunas_sebagian')
  })
})
