import {
  collection,
  doc,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore'
import type {
  ErrorListener,
  ListListener,
  Payment,
  PaymentInput,
  Transaction,
  Unsubscribe,
  WriteHandle,
} from '../types'
import { deriveStatus, remaining } from '../utils/calc'
import { toAppError } from '../utils/errors'
import { assertOk, validatePaymentInput } from '../utils/validation'
import { getDb } from './firebase'
import { paths } from './paths'
import { int, mapList, str, toDate } from './snapshotMapping'

/**
 * Pembayaran SELALU ditulis bersama update transaksi induk dalam satu writeBatch
 * (atomik dan jalan offline). runTransaction DILARANG (tidak jalan offline).
 * Tidak ada update pembayaran: koreksi = remove lalu add.
 */
export interface PaymentService {
  /** onSnapshot(payments orderBy date asc, includeMetadataChanges: true). Dipakai di detail transaksi. */
  listen(uid: string, txId: string, onNext: ListListener<Payment>, onError: ErrorListener): Unsubscribe
  /**
   * validatePaymentInput(input, { remaining: remaining(tx.amount, tx.paidAmount), transactionDate: tx.date }).
   * Batch:
   *   set payments/{newId} { amount, date, note, createdAt: serverTimestamp() }
   *   update transactions/{tx.id} { paidAmount: increment(amount),
   *     status: deriveStatus(tx.amount, tx.paidAmount + amount), updatedAt: serverTimestamp() }
   */
  add(uid: string, tx: Transaction, input: PaymentInput): WriteHandle
  /**
   * Batch:
   *   delete payments/{payment.id}
   *   update transactions/{tx.id} { paidAmount: increment(-payment.amount),
   *     status: deriveStatus(tx.amount, max(0, tx.paidAmount - payment.amount)), updatedAt }
   */
  remove(uid: string, tx: Transaction, payment: Payment): WriteHandle
}

export const paymentService: PaymentService = {
  listen(uid, txId, onNext, onError) {
    const q = query(collection(getDb(), paths.payments(uid, txId)), orderBy('date', 'asc'))
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) =>
        onNext(
          mapList<Payment>(snap, (id, data, pending) => ({
            id,
            transactionId: txId,
            amount: int(data.amount),
            date: str(data.date),
            note: str(data.note),
            createdAt: toDate(data.createdAt),
            pending,
          })),
        ),
      (error) => onError(toAppError(error)),
    )
  },

  add(uid, tx, input) {
    const data = { amount: input.amount, date: input.date, note: input.note.trim() }
    assertOk(
      validatePaymentInput(data, {
        remaining: remaining(tx.amount, tx.paidAmount),
        transactionDate: tx.date,
      }),
    )
    const db = getDb()
    const payRef = doc(collection(db, paths.payments(uid, tx.id)))
    const batch = writeBatch(db)
    batch.set(payRef, { ...data, createdAt: serverTimestamp() })
    batch.update(doc(db, paths.transaction(uid, tx.id)), {
      paidAmount: increment(data.amount),
      status: deriveStatus(tx.amount, tx.paidAmount + data.amount),
      updatedAt: serverTimestamp(),
    })
    return { id: payRef.id, committed: batch.commit() }
  },

  remove(uid, tx, payment) {
    const db = getDb()
    const batch = writeBatch(db)
    batch.delete(doc(db, paths.payment(uid, tx.id, payment.id)))
    batch.update(doc(db, paths.transaction(uid, tx.id)), {
      paidAmount: increment(-payment.amount),
      status: deriveStatus(tx.amount, Math.max(0, tx.paidAmount - payment.amount)),
      updatedAt: serverTimestamp(),
    })
    return { id: payment.id, committed: batch.commit() }
  },
}
