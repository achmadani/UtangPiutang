import { beforeEach, describe, expect, it, vi } from 'vitest'

const fs = vi.hoisted(() => ({
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  deleteDoc: vi.fn(),
}))

vi.mock('firebase/firestore', () => ({
  collection: (_db: unknown, path: string) => ({ __col: path }),
  doc: (a: { __col?: string } | unknown, path?: string) =>
    path ? { path, id: path.split('/').pop() } : { path: `${(a as { __col: string }).__col}/auto-id`, id: 'auto-id' },
  serverTimestamp: () => 'SERVER_TS',
  setDoc: fs.setDoc,
  updateDoc: fs.updateDoc,
  deleteDoc: fs.deleteDoc,
  onSnapshot: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(),
  Timestamp: class {},
}))
vi.mock('./firebase', () => ({ getDb: () => ({}) }))

import type { Transaction } from '../types'
import { contactService } from './contactService'

describe('contactService', () => {
  beforeEach(() => {
    fs.setDoc.mockReset().mockResolvedValue(undefined)
    fs.updateDoc.mockReset().mockResolvedValue(undefined)
    fs.deleteDoc.mockReset().mockResolvedValue(undefined)
  })

  it('create: trim, timestamp server, id langsung, tanpa menunggu commit', () => {
    fs.setDoc.mockReturnValue(new Promise(() => undefined)) // tidak pernah resolve (offline)
    const h = contactService.create('u1', { name: '  Budi ', phone: ' 0812 ', note: ' x ' })
    expect(h.id).toBe('auto-id')
    const [ref, data] = fs.setDoc.mock.calls[0]!
    expect(ref.path).toBe('users/u1/contacts/auto-id')
    expect(data).toEqual({
      name: 'Budi',
      phone: '0812',
      note: 'x',
      createdAt: 'SERVER_TS',
      updatedAt: 'SERVER_TS',
    })
  })

  it('create: validasi gagal -> AppError validation, tidak menulis', () => {
    expect(() => contactService.create('u1', { name: '  ', phone: '', note: '' })).toThrowError(
      expect.objectContaining({ code: 'validation' }),
    )
    expect(() => contactService.create('u1', { name: 'A', phone: 'abc', note: '' })).toThrow()
    expect(fs.setDoc).not.toHaveBeenCalled()
  })

  it('update: hanya field yang dikirim + updatedAt, tanpa createdAt', () => {
    const h = contactService.update('u1', 'c1', { phone: ' 0813 ' })
    expect(h.id).toBe('c1')
    const [ref, data] = fs.updateDoc.mock.calls[0]!
    expect(ref.path).toBe('users/u1/contacts/c1')
    expect(data).toEqual({ phone: '0813', updatedAt: 'SERVER_TS' })
  })

  it('update: nama kosong ditolak; field lain tak dikirim tidak divalidasi', () => {
    expect(() => contactService.update('u1', 'c1', { name: ' ' })).toThrow()
    expect(() => contactService.update('u1', 'c1', { note: 'ok' })).not.toThrow()
  })

  it('remove: dilarang jika ada transaksi', () => {
    const txs = [{ contactId: 'c1' }] as Transaction[]
    expect(() => contactService.remove('u1', 'c1', txs)).toThrowError(
      expect.objectContaining({ code: 'contact/has-transactions' }),
    )
    expect(fs.deleteDoc).not.toHaveBeenCalled()
  })

  it('remove: menghapus dokumen jika tidak ada transaksi (transaksi kontak lain diabaikan)', async () => {
    const txs = [{ contactId: 'c2' }] as Transaction[]
    const h = contactService.remove('u1', 'c1', txs)
    expect(fs.deleteDoc.mock.calls[0]![0].path).toBe('users/u1/contacts/c1')
    await expect(h.committed).resolves.toBeUndefined()
  })
})
