import { collection, getDocsFromServer } from 'firebase/firestore'
import type { DeleteAccountStep } from '../types'
import { AppError, toAppError } from '../utils/errors'
import { commitInChunks } from './batch'
import { getDb } from './firebase'
import { paths } from './paths'
import { clearExportCache } from './exportService'
import { authService } from './authService'
import { notificationService } from './notificationService'
import { settingsService } from './settingsService'
import { syncService } from './syncService'

/** Langkah best-effort: kegagalan (mis. service belum diimplementasi / web) tidak menghalangi logout. */
async function bestEffort(label: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn()
  } catch (error) {
    console.warn(`[logout] ${label} dilewati`, error)
  }
}

/** Orkestrasi logout & hapus data Utang Piutang. Satu-satunya service yang boleh memanggil service lain. */
export interface AccountService {
  /**
   * 1) Jika !force: syncService.waitForPendingWrites(3000) false -> throw AppError('sync/pending-writes')
   *    (UI tampilkan konfirmasi "Ada data belum tersinkron, tetap keluar?" lalu panggil ulang force=true).
   * 2) Hentikan semua listener (store.$reset / stop), notificationService.cancelAll(), settingsService.clear().
   * 3) authService.signOut().
   * 4) syncService.clearLocalCache() lalu window.location.reload() (ke #/login).
   */
  logout(options: {
    force: boolean
    /** Dipanggil setelah cek pending-writes, sebelum signOut: hentikan listener & reset store. */
    beforeSignOut?: () => void
  }): Promise<void>
  /**
   * Hapus SEMUA DATA Utang Piutang lalu keluar. Akun Firebase Auth TIDAK dihapus: dipakai bersama
   * aplikasi lain (Sehatku, dst.) di project yang sama — docs/firebase-shared.md.
   * Wajib online (cek syncService.isOnline(), jika tidak -> AppError('offline')).
   * Langkah & onProgress: lihat docs/architecture.md §5.6.
   */
  deleteAccount(onProgress?: (step: DeleteAccountStep) => void): Promise<void>
}

export const DELETE_ACCOUNT_NOTICE = 'Semua data Utang Piutang telah dihapus.'
const DELETE_CONCURRENCY = 5
const LOGOUT_NOTICE_KEY = 'logout-notice'

/**
 * Hapus semua data user dari SERVER (idempoten, aman diulang). Per transaksi: payments dulu,
 * dokumen transaksi di batch TERAKHIR (kegagalan di tengah tidak menyisakan payments yatim yang
 * tak terjangkau saat diulang). Lalu kontak. users/{uid} dan users/{uid}/healthRecords TIDAK
 * disentuh: milik aplikasi Sehatku di project Firebase yang sama (docs/firebase-shared.md).
 */
async function deleteAllUserData(uid: string): Promise<void> {
  const db = getDb()
  const txSnap = await getDocsFromServer(collection(db, paths.transactions(uid)))
  // Konkurensi terbatas; tiap transaksi independen dan idempoten (aman diulang bila sebagian gagal).
  let next = 0
  const worker = async (): Promise<void> => {
    while (next < txSnap.docs.length) {
      const tx = txSnap.docs[next++]!
      const paySnap = await getDocsFromServer(collection(db, paths.payments(uid, tx.id)))
      await commitInChunks([...paySnap.docs.map((p) => p.ref), tx.ref])
    }
  }
  await Promise.all(Array.from({ length: Math.min(DELETE_CONCURRENCY, txSnap.docs.length) }, worker))
  const contactSnap = await getDocsFromServer(collection(db, paths.contacts(uid)))
  await commitInChunks(contactSnap.docs.map((c) => c.ref))
}

export const accountService: AccountService = {
  async logout({ force, beforeSignOut }) {
    if (!force && !(await syncService.waitForPendingWrites(3000))) {
      throw new AppError(
        'sync/pending-writes',
        'Ada perubahan belum tersinkron dan akan hilang. Tetap keluar?',
      )
    }
    // Listener & store dihentikan oleh pemanggil lewat beforeSignOut (service tidak boleh mengimpor store).
    beforeSignOut?.()
    await bestEffort('exportService.clearExportCache', () => clearExportCache())
    await bestEffort('notificationService.cancelAll', () => notificationService.cancelAll())
    await bestEffort('settingsService.clear', () => settingsService.clear())
    await authService.signOut()
    await bestEffort('syncService.clearLocalCache', () => syncService.clearLocalCache())
    window.location.replace('#/login')
    window.location.reload()
  },
  async deleteAccount(onProgress) {
    const user = authService.currentUser()
    if (!user) throw new AppError('auth/not-signed-in', 'Anda belum masuk.')
    if (!(await syncService.isOnline())) {
      throw new AppError('offline', 'Tidak ada koneksi internet. Hapus data membutuhkan koneksi.')
    }
    const uid = user.uid

    onProgress?.('reauth')
    // Verifikasi identitas sebelum aksi destruktif (akun yang dipilih harus sama).
    await authService.reauthenticate()

    onProgress?.('deleting_data')
    // Listener sudah berhenti (onProgress). Pastikan tulis lokal tertunda sudah di server sebelum
    // ada data yang dihapus, agar perubahan offline tidak "hidup kembali" atau hilang diam-diam.
    if (!(await syncService.waitForPendingWrites(10000))) {
      throw new AppError(
        'sync/pending-writes',
        'Masih ada data yang belum tersinkron. Coba lagi saat koneksi stabil.',
      )
    }
    try {
      await deleteAllUserData(uid)
    } catch (error) {
      throw toAppError(error)
    }

    // SENGAJA tidak memanggil authService.deleteCurrentUser() / revokeAppleToken(): user Auth
    // dipakai bersama aplikasi lain; menghapusnya memutus akses ke data aplikasi tersebut.

    onProgress?.('cleanup')
    await bestEffort('exportService.clearExportCache', () => clearExportCache())
    await bestEffort('notificationService.cancelAll', () => notificationService.cancelAll())
    await bestEffort('settingsService.clear', () => settingsService.clear())
    await bestEffort('authService.signOut', () => authService.signOut())
    await bestEffort('syncService.clearLocalCache', () => syncService.clearLocalCache())
    try {
      sessionStorage.setItem(LOGOUT_NOTICE_KEY, DELETE_ACCOUNT_NOTICE)
    } catch {
      // abaikan
    }
    onProgress?.('done')
    window.location.replace('#/login')
    window.location.reload()
  },
}
