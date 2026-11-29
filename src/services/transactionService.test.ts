import { beforeEach, describe, expect, it, vi } from 'vitest'

const fs = vi.hoisted(() => {
  const batches: { ops: [string, ...unknown[]][]; commit: ReturnType<typeof vi.fn> }[] = []
  return {
    batches,
    setDoc: vi.fn((..._a: unknown[]) => Promise.resolve()),
    updateDoc: vi.fn((..._a: unknown[]) => Promise.resolve()),
    getDocsFromServer: vi.fn(),
    getDocsFromCache: vi.fn(),
    nextId: 0,
  }
})

vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, path: string) => ({ path }),
  doc: (a: { path?: string } | unknown, path?: string) =>
    typeof path === 'string'
      ? { path }
      : { id: `new${++fs.nextId}`, path: `${(a as { path: string }).path}/new${fs.nextId}` },
  serverTimestamp: () => 'TS',
  increment: (n: number) => ({ inc: n }),
  onSnapshot: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  setDoc: fs.setDoc,
  updateDoc: fs.updateDoc,
  getDocsFromServer: fs.getDocsFromServer,
  getDocsFromCache: fs.getDocsFromCache,
  writeBatch: () => {
    const b = {
      ops: [] as [string, ...unknown[]][],
      delete: (r: unknown) => void b.ops.push(['delete', r]),
      commit: vi.fn(() => Promise.resolve()),
    }
    fs.batches.push(b)
    return b
  },
}))
vi.mock('./firebase', () => ({ getDb: () => ({}) }))

import type { Transaction } from '../types'
import { transactionService } from './transactionService'

const base: Transaction = {
  id: 't1',
  contactId: 'c1',
  type: 'utang',
  amount: 100000,
  paidAmount: 0,
  date: '2026-11-01',
  dueDate: null,
  note: '',
  status: 'belum_lunas',
  createdAt: new Date(),
  updatedAt: new Date(),
  pending: false,
}
const input = { contactId: 'c1', type: 'piutang' as const, amount: 5000, date: '2026-11-02', dueDate: '2026-11-10', note: ' hi ' }
const docsOf = (amounts: number[]) => ({
  docs: amounts.map((a, i) => ({ ref: { path: `p${i}` }, data: () => ({ amount: a }) })),
})

beforeEach(() => {
  fs.batches.length = 0
  fs.setDoc.mockClear()
  fs.updateDoc.mockClear()
  fs.getDocsFromServer.mockReset()
  fs.getDocsFromCache.mockReset()
  Object.defineProperty(navigator, 'onLine', { value: true, configurable: true })
})

describe('transactionService.create', () => {
  it('menulis field persis sesuai rules', () => {
    const h = transactionService.create('u1', input)
    expect(h.id).toMatch(/^new/)
    const [ref, data] = fs.setDoc.mock.calls[0] as unknown as [{ path: string }, Record<string, unknown>]
    expect(ref.path).toContain('users/u1/transactions/')
    expect(Object.keys(data).sort()).toEqual(
      ['amount', 'contactId', 'createdAt', 'date', 'dueDate', 'note', 'paidAmount', 'status', 'type', 'updatedAt'].sort(),
    )
    expect(data).toMatchObject({ paidAmount: 0, status: 'belum_lunas', createdAt: 'TS', updatedAt: 'TS', note: 'hi' })
  })
  it('menolak input tidak valid (sinkron)', () => {
    expect(() => transactionService.create('u1', { ...input, amount: 0 })).toThrow()
    expect(() => transactionService.create('u1', { ...input, dueDate: '2026-10-01' })).toThrow()
    expect(fs.setDoc).not.toHaveBeenCalled()
  })
})

describe('transactionService.update', () => {
  it('hanya field berubah + status + updatedAt, tanpa paidAmount', () => {
    transactionService.update('u1', { ...base, amount: 100000, paidAmount: 40000 }, { amount: 100000, note: 'x' })
    const data = fs.updateDoc.mock.calls[0]![1] as Record<string, unknown>
    expect(Object.keys(data).sort()).toEqual(['amount', 'note', 'status', 'updatedAt'])
    expect(data.status).toBe('lunas_sebagian')
    expect(data.updatedAt).toBe('TS')
  })
  it('status dihitung dari amount baru', () => {
    transactionService.update('u1', { ...base, paidAmount: 40000 }, { amount: 40000 })
    expect((fs.updateDoc.mock.calls[0]![1] as Record<string, unknown>).status).toBe('lunas')
  })
  it('amount < paidAmount ditolak', () => {
    expect(() => transactionService.update('u1', { ...base, paidAmount: 40000 }, { amount: 30000 })).toThrow()
  })
})

