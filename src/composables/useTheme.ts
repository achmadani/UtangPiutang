import { Capacitor } from '@capacitor/core'
import { onScopeDispose, watch } from 'vue'
import { useSettingsStore } from '../stores/settings'
import type { ThemeSetting } from '../types'

const DARK_QUERY = '(prefers-color-scheme: dark)'
/** Sama dengan bg-teal-700 (header). */
const HEADER_COLOR = '#0F766E'
/** Sama dengan dark:bg-teal-800 / header gelap. */
const HEADER_COLOR_DARK = '#115E59'

type Listener = (e: { matches: boolean }) => void

function getMedia(): MediaQueryList | null {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia(DARK_QUERY)
    : null
}

/** Terapkan class `dark`, color-scheme, dan meta ke dokumen. */
export function applyTheme(isDark: boolean): void {
  const root = document.documentElement
  root.classList.toggle('dark', isDark)
  root.style.colorScheme = isDark ? 'dark' : 'light'
  let meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (!meta) {
    meta = document.createElement('meta')
    meta.name = 'color-scheme'
    document.head.appendChild(meta)
  }
  meta.content = isDark ? 'dark' : 'light'
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (themeColor) themeColor.content = isDark ? HEADER_COLOR_DARK : HEADER_COLOR
}

/** Status bar native; no-op di web / bila plugin gagal. */
async function applyStatusBar(isDark: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar')
    // Header selalu teal gelap -> ikon status bar terang (Style.Dark = teks terang).
    await StatusBar.setStyle({ style: Style.Dark })
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: isDark ? HEADER_COLOR_DARK : HEADER_COLOR })
    }
  } catch (error) {
    console.warn('[theme] status bar gagal diatur', error)
  }
}

/**
 * Sinkronkan tema dengan setting. Panggil sekali di App.vue.
 * 'system' mengikuti prefers-color-scheme dan mendengarkan perubahannya.
 */
export function useTheme(): void {
  const settings = useSettingsStore()
  const media = getMedia()

  let current: ThemeSetting = settings.settings.theme
  const resolve = (): boolean => (current === 'system' ? !!media?.matches : current === 'dark')
  const refresh = (): void => {
    const dark = resolve()
    applyTheme(dark)
    void applyStatusBar(dark)
  }

  const onChange: Listener = () => {
    if (current === 'system') refresh()
  }
  if (media) {
    if (typeof media.addEventListener === 'function') media.addEventListener('change', onChange)
    else if (typeof media.addListener === 'function') media.addListener(onChange) // WebView lama
  }

  watch(
    () => settings.settings.theme,
    (theme) => {
      current = theme
      refresh()
    },
    { immediate: true },
  )

  onScopeDispose(() => {
    if (!media) return
    if (typeof media.removeEventListener === 'function') media.removeEventListener('change', onChange)
    else if (typeof media.removeListener === 'function') media.removeListener(onChange)
  })
}
