import type {
  Contact,
  ContactCreateInput,
  ContactUpdateInput,
  ErrorListener,
  ListListener,
  Transaction,
  Unsubscribe,
  WriteHandle,
} from '../types'
import { notImplemented } from '../utils/notImplemented'

/**
 * Semua fungsi menerima `uid` eksplisit dan memakai paths.* (src/services/paths.ts).
 * Validasi (validateContactInput) dijalankan di sini; gagal -> throw AppError('validation') sinkron.
 */
export interface ContactService {
  /** onSnapshot(users/{uid}/contacts orderBy name asc, includeMetadataChanges: true). */
  listen(uid: string, onNext: ListListener<Contact>, onError: ErrorListener): Unsubscribe
  /** setDoc dengan ID dari doc(collection()). name/phone/note di-trim. createdAt=updatedAt=serverTimestamp(). */
  create(uid: string, input: ContactCreateInput): WriteHandle
  /** updateDoc hanya field yang dikirim + updatedAt=serverTimestamp(). Tidak menyentuh createdAt. */
  update(uid: string, contactId: string, input: ContactUpdateInput): WriteHandle
  /**
   * Dilarang jika masih ada transaksi: contactHasTransactions(allTransactions, contactId)
   * -> throw AppError('contact/has-transactions'). `allTransactions` dari transactionsStore.
   */
  remove(uid: string, contactId: string, allTransactions: readonly Transaction[]): WriteHandle
}

export const contactService: ContactService = {
  listen: (uid, onNext, onError) => notImplemented('contactService.listen', uid, onNext, onError),
  create: (uid, input) => notImplemented('contactService.create', uid, input),
  update: (uid, contactId, input) => notImplemented('contactService.update', uid, contactId, input),
  remove: (uid, contactId, all) => notImplemented('contactService.remove', uid, contactId, all),
}
