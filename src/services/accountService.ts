import type { DeleteAccountStep } from '../types'
import { notImplemented } from '../utils/notImplemented'

/** Orkestrasi logout & hapus akun. Satu-satunya service yang boleh memanggil service lain. */
export interface AccountService {
  /**
   * 1) Jika !force: syncService.waitForPendingWrites(3000) false -> throw AppError('sync/pending-writes')
   *    (UI tampilkan konfirmasi "Ada data belum tersinkron, tetap keluar?" lalu panggil ulang force=true).
   * 2) Hentikan semua listener (store.$reset / stop), notificationService.cancelAll(), settingsService.clear().
   * 3) authService.signOut().
   * 4) syncService.clearLocalCache() lalu window.location.reload() (ke #/login).
   */
  logout(options: { force: boolean }): Promise<void>
  /**
   * Wajib online (cek syncService.isOnline(), jika tidak -> AppError('offline')).
   * Langkah & onProgress: lihat docs/architecture.md "Alur hapus akun".
   */
  deleteAccount(onProgress?: (step: DeleteAccountStep) => void): Promise<void>
}

export const accountService: AccountService = {
  logout: (options) => notImplemented('accountService.logout', options),
  deleteAccount: (onProgress) => notImplemented('accountService.deleteAccount', onProgress),
}
