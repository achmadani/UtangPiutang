import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import {
  cleanupClients,
  clearFirestore,
  clientDb,
  contactSeed,
  countDocs,
  expectDenied,
  paymentSeed,
  readRaw,
  seed,
  txSeed,
} from './helpers'

const UID = 'alice'
const OTHER = 'mallory'
const BATCH_LIMIT = 450 // sama dengan src/utils/limits.ts

const contactPath = (id: string, uid = UID) => `users/${uid}/contacts/${id}`
const txPath = (id: string, uid = UID) => `users/${uid}/transactions/${id}`
const payPath = (tx: string, id: string, uid = UID) => `users/${uid}/transactions/${tx}/payments/${id}`

let db: Firestore

function contactData(over: Record<string, unknown> = {}) {
  return { name: 'Budi', phone: '+62 812-3', note: '', createdAt: serverTimestamp(), updatedAt: serverTimestamp(), ...over }
}
function txData(over: Record<string, unknown> = {}) {
  return {
    contactId: 'c1',
    type: 'utang',
    amount: 50000,
    paidAmount: 0,
    date: '2026-02-01',
    dueDate: '2026-02-10',
    note: '',
    status: 'belum_lunas',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...over,
  }
}

/** Batch tambah payment persis seperti paymentService.add. */
function addPaymentBatch(
  d: Firestore,
  txId: string,
  payId: string,
  amount: number,
  incrementBy = amount,
  date = '2026-01-12',
) {
  const b = writeBatch(d)
  b.set(doc(d, payPath(txId, payId)), { amount, date, note: '', createdAt: serverTimestamp() })
  b.update(doc(d, txPath(txId)), {
    paidAmount: increment(incrementBy),
    status: 'lunas_sebagian',
    updatedAt: serverTimestamp(),
  })
  return b.commit()
}

/** Batch hapus payment persis seperti paymentService.remove. */
function removePaymentBatch(d: Firestore, txId: string, payId: string, amount: number) {
  const b = writeBatch(d)
  b.delete(doc(d, payPath(txId, payId)))
  b.update(doc(d, txPath(txId)), {
    paidAmount: increment(-amount),
    status: 'belum_lunas',
    updatedAt: serverTimestamp(),
  })
  return b.commit()
}

beforeEach(async () => {
  await cleanupClients()
  await clearFirestore()
  db = clientDb(UID)
  await seed([
    { path: contactPath('c1'), data: contactSeed() },
    { path: txPath('t1'), data: txSeed('c1') },
  ])
})

afterAll(async () => {
  await cleanupClients()
})

describe('kepemilikan & path', () => {
  it('pemilik boleh baca datanya', async () => {
    expect((await getDoc(doc(db, contactPath('c1')))).exists()).toBe(true)
    expect((await getDocs(collection(db, `users/${UID}/transactions`))).size).toBe(1)
  })

  it('user lain tidak bisa baca/tulis/hapus data alice', async () => {
    const other = clientDb(OTHER)
    await expectDenied(getDoc(doc(other, contactPath('c1'))))
    await expectDenied(getDocs(collection(other, `users/${UID}/transactions`)))
    await expectDenied(setDoc(doc(other, contactPath('c9')), contactData()))
    await expectDenied(updateDoc(doc(other, txPath('t1')), { note: 'x', updatedAt: serverTimestamp() }))
    await expectDenied(deleteDoc(doc(other, txPath('t1'))))
  })

  it('tanpa login ditolak', async () => {
    const anon = clientDb(null)
    await expectDenied(getDoc(doc(anon, contactPath('c1'))))
    await expectDenied(setDoc(doc(anon, contactPath('c9')), contactData()))
  })

  it('subkoleksi tak dikenal di users/{uid} dan path lain ditolak', async () => {
    await expectDenied(setDoc(doc(db, `users/${UID}/lainnya/x`), { a: 1 }))
    await expectDenied(getDocs(collection(db, `users/${UID}/lainnya`)))
    await expectDenied(setDoc(doc(db, 'publik/x'), { a: 1 }))
  })
})

