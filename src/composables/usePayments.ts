import { onScopeDispose, ref, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue'
import { paymentService } from '../services/paymentService'
import { useAuthStore } from '../stores/auth'
import type { ListStatus } from '../stores/contacts'
import type { Payment, Unsubscribe } from '../types'
import { toAppError, type AppError } from '../utils/errors'

/** Listener subkoleksi payments untuk satu transaksi (urut tanggal naik). */
export function usePayments(txId: MaybeRefOrGetter<string | null | undefined>) {
  const auth = useAuthStore()
  const payments = shallowRef<Payment[]>([])
  const status = ref<ListStatus>('idle')
  const fromCache = ref(false)
  const error = ref<AppError | null>(null)
  let unsubscribe: Unsubscribe | null = null

  function stop(): void {
    unsubscribe?.()
    unsubscribe = null
  }

  function start(): void {
    stop()
    const id = toValue(txId)
    const uid = auth.uid
    if (!id || !uid) {
      payments.value = []
      status.value = 'idle'
      return
    }
    status.value = 'loading'
    error.value = null
    try {
      unsubscribe = paymentService.listen(
        uid,
        id,
        (snap) => {
          payments.value = snap.items
          fromCache.value = snap.fromCache
          status.value = 'ready'
        },
        (e) => {
          unsubscribe = null
          error.value = toAppError(e)
          status.value = 'error'
        },
      )
    } catch (e) {
      unsubscribe = null
      error.value = toAppError(e)
      status.value = 'error'
    }
  }

  watch([() => toValue(txId), () => auth.uid], start, { immediate: true })
  onScopeDispose(stop)

  return { payments, status, fromCache, error, retry: start }
}
