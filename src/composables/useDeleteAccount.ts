import { computed, ref } from 'vue'
import { accountService } from '../services/accountService'
import { useAuthStore } from '../stores/auth'
import { useContactsStore } from '../stores/contacts'
import { useTransactionsStore } from '../stores/transactions'
import type { DeleteAccountStep } from '../types'
import { isAppError, toAppError } from '../utils/errors'
import { setSessionEnding, stopSessionData } from './useSessionExpiry'

export const DELETE_CONFIRM_WORD = 'HAPUS'

export function isDeleteConfirmed(input: string): boolean {
  return input.trim() === DELETE_CONFIRM_WORD
}

export const DELETE_STEP_LABELS: Record<DeleteAccountStep, string> = {
  reauth: 'Memverifikasi akun...',
  deleting_data: 'Menghapus data...',
  revoking_apple: 'Mencabut akses Apple...',
  deleting_user: 'Menghapus akun...',
  cleanup: 'Membersihkan data di perangkat...',
  done: 'Selesai.',
}

export function deleteAccountErrorMessage(error: unknown): string {
  const err = isAppError(error) ? error : toAppError(error)
  switch (err.code) {
    case 'offline':
      return 'Tidak ada koneksi internet. Hapus akun membutuhkan koneksi; tidak ada data yang dihapus.'
    case 'auth/cancelled':
      return 'Verifikasi dibatalkan. Tidak ada data yang dihapus.'
    case 'auth/user-mismatch':
      return 'Akun yang dipilih berbeda dengan akun yang sedang masuk. Pilih akun yang sama.'
    case 'auth/requires-recent-login':
      return 'Sesi masuk sudah terlalu lama. Silakan ulangi dan masuk kembali saat diminta.'
    case 'auth/not-signed-in':
      return 'Anda belum masuk.'
    default:
      return err.message || 'Gagal menghapus akun. Silakan coba lagi.'
  }
}

/** Alur hapus akun §5.6: dialog + ketik HAPUS + progres. Dialog tidak bisa ditutup saat `running`. */
export function useDeleteAccount() {
  const auth = useAuthStore()
  const open = ref(false)
  const confirmText = ref('')
  const running = ref(false)
  const step = ref<DeleteAccountStep | null>(null)
  const error = ref<string | null>(null)

  const canConfirm = computed(() => isDeleteConfirmed(confirmText.value) && !running.value)
  const stepLabel = computed(() => (step.value ? DELETE_STEP_LABELS[step.value] : ''))

  function openDialog(): void {
    if (running.value) return
    confirmText.value = ''
    error.value = null
    step.value = null
    open.value = true
  }

  function close(): void {
    if (running.value) return
    open.value = false
  }

  async function submit(): Promise<void> {
    if (!canConfirm.value) return
    running.value = true
    error.value = null
    step.value = null
    let listenersStopped = false
    const uid = auth.uid
    try {
      await accountService.deleteAccount((next) => {
        step.value = next
        if (next === 'deleting_data' && !listenersStopped) {
          // Listener harus mati sebelum data/akun dihapus (hindari permission-denied -> expireSession).
          listenersStopped = true
          setSessionEnding(true)
          stopSessionData()
        }
      })
      // Sukses: accountService me-reload halaman ke #/login.
    } catch (e) {
      error.value = deleteAccountErrorMessage(e)
      if (listenersStopped) {
        setSessionEnding(false)
        if (uid && auth.uid === uid) {
          useContactsStore().start(uid)
          useTransactionsStore().start(uid)
        }
      }
    } finally {
      running.value = false
    }
  }

  return { open, confirmText, running, step, stepLabel, error, canConfirm, openDialog, close, submit }
}
