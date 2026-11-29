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
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import { contactHasTransactions } from '../utils/calc'
import { AppError, toAppError } from '../utils/errors'
import { assertOk, validateContactInput } from '../utils/validation'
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
  create(uid, input) {
    const data = { name: input.name.trim(), phone: input.phone.trim(), note: input.note.trim() }
    assertOk(validateContactInput({ name: data.name, phone: data.phone, note: data.note }))
    const ref = doc(collection(getDb(), paths.contacts(uid)))
    const committed = setDoc(ref, {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return { id: ref.id, committed }
  },
  update(uid, contactId, input) {
    const data: ContactUpdateInput = {}
    if (input.name !== undefined) data.name = input.name.trim()
    if (input.phone !== undefined) data.phone = input.phone.trim()
    if (input.note !== undefined) data.note = input.note.trim()
    assertOk(validateContactInput({ name: data.name ?? 'x', phone: data.phone ?? '', note: data.note ?? '' }))
    const ref = doc(getDb(), paths.contact(uid, contactId))
    const committed = updateDoc(ref, { ...data, updatedAt: serverTimestamp() })
    return { id: contactId, committed }
  },
  remove(uid, contactId, allTransactions) {
    if (contactHasTransactions(allTransactions, contactId)) {
      throw new AppError(
        'contact/has-transactions',
        'Kontak masih memiliki transaksi. Hapus atau pindahkan transaksinya dulu.',
      )
    }
    const ref = doc(getDb(), paths.contact(uid, contactId))
    return { id: contactId, committed: deleteDoc(ref) }
  },
}

