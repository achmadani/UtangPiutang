import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useToast } from '../composables/useToast'
import { syncService } from '../services/syncService'
import type { AppErrorLike } from '../types'
import { useContactsStore } from './contacts'
import { useTransactionsStore } from './transactions'

export const useSyncStore = defineStore('sync', () => {
  const contacts = useContactsStore()
  const transactions = useTransactionsStore()

  const online = ref(true)
  const lastWriteError = ref<AppErrorLike | null>(null)

  const hasPending = computed(() => contacts.hasPendingWrites || transactions.hasPendingWrites)
  /** Teks banner global (§7); null = tidak tampil. */
  const banner = computed<string | null>(() => {
    if (!online.value) return 'Mode offline — perubahan akan disinkron saat online'
    if (hasPending.value) return 'Menyinkronkan…'
    return null
  })

  let stopWatch: (() => void) | null = null
  function watchOnline(): void {
    if (stopWatch) return
    stopWatch = syncService.watchOnline((value) => {
      online.value = value
    })
  }

  /** Dipanggil dari `committed.catch(...)` hasil tulis (§7). */
  function reportWriteError(error: AppErrorLike): void {
    lastWriteError.value = error
    useToast().error(`Perubahan ditolak server: ${error.message}`)
  }

  return { online, lastWriteError, hasPending, banner, watchOnline, reportWriteError }
})
