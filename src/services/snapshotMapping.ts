import { Timestamp, type DocumentData, type QuerySnapshot } from 'firebase/firestore'
import type { ListSnapshot } from '../types'

/** Timestamp (atau nilai tak terduga) -> Date. Tidak pernah melempar. */
export function toDate(value: unknown): Date {
  if (value instanceof Timestamp) return value.toDate()
  if (value instanceof Date) return value
  return new Date(0)
}

export function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

export function int(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/** Petakan QuerySnapshot -> ListSnapshot domain (D2: serverTimestamps 'estimate', pending dari metadata). */
export function mapList<T>(
  snap: QuerySnapshot<DocumentData>,
  mapDoc: (id: string, data: DocumentData, pending: boolean) => T,
): ListSnapshot<T> {
  return {
    items: snap.docs.map((d) =>
      mapDoc(d.id, d.data({ serverTimestamps: 'estimate' }), d.metadata.hasPendingWrites),
    ),
    fromCache: snap.metadata.fromCache,
    hasPendingWrites: snap.metadata.hasPendingWrites,
  }
}
