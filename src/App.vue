<script setup lang="ts">
import { computed, watch } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import AppHeader from './components/layout/AppHeader.vue'
import BottomNav from './components/layout/BottomNav.vue'
import SyncBanner from './components/layout/SyncBanner.vue'
import ConfirmDialog from './components/ui/ConfirmDialog.vue'
import Toast from './components/ui/Toast.vue'
import { useConfirm } from './composables/useConfirm'
import { useHeaderTitle } from './composables/useHeaderTitle'
import { useReminderSync } from './composables/useReminderSync'
import { useSessionData } from './composables/useSessionData'
import { useTheme } from './composables/useTheme'
import { useToast } from './composables/useToast'
import { useAuthStore } from './stores/auth'
import { useSyncStore } from './stores/sync'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const sync = useSyncStore()
const { toasts, dismiss } = useToast()
const { title: titleOverride } = useHeaderTitle()
const { state: confirmState, accept, cancel } = useConfirm()

useTheme()
useSessionData()
useReminderSync()

const showChrome = computed(() => route.meta.requiresAuth === true)

const TAB_ROOTS = ['dashboard', 'transactions', 'report', 'contacts', 'settings']
const showBack = computed(() => !TAB_ROOTS.includes(String(route.name ?? '')))

const activeTab = computed(() => {
  const name = String(route.name ?? '')
  if (name.startsWith('transaction')) return 'transactions'
  if (name.startsWith('contact')) return 'contacts'
  return name || null
})

// §2.5: sesi hilang saat berada di halaman terproteksi -> ke login.
watch(
  () => auth.isLoggedIn,
  (loggedIn) => {
    if (!loggedIn && route.meta.requiresAuth) void router.replace({ name: 'login' })
  },
)

function goBack(): void {
  if (window.history.state?.back) router.back()
  else void router.replace({ name: 'dashboard' })
}
</script>

<template>
  <div class="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
    <template v-if="showChrome">
      <AppHeader :title="titleOverride ?? String(route.meta.title ?? 'Utang Piutang')" :show-back="showBack" @back="goBack" />
      <SyncBanner :message="sync.banner" :offline="!sync.online" />
      <main class="mx-auto max-w-xl" style="padding-bottom: calc(env(safe-area-inset-bottom) + 4.5rem)">
        <RouterView />
      </main>
      <BottomNav :active-name="activeTab" />
    </template>
    <RouterView v-else />

    <Toast :toasts="toasts" @dismiss="dismiss" />
    <ConfirmDialog
      :open="confirmState.open"
      :title="confirmState.title"
      :message="confirmState.message"
      :confirm-text="confirmState.confirmText"
      :cancel-text="confirmState.cancelText"
      :danger="confirmState.danger"
      :loading="confirmState.loading"
      @confirm="accept"
      @cancel="cancel"
    />
  </div>
</template>
