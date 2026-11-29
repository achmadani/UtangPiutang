import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { transactionService } from '../services/transactionService'
import { useAuthStore } from '../stores/auth'
import type { Transaction } from '../types'
import { toAppError } from '../utils/errors'
import { useConfirm } from './useConfirm'
import { useToast } from './useToast'
import { useWriteTracker } from './useWriteTracker'

/** Alur hapus transaksi: konfirmasi, hapus, toast, lalu kembali ke daftar transaksi. */
export function useDeleteTransaction(getTx: () => Transaction | null | undefined) {
  const router = useRouter()
  const auth = useAuthStore()
  const toast = useToast()
  const track = useWriteTracker()
  const { confirm } = useConfirm()
  const deleting = ref(false)

  async function removeTransaction(): Promise<void> {
    const tx = getTx()
    if (!tx || !auth.uid || deleting.value) return
    const ok = await confirm({
      title: 'Hapus transaksi?',
      message: 'Transaksi beserta seluruh riwayat pembayarannya akan dihapus permanen.',
      confirmText: 'Hapus',
      danger: true,
    })
    const current = getTx()
    if (!ok || !current) return
    deleting.value = true
    try {
      track(await transactionService.remove(auth.uid, current))
      toast.success('Transaksi dihapus')
      router.replace({ name: 'transactions' })
    } catch (e) {
      deleting.value = false
      toast.error(toAppError(e).message)
    }
  }

  return { deleting, removeTransaction }
}
