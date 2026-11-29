import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { transactionService } from '../services/transactionService'
import type { Transaction, Unsubscribe } from '../types'
import { deriveStatus } from '../utils/calc'
import { toAppError, type AppError } from '../utils/errors'
import type { ListStatus } from './contacts'

export const useTransactionsStore = defineStore('transactions', () => {
  const items = shallowRef<Transaction[]>([])
  const status = ref<ListStatus>('idle')
  const fromCache = ref(false)
  const hasPendingWrites = ref(false)
  const error = ref<AppError | null>(null)

  const byId = computed(() => new Map(items.value.map((t) => [t.id, t])))

  let unsubscribe: Unsubscribe | null = null
  let currentUid: string | null = null
  let permissionDeniedHandler: (() => void) | null = null

  /** Diregistrasi oleh useSessionData (store tidak mengimpor composable). */
  function onPermissionDenied(handler: (() => void) | null): void {
    permissionDeniedHandler = handler
  }
  /** D4: maks sekali repair per transaksi per sesi. */
  const repaired = new Set<string>()

  function stop(): void {
    unsubscribe?.()
    unsubscribe = null
  }

  function repairInconsistent(uid: string, list: readonly Transaction[]): void {
    for (const tx of list) {
      if (tx.pending || repaired.has(tx.id)) continue
      if (tx.status === deriveStatus(tx.amount, tx.paidAmount)) continue
      repaired.add(tx.id)
      try {
        transactionService.repairStatus(uid, tx)?.committed.catch((e) => {
          console.warn('[transactions] repairStatus ditolak', tx.id, e)
        })
      } catch (e) {
        console.warn('[transactions] repairStatus gagal', tx.id, e)
      }
    }
  }

  function start(uid: string): void {
    stop()
    if (currentUid !== uid) {
      items.value = []
      fromCache.value = false
      hasPendingWrites.value = false
      repaired.clear()
    }
    currentUid = uid
    status.value = 'loading'
    error.value = null
    try {
    unsubscribe = transactionService.listen(
      uid,
      (snap) => {
        items.value = snap.items
        fromCache.value = snap.fromCache
        hasPendingWrites.value = snap.hasPendingWrites
        status.value = 'ready'
        if (!snap.fromCache) repairInconsistent(uid, snap.items)
      },
      (e) => {
        unsubscribe = null
        error.value = e as AppError
        status.value = 'error'
        if (e.code === 'permission-denied') permissionDeniedHandler?.()
      },
    )
    } catch (e) {
      unsubscribe = null
      error.value = toAppError(e)
      status.value = 'error'
    }
  }

  function retry(): void {
    if (currentUid) start(currentUid)
  }

  function reset(): void {
    stop()
    currentUid = null
    repaired.clear()
    items.value = []
    status.value = 'idle'
    fromCache.value = false
    hasPendingWrites.value = false
    error.value = null
  }

  return { items, status, fromCache, hasPendingWrites, error, byId, start, stop, retry, reset, onPermissionDenied }
})
