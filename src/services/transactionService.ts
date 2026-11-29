import type {
  ErrorListener,
  ListListener,
  Transaction,
  TransactionCreateInput,
  TransactionInput,
  TransactionUpdateInput,
  Unsubscribe,
  WriteHandle,
} from '../types'
import {
  collection,
  doc,
  getDocsFromCache,
  getDocsFromServer,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentReference,
} from 'firebase/firestore'
import { deriveStatus, sumPayments } from '../utils/calc'
import { AppError, toAppError } from '../utils/errors'
import { isBrowserOnline } from '../utils/network'
import { assertOk, validateTransactionInput } from '../utils/validation'
import { commitInChunksQueued } from './batch'
import { getDb } from './firebase'
import { paths } from './paths'
import { int, mapList, str, toDate } from './snapshotMapping'

export interface TransactionService {
  /**
   * onSnapshot(users/{uid}/transactions orderBy date desc, includeMetadataChanges: true).
   * Semua transaksi user dimuat (filter/pencarian dilakukan in-memory di utils/filter.ts).
   */
  listen(uid: string, onNext: ListListener<Transaction>, onError: ErrorListener): Unsubscribe
  /**
   * validateTransactionInput(input, { paidAmount: 0 }).
   * setDoc: input + paidAmount: 0, status: 'belum_lunas', createdAt=updatedAt=serverTimestamp().
   */
  create(uid: string, input: TransactionCreateInput): WriteHandle
  /**
   * validateTransactionInput({...current, ...input}, { paidAmount: current.paidAmount }).
   * updateDoc HANYA field di `input` + status = deriveStatus(newAmount, current.paidAmount)
   * + updatedAt. DILARANG menulis paidAmount atau memakai setDoc penuh (menimpa increment).
   */
  update(uid: string, current: Transaction, input: TransactionUpdateInput): WriteHandle
  /**
   * Hapus semua payments + transaksi dalam writeBatch per BATCH_LIMIT: payments dulu, dokumen
   * transaksi di batch TERAKHIR (kegagalan di tengah tidak menyisakan payments yatim yang tak
   * terjangkau).
   * Baca payments: online -> SELALU getDocsFromServer (meski paidAmount 0); offline -> getDocsFromCache
   * dan WAJIB sumPayments(cache) === tx.paidAmount, jika tidak -> throw
   * AppError('transaction/payments-not-synced'). Baca dilewati hanya bila offline && paidAmount === 0.
   */
  remove(uid: string, tx: Transaction): Promise<WriteHandle>
  /**
   * Self-heal: jika tx.status !== deriveStatus(tx.amount, tx.paidAmount) dan !tx.pending,
   * updateDoc { status, updatedAt } dan kembalikan handle; jika sudah konsisten -> null.
   */
  repairStatus(uid: string, tx: Transaction): WriteHandle | null
}

function notSyncedError(): AppError {
  return new AppError(
    'transaction/payments-not-synced',
    'Butuh koneksi internet untuk menghapus transaksi ini.',
  )
}

function assertValid(input: TransactionInput, paidAmount: number): void {
  assertOk(validateTransactionInput(input, { paidAmount }))
}

export const transactionService: TransactionService = {
  listen(uid, onNext, onError) {
    const q = query(collection(getDb(), paths.transactions(uid)), orderBy('date', 'desc'))
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) =>
        onNext(
          mapList<Transaction>(snap, (id, data, pending) => ({
            id,
            contactId: str(data.contactId),
            type: data.type === 'piutang' ? 'piutang' : 'utang',
            amount: int(data.amount),
            paidAmount: int(data.paidAmount),
            date: str(data.date),
            dueDate: typeof data.dueDate === 'string' ? data.dueDate : null,
            note: str(data.note),
            status:
              data.status === 'lunas' || data.status === 'lunas_sebagian' ? data.status : 'belum_lunas',
            createdAt: toDate(data.createdAt),
            updatedAt: toDate(data.updatedAt),
            pending,
          })),
        ),
      (error) => onError(toAppError(error)),
    )
  },
  create(uid, input) {
    const data = {
      contactId: input.contactId,
      type: input.type,
      amount: input.amount,
      date: input.date,
      dueDate: input.dueDate ?? null,
      note: input.note.trim(),
    }
    assertValid({ ...data }, 0)
    const db = getDb()
    const ref = doc(collection(db, paths.transactions(uid)))
    const committed = setDoc(ref, {
      ...data,
      paidAmount: 0,
      status: 'belum_lunas',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return { id: ref.id, committed }
  },
  update(uid, current, input) {
    const changes: Record<string, unknown> = {}
    for (const key of ['contactId', 'type', 'amount', 'date', 'dueDate', 'note'] as const) {
      if (input[key] !== undefined) changes[key] = key === 'note' ? (input.note as string).trim() : input[key]
    }
    const merged = {
      contactId: current.contactId,
      type: current.type,
      amount: current.amount,
      date: current.date,
      dueDate: current.dueDate,
      note: current.note,
      ...changes,
    } as TransactionInput
    assertValid(merged, current.paidAmount)
    const committed = updateDoc(doc(getDb(), paths.transaction(uid, current.id)), {
      ...changes,
      status: deriveStatus(merged.amount, current.paidAmount),
      updatedAt: serverTimestamp(),
    })
    return { id: current.id, committed }
  },
  async remove(uid, tx) {
    const db = getDb()
    const txRef = doc(db, paths.transaction(uid, tx.id))
    const online = isBrowserOnline()
    let paymentRefs: DocumentReference[] = []
    // Online: SELALU baca dari server (paidAmount lokal bisa basi). Lewati hanya bila offline & belum ada pembayaran.
    if (online || tx.paidAmount > 0) {
      const q = collection(db, paths.payments(uid, tx.id))
      let snap
      if (online) {
        try {
          snap = await getDocsFromServer(q)
        } catch (e) {
          // Jaringan sebenarnya tidak tersedia: perlakukan sebagai offline (cek cache di bawah).
          if (toAppError(e).code !== 'offline') throw e
        }
      }
      if (!snap) {
        if (tx.paidAmount > 0) {
          snap = await getDocsFromCache(q).catch(() => null)
          const total = snap ? sumPayments(snap.docs.map((d) => ({ amount: Number(d.data().amount) }))) : -1
          if (!snap || total !== tx.paidAmount) throw notSyncedError()
        }
      }
      paymentRefs = snap ? snap.docs.map((d) => d.ref) : []
    }
    // Payments dulu, dokumen transaksi di batch TERAKHIR.
    const committed = commitInChunksQueued([...paymentRefs, txRef])
    return { id: tx.id, committed }
  },
  repairStatus(uid, tx) {
    const status = deriveStatus(tx.amount, tx.paidAmount)
    if (tx.pending || tx.status === status) return null
    const committed = updateDoc(doc(getDb(), paths.transaction(uid, tx.id)), {
      status,
      updatedAt: serverTimestamp(),
    })
    return { id: tx.id, committed }
  },
}
