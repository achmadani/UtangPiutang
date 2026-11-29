import { defineStore } from 'pinia'
import { ref } from 'vue'
import { notificationService } from '../services/notificationService'
import { settingsService } from '../services/settingsService'
import type { AppSettings } from '../types'
import { DEFAULT_SETTINGS } from '../utils/settings'

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<AppSettings>({ ...DEFAULT_SETTINGS })
  const loaded = ref(false)

  /** Gagal memuat = DEFAULT_SETTINGS. */
  async function load(): Promise<void> {
    try {
      settings.value = await settingsService.load()
    } catch {
      settings.value = { ...DEFAULT_SETTINGS }
    }
    loaded.value = true
  }

  async function save(patch: Partial<Omit<AppSettings, 'version'>>): Promise<void> {
    const next: AppSettings = { ...settings.value, ...patch }
    settings.value = next
    try {
      await settingsService.save(next)
    } catch (error) {
      console.warn('[settings] gagal menyimpan', error)
    }
  }

  /**
   * Nyalakan/matikan pengingat (§10). Menyalakan -> requestPermission; selain 'granted' tetap OFF.
   * @returns 'ok' | 'denied' (izin ditolak) | 'unsupported' (web).
   */
  async function setNotificationsEnabled(enabled: boolean): Promise<'ok' | 'denied' | 'unsupported'> {
    if (!enabled) {
      await save({ notificationsEnabled: false })
      return 'ok'
    }
    if (!notificationService.isSupported()) {
      await save({ notificationsEnabled: false })
      return 'unsupported'
    }
    let permission: Awaited<ReturnType<typeof notificationService.requestPermission>> = 'denied'
    try {
      permission = await notificationService.requestPermission()
    } catch (error) {
      console.warn('[settings] requestPermission gagal', error)
    }
    if (permission !== 'granted') {
      await save({ notificationsEnabled: false })
      return 'denied'
    }
    await save({ notificationsEnabled: true })
    return 'ok'
  }

  /** Dipanggil saat Pengaturan dibuka / app resume: izin dicabut di OS -> setting kembali OFF. */
  async function syncWithPermission(): Promise<void> {
    if (!settings.value.notificationsEnabled) return
    if (!notificationService.isSupported()) {
      await save({ notificationsEnabled: false })
      return
    }
    try {
      if ((await notificationService.checkPermission()) !== 'granted') {
        await save({ notificationsEnabled: false })
      }
    } catch (error) {
      console.warn('[settings] checkPermission gagal', error)
    }
  }

  function reset(): void {
    // Tema per perangkat: tetap dipertahankan saat logout.
    settings.value = { ...DEFAULT_SETTINGS, theme: settings.value.theme }
    loaded.value = false
  }

  return { settings, loaded, load, save, setNotificationsEnabled, syncWithPermission, reset }
})