// Sehatku (/Users/yayan/Work/others/kesehatan, app.js) memakai project Firebase yang sama.
describe('Sehatku: profil users/{uid} & healthRecords', () => {
  const profilePath = (uid = UID) => `users/${uid}`
  const recordsPath = (uid = UID) => `users/${uid}/healthRecords`

  it('pemilik: upsert profil (merge), baca, update', async () => {
    await setDoc(doc(db, profilePath()), {
      uid: UID, displayName: 'Alice', email: 'a@x.id', photoURL: '', updatedAt: serverTimestamp(),
    }, { merge: true })
    await setDoc(doc(db, profilePath()), { heightCm: 170, updatedAt: serverTimestamp() }, { merge: true })
    const snap = await getDoc(doc(db, profilePath()))
    expect(snap.data()?.displayName).toBe('Alice')
    expect(snap.data()?.heightCm).toBe(170)
  })

  it('pemilik: tambah, query urut recordedAt, hapus healthRecords', async () => {
    const r = doc(collection(db, recordsPath()))
    await setDoc(r, {
      recordedAt: Timestamp.fromDate(new Date('2026-11-01')), weight: 60, userId: UID,
      createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    })
    const { orderBy, query } = await import('firebase/firestore')
    const list = await getDocs(query(collection(db, recordsPath()), orderBy('recordedAt', 'desc')))
    expect(list.size).toBe(1)
    await deleteDoc(r)
    expect((await getDocs(collection(db, recordsPath()))).size).toBe(0)
  })

  it('user lain & tanpa login ditolak', async () => {
    await seed([
      { path: profilePath(), data: { uid: UID, displayName: 'Alice' } },
      { path: `${recordsPath()}/r1`, data: { weight: 60, userId: UID } },
    ])
    for (const other of [clientDb(OTHER), clientDb(null)]) {
      await expectDenied(getDoc(doc(other, profilePath())))
      await expectDenied(setDoc(doc(other, profilePath()), { displayName: 'x' }, { merge: true }))
      await expectDenied(getDocs(collection(other, recordsPath())))
      await expectDenied(getDoc(doc(other, `${recordsPath()}/r1`)))
      await expectDenied(setDoc(doc(other, `${recordsPath()}/r2`), { weight: 1 }))
      await expectDenied(deleteDoc(doc(other, `${recordsPath()}/r1`)))
    }
  })

  it('data Sehatku & Utang Piutang hidup berdampingan pada uid yang sama', async () => {
    await seed([
      { path: profilePath(), data: { uid: UID, displayName: 'Alice' } },
      { path: `${recordsPath()}/r1`, data: { weight: 60, userId: UID } },
    ])
    expect((await getDoc(doc(db, profilePath()))).exists()).toBe(true)
    expect((await getDocs(collection(db, recordsPath()))).size).toBe(1)
    expect((await getDocs(collection(db, `users/${UID}/contacts`))).size).toBe(1)
    expect((await getDocs(collection(db, `users/${UID}/transactions`))).size).toBe(1)
  })
})

describe('kontak', () => {
  it('create valid diterima', async () => {
    await setDoc(doc(db, contactPath('c2')), contactData())
  })

  it('create tidak valid ditolak', async () => {
    const cases: Record<string, unknown>[] = [
      { extra: 1 }, // key di luar whitelist
      { name: '   ' }, // nama kosong setelah trim
      { name: 'x'.repeat(101) },
      { phone: '0812abc' },
      { phone: 812 }, // tipe salah
      { note: 'x'.repeat(501) },
      { createdAt: Timestamp.fromDate(new Date('2020-01-01')) }, // bukan request.time
    ]
    for (const [i, over] of cases.entries()) {
      await expectDenied(setDoc(doc(db, contactPath(`bad${i}`)), contactData(over)))
    }
    const { note: _n, ...missing } = contactData()
    await expectDenied(setDoc(doc(db, contactPath('missing')), missing))
  })

  it('update parsial diterima; createdAt immutable', async () => {
    await updateDoc(doc(db, contactPath('c1')), { name: 'Budi S', updatedAt: serverTimestamp() })
    await expectDenied(updateDoc(doc(db, contactPath('c1')), { name: 'X' })) // updatedAt wajib = request.time
    await expectDenied(
      updateDoc(doc(db, contactPath('c1')), { createdAt: serverTimestamp(), updatedAt: serverTimestamp() }),
    )
  })

  it('hapus diterima', async () => {
    await deleteDoc(doc(db, contactPath('c1')))
  })
})

