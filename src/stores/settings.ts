import { defineStore } from 'pinia'
import { ref } from 'vue'
import { settingsService } from '../services/settingsService'
import type { AppSettings } from '../types'
import { DEFAULT_SETTINGS } from '../utils/settings'

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<AppSettings>({ ...DEFAULT_SETTINGS })
  const loaded = ref(false)

  /** Fase 5-D mengisi settingsService; sampai itu, gagal memuat = DEFAULT_SETTINGS. */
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

  function reset(): void {
    settings.value = { ...DEFAULT_SETTINGS }
    loaded.value = false
  }

  return { settings, loaded, load, save, reset }
})
