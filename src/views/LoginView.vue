<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppButton from '../components/ui/AppButton.vue'
import { LOGOUT_NOTICE_KEY } from '../composables/useSessionExpiry'
import { safeRedirectTarget } from '../router/redirect'
import { authService } from '../services/authService'
import { isFirebaseConfigured, missingFirebaseConfig } from '../services/firebase'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const configured = isFirebaseConfigured()
const missingKeys = missingFirebaseConfig()
const notice = ref<string | null>(null)
const showApple = computed(
  () => authService.availableProviders().includes('apple.com'),
)

onMounted(() => {
  try {
    notice.value = sessionStorage.getItem(LOGOUT_NOTICE_KEY)
    sessionStorage.removeItem(LOGOUT_NOTICE_KEY)
  } catch {
    notice.value = null
  }
})

watch(
  () => auth.isLoggedIn,
  (loggedIn) => {
    if (loggedIn) void router.replace(safeRedirectTarget(route.query.redirect) ?? { name: 'dashboard' })
  },
)
</script>

<template>
  <main
    class="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6"
    style="padding-top: env(safe-area-inset-top); padding-bottom: env(safe-area-inset-bottom)"
  >
    <header class="space-y-3 text-center">
      <img
        src="/favicon.svg"
        alt="Logo Catatan Utang Piutang"
        class="mx-auto size-20 rounded-2xl shadow-md ring-1 ring-teal-600/20"
      />
      <h1 class="text-2xl font-bold text-slate-900 dark:text-slate-100">Catatan Utang Piutang</h1>
      <p class="text-sm text-slate-600 dark:text-slate-400">
        Catat utang dan piutang Anda, pantau cicilan dan jatuh tempo. Data tersimpan aman di akun Anda dan tetap bisa dipakai tanpa internet.
      </p>
    </header>

    <p v-if="notice" role="status" class="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-900/30 dark:text-amber-300">{{ notice }}</p>

    <div
      v-if="!configured"
      role="alert"
      class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300"
    >
      <p class="font-semibold">Firebase belum dikonfigurasi.</p>
      <p class="mt-1">
        Isi {{ missingKeys.join(', ') }} di file <code>.env</code> (salin dari <code>.env.example</code>), lalu build ulang.
        Lihat <code>docs/firebase-setup.md</code>.
      </p>
    </div>

    <div class="space-y-3">
      <AppButton block variant="secondary" :loading="auth.signingIn" :disabled="!configured" @click="auth.signIn('google.com')">
        Masuk dengan Google
      </AppButton>
      <AppButton
        v-if="showApple"
        block
        variant="primary"
        :loading="auth.signingIn"
        :disabled="!configured"
        @click="auth.signIn('apple.com')"
      >
        Masuk dengan Apple
      </AppButton>
      <p v-if="auth.error" role="alert" class="text-center text-sm text-red-600 dark:text-red-400">{{ auth.error }}</p>
    </div>
  </main>
</template>
