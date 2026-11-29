import type { Router } from 'vue-router'
import { notificationService } from '../services/notificationService'
import type { Unsubscribe } from '../types'

/**
 * Tap notifikasi pengingat -> detail transaksi. Dipanggil di main.ts SEBELUM menunggu auth,
 * supaya event cold start tidak terlewat. Navigasi menunggu router.isReady() (navigasi awal
 * selesai); guard router sendiri menunggu auth siap dan mengarahkan ke login bila belum masuk.
 */
export function setupNotificationTap(router: Router): Unsubscribe {
  return notificationService.onTap((id) => {
    void router.isReady().then(() => router.push({ name: 'transaction-detail', params: { id } }))
  })
}
