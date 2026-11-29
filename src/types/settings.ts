export type ThemeSetting = 'system' | 'light' | 'dark'

/** Disimpan di @capacitor/preferences dengan key SETTINGS_KEY (lokal per perangkat). */
export interface AppSettings {
  version: 1
  notificationsEnabled: boolean
  /** Jam kirim pengingat, 0..23 waktu lokal. Default 8. */
  reminderHour: number
  /** Ambang "mendekati jatuh tempo" di dashboard, 1..30 hari. Default 7. */
  dueSoonDays: number
  /** Tema tampilan, per perangkat. Default 'system'. */
  theme: ThemeSetting
}
