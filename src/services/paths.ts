/**
 * Satu-satunya tempat menyusun path Firestore. Semua service WAJIB memakai helper ini
 * (mencegah salah path / kebocoran antar user). Tidak mengimpor firebase.
 */

function assertSegment(value: string, label: string): string {
  if (typeof value !== 'string' || value.length === 0 || value.includes('/')) {
    throw new Error(`Segmen path tidak valid: ${label}`)
  }
  return value
}

export const paths = {
  user: (uid: string) => `users/${assertSegment(uid, 'uid')}`,
  contacts: (uid: string) => `users/${assertSegment(uid, 'uid')}/contacts`,
  contact: (uid: string, contactId: string) =>
    `users/${assertSegment(uid, 'uid')}/contacts/${assertSegment(contactId, 'contactId')}`,
  transactions: (uid: string) => `users/${assertSegment(uid, 'uid')}/transactions`,
  transaction: (uid: string, txId: string) =>
    `users/${assertSegment(uid, 'uid')}/transactions/${assertSegment(txId, 'txId')}`,
  payments: (uid: string, txId: string) =>
    `users/${assertSegment(uid, 'uid')}/transactions/${assertSegment(txId, 'txId')}/payments`,
  payment: (uid: string, txId: string, paymentId: string) =>
    `users/${assertSegment(uid, 'uid')}/transactions/${assertSegment(txId, 'txId')}/payments/${assertSegment(paymentId, 'paymentId')}`,
} as const
