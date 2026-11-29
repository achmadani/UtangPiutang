import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { onScopeDispose, watch } from 'vue'
import { notificationService } from '../services/notificationService'
import { useAuthStore } from '../stores/auth'
import { useContactsStore } from '../stores/contacts'
import { useSettingsStore } from '../stores/settings'
import { useTransactionsStore } from '../stores/transactions'
import { buildReminderPlan } from '../utils/reminders'

export const REMINDER_DEBOUNCE_MS = 2000

/**
 * Rekonsiliasi pengingat (docs/architecture.md §10). Panggil sekali di App.vue (setup).
 * Tap notifikasi ditangani lebih awal di main.ts (router/notificationTap.ts).
 * ON: rencana penuh -> notificationService.sync (cancel lalu schedule). OFF: cancelAll.
 * Pemicu: perubahan transaksi/kontak (debounce 2 dtk), perubahan setting, app resume.
 */
export function useReminderSync(): void {
  const auth = useAuthStore()
  const settings = useSettingsStore()
  const transactions = useTransactionsStore()
  const contacts = useContactsStore()

  let timer: ReturnType<typeof setTimeout> | null = null
  let running = false
  let rerun = false

  async function reconcile(): Promise<void> {
    if (!auth.uid || !settings.loaded || !notificationService.isSupported()) return
    if (!settings.settings.notificationsEnabled) {
      await notificationService.cancelAll()
      return
    }
    if (transactions.status !== 'ready' || contacts.status !== 'ready') return
    const plan = buildReminderPlan(
      transactions.items,
      contacts.byId,
      settings.settings,
      new Date(),
    )
    await notificationService.sync(plan)
  }

  async function run(): Promise<void> {
    if (running) {
      rerun = true
      return
    }
    running = true
    try {
      do {
        rerun = false
        try {
          await reconcile()
        } catch (error) {
          console.warn('[reminder] sinkron pengingat gagal', error)
        }
      } while (rerun)
    } finally {
      running = false
    }
  }

  function schedule(delay: number): void {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      void run()
    }, delay)
  }

  // Setting berubah / login: segera. Data berubah: debounce.
  watch(
    () => [auth.uid, settings.loaded, settings.settings.notificationsEnabled, settings.settings.reminderHour],
    () => schedule(0),
    { immediate: true },
  )
  watch(
    () => [transactions.items, transactions.status, contacts.items, contacts.status],
    () => schedule(REMINDER_DEBOUNCE_MS),
  )

  async function onResume(): Promise<void> {
    await settings.syncWithPermission()
    schedule(0)
  }

  let removeResume: (() => void) | null = null
  if (Capacitor.isNativePlatform()) {
    let disposed = false
    void CapApp.addListener('appStateChange', (state) => {
      if (state.isActive) void onResume()
    }).then((handle) => {
      if (disposed) void handle.remove()
      else removeResume = () => void handle.remove()
    })
    onScopeDispose(() => {
      disposed = true
      removeResume?.()
    })
  }

  onScopeDispose(() => {
    if (timer) clearTimeout(timer)
  })
}
