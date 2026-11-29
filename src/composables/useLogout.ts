import { ref } from 'vue'
import { accountService } from '../services/accountService'
import { isAppError, toAppError } from '../utils/errors'
import { setSessionEnding, stopSessionData } from './useSessionExpiry'
import { useConfirm } from './useConfirm'
import { useToast } from './useToast'

/** Alur keluar §5.5: konfirmasi -> coba normal -> jika ada tulis tertunda, konfirmasi paksa. */
export function useLogout() {
  const { confirm } = useConfirm()
  const toast = useToast()
  const loggingOut = ref(false)

  async function logout(): Promise<void> {
    if (loggingOut.value) return
    const ok = await confirm({
      title: 'Keluar dari akun?',
      message: 'Data tetap aman di akun Anda dan akan dimuat lagi saat masuk.',
      confirmText: 'Keluar',
      danger: true,
    })
    if (!ok) return
    loggingOut.value = true
    setSessionEnding(true)
    try {
      try {
        await accountService.logout({ force: false, beforeSignOut: stopSessionData })
      } catch (e) {
        const err = isAppError(e) ? e : toAppError(e)
        if (err.code !== 'sync/pending-writes') throw err
        const force = await confirm({
          title: 'Perubahan belum tersinkron',
          message: 'Ada perubahan belum tersinkron dan akan hilang. Tetap keluar?',
          confirmText: 'Tetap keluar',
          danger: true,
        })
        if (!force) return
        await accountService.logout({ force: true, beforeSignOut: stopSessionData })
      }
    } catch (e) {
      toast.error((isAppError(e) ? e : toAppError(e)).message)
    } finally {
      loggingOut.value = false
      setSessionEnding(false)
    }
  }

  return { logout, loggingOut }
}
