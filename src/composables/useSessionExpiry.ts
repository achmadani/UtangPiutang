import { accountService } from '../services/accountService'
import { useContactsStore } from '../stores/contacts'
import { useTransactionsStore } from '../stores/transactions'

export const LOGOUT_NOTICE_KEY = 'logout-notice'

/** true selama logout yang disengaja (tombol Keluar) berjalan; expireSession() diabaikan. */
export let sessionEnding = false
export function setSessionEnding(value: boolean): void {
  sessionEnding = value
}

/** Hentikan listener & kosongkan store sebelum signOut. */
export function stopSessionData(): void {
  useContactsStore().reset()
  useTransactionsStore().reset()
}

/** Sesi tidak valid (mis. permission-denied dari listener): keluar paksa lalu tampilkan pesan di halaman login. */
export function expireSession(): void {
  if (sessionEnding) return
  sessionEnding = true
  try {
    sessionStorage.setItem(LOGOUT_NOTICE_KEY, 'Sesi berakhir, silakan masuk lagi.')
  } catch {
    // abaikan
  }
  accountService.logout({ force: true, beforeSignOut: stopSessionData }).catch((error) => {
    console.error('[session] logout paksa gagal', error)
    sessionEnding = false
  })
}
