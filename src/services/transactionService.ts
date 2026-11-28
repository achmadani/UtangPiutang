import type {
  ErrorListener,
  ListListener,
  Transaction,
  TransactionCreateInput,
  TransactionUpdateInput,
  Unsubscribe,
  WriteHandle,
} from '../types'
import { notImplemented } from '../utils/notImplemented'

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
   * Hapus transaksi + semua payments dalam writeBatch (dokumen transaksi di batch pertama,
   * sisa payments di batch berikutnya jika > BATCH_LIMIT).
   * Baca payments: online -> getDocsFromServer; offline -> getDocsFromCache dan WAJIB
   * sumPayments(cache) === tx.paidAmount, jika tidak -> throw AppError('transaction/payments-not-synced').
   * tx.paidAmount === 0 -> tidak perlu baca payments.
   */
  remove(uid: string, tx: Transaction): Promise<WriteHandle>
  /**
   * Self-heal: jika tx.status !== deriveStatus(tx.amount, tx.paidAmount) dan !tx.pending,
   * updateDoc { status, updatedAt } dan kembalikan handle; jika sudah konsisten -> null.
   */
  repairStatus(uid: string, tx: Transaction): WriteHandle | null
}

export const transactionService: TransactionService = {
  listen: (uid, onNext, onError) => notImplemented('transactionService.listen', uid, onNext, onError),
  create: (uid, input) => notImplemented('transactionService.create', uid, input),
  update: (uid, current, input) => notImplemented('transactionService.update', uid, current, input),
  remove: (uid, tx) => notImplemented('transactionService.remove', uid, tx),
  repairStatus: (uid, tx) => notImplemented('transactionService.repairStatus', uid, tx),
}
