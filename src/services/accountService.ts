import type { DeleteAccountStep } from '../types'
import { AppError } from '../utils/errors'
import { notImplemented } from '../utils/notImplemented'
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

/** Orkestrasi logout & hapus akun. Satu-satunya service yang boleh memanggil service lain. */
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
   * Wajib online (cek syncService.isOnline(), jika tidak -> AppError('offline')).
   * Langkah & onProgress: lihat docs/architecture.md "Alur hapus akun".
   */
  deleteAccount(onProgress?: (step: DeleteAccountStep) => void): Promise<void>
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
    await bestEffort('notificationService.cancelAll', () => notificationService.cancelAll())
    await bestEffort('settingsService.clear', () => settingsService.clear())
    await authService.signOut()
    await bestEffort('syncService.clearLocalCache', () => syncService.clearLocalCache())
    window.location.replace('#/login')
    window.location.reload()
  },
  deleteAccount: (onProgress) => notImplemented('accountService.deleteAccount', onProgress),
}
