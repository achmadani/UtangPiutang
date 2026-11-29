import { useRouter, type RouteLocationRaw } from 'vue-router'

/**
 * Kembali ke halaman sebelumnya; jika tidak ada riwayat (mis. dibuka dari notifikasi / deep link)
 * ganti ke `fallback`.
 */
export function useSafeBack(fallback: RouteLocationRaw | (() => RouteLocationRaw)): () => void {
  const router = useRouter()
  return () => {
    if (window.history.state?.back) router.back()
    else void router.replace(typeof fallback === 'function' ? fallback() : fallback)
  }
}
