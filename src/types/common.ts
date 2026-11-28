/**
 * Tipe umum lintas domain. File ini TIDAK boleh mengimpor paket firebase
 * agar lapisan types/utils/stores tetap bebas dari SDK.
 */

/** Tanggal kalender lokal berformat 'YYYY-MM-DD' (tanpa jam, tanpa zona waktu). */
export type DateString = string

/** Fungsi untuk berhenti mendengarkan listener (onSnapshot, event, dll). */
export type Unsubscribe = () => void

/** Metadata sinkronisasi dari snapshot Firestore. */
export interface SnapshotMeta {
  /** true jika data berasal dari cache lokal (belum terkonfirmasi server). */
  fromCache: boolean
  /** true jika ada perubahan lokal yang belum terkirim ke server. */
  hasPendingWrites: boolean
}

/** Hasil listener koleksi. */
export interface ListSnapshot<T> extends SnapshotMeta {
  items: T[]
}

/** Callback listener koleksi. */
export type ListListener<T> = (snapshot: ListSnapshot<T>) => void

/** Callback error listener. Setelah error, listener sudah mati dan perlu subscribe ulang. */
export type ErrorListener = (error: AppErrorLike) => void

/**
 * Hasil operasi tulis Firestore.
 * - `id` langsung tersedia (ID dibuat di klien) dan perubahan sudah diterapkan ke cache lokal.
 * - `committed` resolve saat server mengonfirmasi; saat offline promise ini menggantung
 *   sampai online. UI TIDAK boleh menunggu `committed` sebelum navigasi/menutup form.
 *   `committed` reject jika server menolak (mis. permission-denied); tangani via syncStore.
 */
export interface WriteHandle {
  id: string
  committed: Promise<void>
}

export type AppErrorCode =
  | 'auth/cancelled'
  | 'auth/failed'
  | 'auth/provider-unavailable'
  | 'auth/requires-recent-login'
  | 'auth/user-mismatch'
  | 'auth/not-signed-in'
  | 'offline'
  | 'permission-denied'
  | 'not-found'
  | 'validation'
  | 'contact/has-transactions'
  | 'transaction/payments-not-synced'
  | 'payment/exceeds-remaining'
  | 'sync/pending-writes'
  | 'notification/permission-denied'
  | 'notification/unsupported'
  | 'export/failed'
  | 'config/firebase-missing'
  | 'unknown'

/** Bentuk error aplikasi. Implementasi kelas ada di src/utils/errors.ts (AppError). */
export interface AppErrorLike {
  code: AppErrorCode
  /** Pesan siap tampil, Bahasa Indonesia. */
  message: string
  cause?: unknown
}

/** Hasil validasi input form. `errors` berisi pesan Bahasa Indonesia per field. */
export type ValidationResult<F extends string> =
  | { ok: true }
  | { ok: false; errors: Partial<Record<F, string>> }
