import { Preferences } from '@capacitor/preferences'
import type { AppSettings } from '../types'
import { DEFAULT_SETTINGS, SETTINGS_KEY, normalizeSettings } from '../utils/settings'

/** @capacitor/preferences, key SETTINGS_KEY, nilai JSON. Lokal per perangkat (tidak ke Firestore). */
export interface SettingsService {
  /** Preferences.get -> JSON.parse (try/catch) -> normalizeSettings. Tidak pernah throw. */
  load(): Promise<AppSettings>
  /** normalizeSettings lalu Preferences.set. */
  save(settings: AppSettings): Promise<void>
  /** Preferences.remove(SETTINGS_KEY). Dipakai saat logout & hapus akun. */
  clear(): Promise<void>
}

export const settingsService: SettingsService = {
  async load() {
    try {
      const { value } = await Preferences.get({ key: SETTINGS_KEY })
      if (value == null) return { ...DEFAULT_SETTINGS }
      return normalizeSettings(JSON.parse(value))
    } catch {
      return { ...DEFAULT_SETTINGS }
    }
  },
  async save(settings) {
    await Preferences.set({ key: SETTINGS_KEY, value: JSON.stringify(normalizeSettings(settings)) })
  },
  async clear() {
    await Preferences.remove({ key: SETTINGS_KEY })
  },
}
