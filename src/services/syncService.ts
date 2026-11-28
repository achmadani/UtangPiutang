import type { Unsubscribe } from '../types'
import { notImplemented } from '../utils/notImplemented'

/** Status jaringan & antrean tulis Firestore. */
export interface SyncService {
  /** @capacitor/network (native) / navigator.onLine (web). Dipanggil segera dengan nilai saat ini. */
  watchOnline(callback: (online: boolean) => void): Unsubscribe
  isOnline(): Promise<boolean>
  /** waitForPendingWrites(db) dengan batas waktu. true = semua tulis terkonfirmasi server. */
  waitForPendingWrites(timeoutMs: number): Promise<boolean>
  /** terminate(db) + clearIndexedDbPersistence(db). Setelah ini app WAJIB reload. */
  clearLocalCache(): Promise<void>
}

export const syncService: SyncService = {
  watchOnline: (callback) => notImplemented('syncService.watchOnline', callback),
  isOnline: () => notImplemented('syncService.isOnline'),
  waitForPendingWrites: (timeoutMs) => notImplemented('syncService.waitForPendingWrites', timeoutMs),
  clearLocalCache: () => notImplemented('syncService.clearLocalCache'),
}
