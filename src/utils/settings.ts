import type { AppSettings, ThemeSetting } from '../types'

export const SETTINGS_KEY = 'settings.v1'

export const DEFAULT_SETTINGS: Readonly<AppSettings> = {
  version: 1,
  notificationsEnabled: false,
  reminderHour: 8,
  dueSoonDays: 7,
  theme: 'system',
}

/** Salinan sinkron tema di localStorage (dibaca script anti-flash di index.html). */
export const THEME_STORAGE_KEY = 'theme'
export const THEME_VALUES: readonly ThemeSetting[] = ['system', 'light', 'dark']

export function normalizeTheme(v: unknown): ThemeSetting {
  return THEME_VALUES.includes(v as ThemeSetting) ? (v as ThemeSetting) : 'system'
}

function intInRange(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : fallback
}

/**
 * Terima nilai mentah (hasil JSON.parse, bisa rusak/null) -> AppSettings valid.
 * Field tidak valid diganti default; reminderHour integer 0..23; dueSoonDays integer 1..30.
 */
export function normalizeSettings(raw: unknown): AppSettings {
  const r = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {}
  return {
    version: 1,
    notificationsEnabled:
      typeof r.notificationsEnabled === 'boolean'
        ? r.notificationsEnabled
        : DEFAULT_SETTINGS.notificationsEnabled,
    reminderHour: intInRange(r.reminderHour, 0, 23, DEFAULT_SETTINGS.reminderHour),
    dueSoonDays: intInRange(r.dueSoonDays, 1, 30, DEFAULT_SETTINGS.dueSoonDays),
    theme: normalizeTheme(r.theme),
  }
}
