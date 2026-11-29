import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authService } from '../services/authService'
import type { AuthProviderId, AuthUser } from '../types'
import { isAppError, toAppError } from '../utils/errors'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  /** true setelah emisi pertama status auth. */
  const ready = ref(false)
  const signingIn = ref(false)
  /** Pesan error siap tampil (tidak diisi saat user membatalkan). */
  const error = ref<string | null>(null)

  const uid = computed(() => user.value?.uid ?? null)
  const isLoggedIn = computed(() => user.value !== null)
  const displayName = computed(() => user.value?.displayName || user.value?.email || 'Pengguna')

  let initPromise: Promise<void> | null = null

  function init(): Promise<void> {
    initPromise ??= (async () => {
      user.value = await authService.ready()
      ready.value = true
      authService.onAuthChange((next) => {
        user.value = next
        ready.value = true
      })
    })()
    return initPromise
  }

  /** @returns true jika berhasil masuk. Batal login = false tanpa error. */
  async function signIn(provider: AuthProviderId): Promise<boolean> {
    if (signingIn.value) return false
    signingIn.value = true
    error.value = null
    try {
      const next =
        provider === 'apple.com'
          ? await authService.signInWithApple()
          : await authService.signInWithGoogle()
      user.value = next
      return true
    } catch (e) {
      const appError = isAppError(e) ? e : toAppError(e)
      if (appError.code !== 'auth/cancelled') error.value = appError.message
      return false
    } finally {
      signingIn.value = false
    }
  }

  function clearError(): void {
    error.value = null
  }

  return { user, ready, signingIn, error, uid, isLoggedIn, displayName, init, signIn, clearError }
})