describe('transaksi', () => {
  it('create valid diterima (dueDate null & dueDate == date)', async () => {
    await setDoc(doc(db, txPath('t2')), txData({ dueDate: null }))
    await setDoc(doc(db, txPath('t3')), txData({ dueDate: '2026-02-01' }))
  })

  it('create tidak valid ditolak', async () => {
    const cases: Record<string, unknown>[] = [
      { extra: true },
      { type: 'hutang' },
      { status: 'lunas' }, // create wajib belum_lunas
      { status: 'selesai' },
      { paidAmount: 1000 }, // create wajib 0
      { amount: 0 },
      { amount: -5 },
      { amount: 1000.5 },
      { amount: '1000' },
      { amount: 1_000_000_000_001 },
      { dueDate: '2026-01-31' }, // < date
      { date: '2026-13-01' },
      { date: '01-02-2026' },
      { contactId: 'tidak-ada' }, // kontak harus ada
      { contactId: '' },
      { note: 'x'.repeat(501) },
      { createdAt: Timestamp.fromDate(new Date('2020-01-01')) },
    ]
    for (const [i, over] of cases.entries()) {
      await expectDenied(setDoc(doc(db, txPath(`bad${i}`)), txData(over)))
    }
  })

  it('update parsial diterima', async () => {
    await updateDoc(doc(db, txPath('t1')), {
      amount: 75000,
      note: 'ubah',
      status: 'belum_lunas',
      updatedAt: serverTimestamp(),
    })
    const raw = await readRaw(txPath('t1'))
    expect(raw?.amount?.integerValue).toBe('75000')
    expect(raw?.createdAt?.timestampValue).toBe('2026-01-01T00:00:00Z')
  })

  it('update tidak valid ditolak', async () => {
    const ref = doc(db, txPath('t1'))
    const ts = { updatedAt: serverTimestamp() }
    await expectDenied(updateDoc(ref, { createdAt: serverTimestamp(), ...ts }))
    await expectDenied(updateDoc(ref, { note: 'tanpa updatedAt' }))
    await expectDenied(updateDoc(ref, { status: 'selesai', ...ts }))
    await expectDenied(updateDoc(ref, { dueDate: '2026-01-01', ...ts })) // < date 2026-01-10
    await expectDenied(updateDoc(ref, { paidAmount: -1, ...ts }))
    await expectDenied(updateDoc(ref, { contactId: 'tidak-ada', ...ts }))
    await expectDenied(updateDoc(ref, { foo: 1, ...ts }))
  })

  it('edit amount di bawah paidAmount ditolak; sama dengan paidAmount diterima', async () => {
    await seed([{ path: txPath('t8'), data: txSeed('c1', { paidAmount: 40000, status: 'lunas_sebagian' }) }])
    const ref = doc(db, txPath('t8'))
    await expectDenied(updateDoc(ref, { amount: 39999, status: 'lunas', updatedAt: serverTimestamp() }))
    await updateDoc(ref, { amount: 40000, status: 'lunas', updatedAt: serverTimestamp() })
  })

  it('repairStatus (hanya status + updatedAt) diterima', async () => {
    await seed([{ path: txPath('t9'), data: txSeed('c1', { paidAmount: 100000, status: 'belum_lunas' }) }])
    await updateDoc(doc(db, txPath('t9')), { status: 'lunas', updatedAt: serverTimestamp() })
    expect((await readRaw(txPath('t9')))?.status?.stringValue).toBe('lunas')
  })
})

