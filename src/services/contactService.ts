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
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { notImplemented } from '../utils/notImplemented'
import { toAppError } from '../utils/errors'
import { getDb } from './firebase'
import { paths } from './paths'
import { mapList, str, toDate } from './snapshotMapping'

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
  listen(uid, onNext, onError) {
    const q = query(collection(getDb(), paths.contacts(uid)), orderBy('name', 'asc'))
    return onSnapshot(
      q,
      { includeMetadataChanges: true },
      (snap) =>
        onNext(
          mapList<Contact>(snap, (id, data, pending) => ({
            id,
            name: str(data.name),
            phone: str(data.phone),
            note: str(data.note),
            createdAt: toDate(data.createdAt),
            updatedAt: toDate(data.updatedAt),
            pending,
          })),
        ),
      (error) => onError(toAppError(error)),
    )
  },
  create: (uid, input) => notImplemented('contactService.create', uid, input),
  update: (uid, contactId, input) => notImplemented('contactService.update', uid, contactId, input),
  remove: (uid, contactId, all) => notImplemented('contactService.remove', uid, contactId, all),
}
