import type { AppSettings } from '../types'
import { notImplemented } from './notImplemented'

export const SETTINGS_KEY = 'settings.v1'

export const DEFAULT_SETTINGS: Readonly<AppSettings> = {
  version: 1,
  notificationsEnabled: false,
  reminderHour: 8,
  dueSoonDays: 7,
}

/**
 * Terima nilai mentah (hasil JSON.parse, bisa rusak/null) -> AppSettings valid.
 * Field tidak valid diganti default; reminderHour integer 0..23; dueSoonDays integer 1..30.
 */
export function normalizeSettings(raw: unknown): AppSettings {
  return notImplemented('normalizeSettings', raw)
}