describe('pembayaran', () => {
  it('batch tambah (set + increment) diterima dan paidAmount bertambah', async () => {
    await addPaymentBatch(db, 't1', 'p1', 30000)
    expect((await readRaw(txPath('t1')))?.paidAmount?.integerValue).toBe('30000')
  })

  it('pelunasan tepat sisa diterima; lebih bayar ditolak', async () => {
    await addPaymentBatch(db, 't1', 'p1', 100000)
    expect((await readRaw(txPath('t1')))?.paidAmount?.integerValue).toBe('100000')
    await expectDenied(addPaymentBatch(db, 't1', 'p2', 1))
    expect(await readRaw(payPath('t1', 'p2'))).toBeNull()
  })

  it('dua pelunasan dari dua perangkat: yang kedua ditolak, paidAmount tidak melebihi amount', async () => {
    const deviceB = clientDb(UID)
    await addPaymentBatch(db, 't1', 'pa', 60000)
    await expectDenied(addPaymentBatch(deviceB, 't1', 'pb', 60000))
    expect((await readRaw(txPath('t1')))?.paidAmount?.integerValue).toBe('60000')
    expect(await readRaw(payPath('t1', 'pb'))).toBeNull()
  })

  it('tanggal bayar sebelum tanggal transaksi ditolak; sama dengan tanggal transaksi diterima', async () => {
    await expectDenied(addPaymentBatch(db, 't1', 'early', 1000, 1000, '2026-01-09'))
    await addPaymentBatch(db, 't1', 'same', 1000, 1000, '2026-01-10')
  })

  it('increment yang tidak sama dengan amount ditolak', async () => {
    await expectDenied(addPaymentBatch(db, 't1', 'p1', 30000, 30001))
    expect(await readRaw(payPath('t1', 'p1'))).toBeNull()
  })

  it('payment tanpa update transaksi ditolak', async () => {
    await expectDenied(
      setDoc(doc(db, payPath('t1', 'p1')), { amount: 1000, date: '2026-01-12', note: '', createdAt: serverTimestamp() }),
    )
  })

  it('payment untuk transaksi yang tidak ada ditolak', async () => {
    await expectDenied(addPaymentBatch(db, 'tidak-ada', 'p1', 1000))
  })

  it('payment tidak valid ditolak', async () => {
    for (const amount of [0, -1000, 10.5]) {
      await expectDenied(addPaymentBatch(db, 't1', `bad${amount}`, amount))
    }
    const b = writeBatch(db)
    b.set(doc(db, payPath('t1', 'x')), { amount: 1000, date: '2026-01-12', note: '', createdAt: serverTimestamp(), extra: 1 })
    b.update(doc(db, txPath('t1')), { paidAmount: increment(1000), status: 'lunas_sebagian', updatedAt: serverTimestamp() })
    await expectDenied(b.commit())
  })

  it('pembayaran immutable (update ditolak)', async () => {
    await addPaymentBatch(db, 't1', 'p1', 30000)
    await expectDenied(updateDoc(doc(db, payPath('t1', 'p1')), { note: 'ubah' }))
  })

  it('batch hapus (delete + increment negatif) diterima', async () => {
    await addPaymentBatch(db, 't1', 'p1', 30000)
    await removePaymentBatch(db, 't1', 'p1', 30000)
    expect(await readRaw(payPath('t1', 'p1'))).toBeNull()
    expect((await readRaw(txPath('t1')))?.paidAmount?.integerValue).toBe('0')
  })

  it('hapus payment ganda (dua perangkat) ditolak pada percobaan kedua, paidAmount tidak berkurang dua kali', async () => {
    await seed([
      { path: txPath('t5'), data: txSeed('c1', { paidAmount: 50000, status: 'lunas_sebagian' }) },
      { path: payPath('t5', 'pa'), data: paymentSeed(20000) },
      { path: payPath('t5', 'pb'), data: paymentSeed(30000) },
    ])
    const deviceB = clientDb(UID)
    await removePaymentBatch(db, 't5', 'pa', 20000)
    await expectDenied(removePaymentBatch(deviceB, 't5', 'pa', 20000))
    expect((await readRaw(txPath('t5')))?.paidAmount?.integerValue).toBe('30000')
    expect(await readRaw(payPath('t5', 'pb'))).not.toBeNull()
  })

  it('payment yatim (transaksi sudah tidak ada) tetap bisa dihapus', async () => {
    await seed([{ path: payPath('hilang', 'p1'), data: paymentSeed(1000) }])
    await deleteDoc(doc(db, payPath('hilang', 'p1')))
  })
})

describe('cascade hapus transaksi (payments dulu, transaksi di batch terakhir)', () => {
  async function seedTxWithPayments(txId: string, n: number) {
    await seed([
      { path: txPath(txId), data: txSeed('c1', { amount: n * 1000, paidAmount: n * 1000, status: 'lunas' }) },
      ...Array.from({ length: n }, (_, i) => ({ path: payPath(txId, `p${i}`), data: paymentSeed(1000) })),
    ])
  }

  /** Pola yang sama dengan commitInChunks([...payments, tx]) di accountService. */
  async function cascade(d: Firestore, txId: string) {
    const snap = await getDocs(collection(d, `users/${UID}/transactions/${txId}/payments`))
    const refs = [...snap.docs.map((p) => p.ref), doc(d, txPath(txId))]
    for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
      const b = writeBatch(d)
      for (const ref of refs.slice(i, i + BATCH_LIMIT)) b.delete(ref)
      await b.commit()
    }
  }

  it('450 payments + transaksi (2 chunk) diterima', async () => {
    await seedTxWithPayments('big', 450)
    await cascade(db, 'big')
    expect(await readRaw(txPath('big'))).toBeNull()
    expect(await countDocs(`users/${UID}/transactions/big/payments`)).toBe(0)
  }, 60_000)

  it('449 payments + transaksi dalam satu batch diterima', async () => {
    await seedTxWithPayments('one', 449)
    await cascade(db, 'one')
    expect(await readRaw(txPath('one'))).toBeNull()
    expect(await countDocs(`users/${UID}/transactions/one/payments`)).toBe(0)
  }, 60_000)

  it('cascade oleh user lain ditolak', async () => {
    await seedTxWithPayments('t7', 3)
    const other = clientDb(OTHER)
    const b = writeBatch(other)
    b.delete(doc(other, payPath('t7', 'p0')))
    b.delete(doc(other, txPath('t7')))
    await expectDenied(b.commit())
  })
})
