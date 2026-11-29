import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './style.css'
import App from './App.vue'
import router from './router'
import { authService } from './services/authService'
import { setupAndroidBack } from './router/androidBack'
import { setupNotificationTap } from './router/notificationTap'
import { useAuthStore } from './stores/auth'
import { useSettingsStore } from './stores/settings'

async function bootstrap(): Promise<void> {
  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)
  // Muat tema tersimpan (lokal, tanpa auth) sebelum mount agar tidak berkedip.
  await useSettingsStore(pinia).load()
  // Daftarkan sedini mungkin agar tap notifikasi saat cold start tidak terlewat; navigasi menunggu router siap.
  setupNotificationTap(router)
  setupAndroidBack(router)
  try {
    // Tunggu status auth pertama (jalan offline) agar tidak ada kedip halaman login.
    await authService.ready()
    await useAuthStore(pinia).init()
  } catch (error) {
    // Tetap mount: guard router akan mengarahkan ke login.
    console.error('[boot] inisialisasi auth gagal', error)
  }
  app.use(router)
  app.mount('#app')
}

bootstrap().catch((error) => {
  console.error('[boot] gagal memulai aplikasi', error)
  const root = document.getElementById('app')
  if (root) {
    root.textContent = 'Aplikasi gagal dimulai. Tutup dan buka kembali aplikasi.'
    root.style.cssText = 'padding:24px;font-family:sans-serif;color:#b91c1c'
  }
})