describe('transactionService.remove', () => {
  it('online tanpa pembayaran: tetap baca payments dari server, hapus tx', async () => {
    fs.getDocsFromServer.mockResolvedValue(docsOf([]))
    const h = await transactionService.remove('u1', base)
    expect(fs.getDocsFromServer).toHaveBeenCalledTimes(1)
    expect(fs.batches).toHaveLength(1)
    expect(fs.batches[0]!.ops).toEqual([['delete', { path: 'users/u1/transactions/t1' }]])
    await h.committed
  })
  it('online paidAmount 0 tapi server punya payments (data lokal basi): ikut terhapus', async () => {
    fs.getDocsFromServer.mockResolvedValue(docsOf([500]))
    await transactionService.remove('u1', base)
    expect(fs.batches[0]!.ops.map((o) => (o[1] as { path: string }).path)).toEqual([
      'p0',
      'users/u1/transactions/t1',
    ])
  })
  it('offline + paidAmount 0: tidak baca payments sama sekali', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true })
    await transactionService.remove('u1', base)
    expect(fs.getDocsFromServer).not.toHaveBeenCalled()
    expect(fs.getDocsFromCache).not.toHaveBeenCalled()
    expect(fs.batches[0]!.ops).toEqual([['delete', { path: 'users/u1/transactions/t1' }]])
  })
  it('online: payments dulu, tx terakhir', async () => {
    fs.getDocsFromServer.mockResolvedValue(docsOf([1000, 2000]))
    await transactionService.remove('u1', { ...base, paidAmount: 3000 })
    expect(fs.batches[0]!.ops).toHaveLength(3)
    expect(fs.batches[0]!.ops[2]![1]).toEqual({ path: 'users/u1/transactions/t1' })
  })
  it('chunk beyond BATCH_LIMIT, tx di batch TERAKHIR', async () => {
    fs.getDocsFromServer.mockResolvedValue(docsOf(Array(500).fill(1)))
    await transactionService.remove('u1', { ...base, paidAmount: 500 })
    expect(fs.batches.length).toBe(2)
    expect(fs.batches[0]!.ops).toHaveLength(450)
    expect(fs.batches[1]!.ops).toHaveLength(51)
    expect(fs.batches[1]!.ops[50]![1]).toEqual({ path: 'users/u1/transactions/t1' })
    expect(fs.batches[0]!.ops.some((o) => (o[1] as { path: string }).path.includes('transactions'))).toBe(false)
    expect(fs.batches.every((b) => b.commit.mock.calls.length === 1)).toBe(true)
  })
  it('offline + cache lengkap: boleh', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true })
    fs.getDocsFromCache.mockResolvedValue(docsOf([1000, 2000]))
    await transactionService.remove('u1', { ...base, paidAmount: 3000 })
    expect(fs.getDocsFromServer).not.toHaveBeenCalled()
    expect(fs.batches[0]!.ops).toHaveLength(3)
  })
  it('offline + cache tidak lengkap: error dan tidak menulis', async () => {
    Object.defineProperty(navigator, 'onLine', { value: false, configurable: true })
    fs.getDocsFromCache.mockResolvedValue(docsOf([1000]))
    await expect(transactionService.remove('u1', { ...base, paidAmount: 3000 })).rejects.toMatchObject({
      code: 'transaction/payments-not-synced',
    })
    expect(fs.batches).toHaveLength(0)
  })
  it('online tapi server unavailable: jatuh ke aturan cache', async () => {
    fs.getDocsFromServer.mockRejectedValue({ code: 'unavailable' })
    fs.getDocsFromCache.mockResolvedValue(docsOf([]))
    await expect(transactionService.remove('u1', { ...base, paidAmount: 3000 })).rejects.toMatchObject({
      code: 'transaction/payments-not-synced',
    })
  })
})
