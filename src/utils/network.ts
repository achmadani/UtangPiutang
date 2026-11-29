/** true jika browser/WebView melaporkan online (atau navigator tidak tersedia, mis. SSR/test). */
export function isBrowserOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false
}
