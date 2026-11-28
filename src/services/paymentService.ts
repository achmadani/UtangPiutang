import type {
  ErrorListener,
  ListListener,
  Payment,
  PaymentInput,
  Transaction,
  Unsubscribe,
  WriteHandle,
} from '../types'
import { notImplemented } from '../utils/notImplemented'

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
  listen: (uid, txId, onNext, onError) =>
    notImplemented('paymentService.listen', uid, txId, onNext, onError),
  add: (uid, tx, input) => notImplemented('paymentService.add', uid, tx, input),
  remove: (uid, tx, payment) => notImplemented('paymentService.remove', uid, tx, payment),
}
