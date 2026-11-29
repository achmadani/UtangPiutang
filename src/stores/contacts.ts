import { defineStore } from 'pinia'
import { computed, ref, shallowRef } from 'vue'
import { contactService } from '../services/contactService'
import type { Contact, Unsubscribe } from '../types'
import { toAppError, type AppError } from '../utils/errors'

export type ListStatus = 'idle' | 'loading' | 'ready' | 'error'

export const useContactsStore = defineStore('contacts', () => {
  const items = shallowRef<Contact[]>([])
  const status = ref<ListStatus>('idle')
  const fromCache = ref(false)
  const hasPendingWrites = ref(false)
  const error = ref<AppError | null>(null)

  const byId = computed(() => new Map(items.value.map((c) => [c.id, c])))

  let unsubscribe: Unsubscribe | null = null
  let currentUid: string | null = null
  let permissionDeniedHandler: (() => void) | null = null

  /** Diregistrasi oleh useSessionData (store tidak mengimpor composable). */
  function onPermissionDenied(handler: (() => void) | null): void {
    permissionDeniedHandler = handler
  }

  function stop(): void {
    unsubscribe?.()
    unsubscribe = null
  }

  function start(uid: string): void {
    stop()
    if (currentUid !== uid) {
      items.value = []
      fromCache.value = false
      hasPendingWrites.value = false
    }
    currentUid = uid
    status.value = 'loading'
    error.value = null
    try {
    unsubscribe = contactService.listen(
      uid,
      (snap) => {
        items.value = snap.items
        fromCache.value = snap.fromCache
        hasPendingWrites.value = snap.hasPendingWrites
        status.value = 'ready'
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

  /** Subscribe ulang setelah error. */
  function retry(): void {
    if (currentUid) start(currentUid)
  }

  function reset(): void {
    stop()
    currentUid = null
    items.value = []
    status.value = 'idle'
    fromCache.value = false
    hasPendingWrites.value = false
    error.value = null
  }

  return { items, status, fromCache, hasPendingWrites, error, byId, start, stop, retry, reset, onPermissionDenied }
})
