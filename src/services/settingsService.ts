import type { AppSettings } from '../types'
import { notImplemented } from '../utils/notImplemented'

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
  load: () => notImplemented('settingsService.load'),
  save: (settings) => notImplemented('settingsService.save', settings),
  clear: () => notImplemented('settingsService.clear'),
}
