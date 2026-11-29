import { clearIndexedDbPersistence, terminate, waitForPendingWrites } from 'firebase/firestore'
import type { Unsubscribe } from '../types'
import { getDb } from './firebase'

/** Status jaringan & antrean tulis Firestore. */
export interface SyncService {
  /** navigator.onLine + event online/offline (cukup andal di WebView). Dipanggil segera dengan nilai saat ini. */
  watchOnline(callback: (online: boolean) => void): Unsubscribe
  isOnline(): Promise<boolean>
  /** waitForPendingWrites(db) dengan batas waktu. true = semua tulis terkonfirmasi server. */
  waitForPendingWrites(timeoutMs: number): Promise<boolean>
  /** terminate(db) + clearIndexedDbPersistence(db). Setelah ini app WAJIB reload. */
  clearLocalCache(): Promise<void>
}

function browserOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false
}

export const syncService: SyncService = {
  watchOnline(callback) {
    const on = () => callback(true)
    const off = () => callback(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    callback(browserOnline())
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  },

  async isOnline() {
    return browserOnline()
  },

  async waitForPendingWrites(timeoutMs) {
    let db
    try {
      db = getDb()
    } catch {
      return true // Firebase tidak aktif: tidak ada tulis tertunda.
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      return await Promise.race([
        waitForPendingWrites(db).then(() => true),
        new Promise<boolean>((resolve) => {
          timer = setTimeout(() => resolve(false), timeoutMs)
        }),
      ])
    } finally {
      if (timer) clearTimeout(timer)
    }
  },

  async clearLocalCache() {
    const db = getDb()
    await terminate(db)
    try {
      await clearIndexedDbPersistence(db)
    } catch (error) {
      // Native/web: jika gagal (mis. tab lain memakai cache) tetap lanjut reload.
      console.warn('[sync] clearIndexedDbPersistence gagal', error)
    }
  },
}
