/**
 * Inisialisasi Firebase JS SDK (App, Auth, Firestore). Lihat docs/architecture.md §5.1 & §7.
 *
 * - Inisialisasi LAZY: tidak ada efek samping saat modul diimpor, sehingga `npm run build`
 *   dan unit test tidak crash walau `.env` kosong. Error jelas baru muncul saat runtime
 *   ketika auth/db pertama kali dipakai.
 * - Hanya file di src/services/ yang boleh mengimpor modul ini.
 */
import { Capacitor } from '@capacitor/core'
import { initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app'
import {
  browserLocalPersistence,
  browserPopupRedirectResolver,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth'
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'
import { AppError } from '../utils/errors'

type EnvKey =
  | 'VITE_FIREBASE_API_KEY'
  | 'VITE_FIREBASE_AUTH_DOMAIN'
  | 'VITE_FIREBASE_PROJECT_ID'
  | 'VITE_FIREBASE_STORAGE_BUCKET'
  | 'VITE_FIREBASE_MESSAGING_SENDER_ID'
  | 'VITE_FIREBASE_APP_ID'

/** Wajib terisi. storageBucket & messagingSenderId opsional (Storage/FCM tidak dipakai). */
const REQUIRED_KEYS: readonly EnvKey[] = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
]

function env(key: EnvKey): string {
  return (import.meta.env[key] ?? '').trim()
}

/** Daftar key .env wajib yang masih kosong. Kosong = konfigurasi lengkap. */
export function missingFirebaseConfig(): EnvKey[] {
  return REQUIRED_KEYS.filter((key) => env(key) === '')
}

export function isFirebaseConfigured(): boolean {
  return missingFirebaseConfig().length === 0
}

function readConfig(): FirebaseOptions {
  const missing = missingFirebaseConfig()
  if (missing.length > 0) {
    const detail = `Konfigurasi Firebase belum diisi: ${missing.join(', ')}. Salin .env.example ke .env, isi dari Firebase Console, lalu build ulang (lihat docs/firebase-setup.md).`
    console.error(`[firebase] ${detail}`)
    throw new AppError('config/firebase-missing', 'Aplikasi belum dikonfigurasi. Hubungi pengembang.', {
      cause: new Error(detail),
    })
  }
  const options: FirebaseOptions = {
    apiKey: env('VITE_FIREBASE_API_KEY'),
    authDomain: env('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: env('VITE_FIREBASE_PROJECT_ID'),
    appId: env('VITE_FIREBASE_APP_ID'),
  }
  const storageBucket = env('VITE_FIREBASE_STORAGE_BUCKET')
  const messagingSenderId = env('VITE_FIREBASE_MESSAGING_SENDER_ID')
  if (storageBucket) options.storageBucket = storageBucket
  if (messagingSenderId) options.messagingSenderId = messagingSenderId
  return options
}

let app: FirebaseApp | undefined
let auth: Auth | undefined
let db: Firestore | undefined

export function getFirebaseApp(): FirebaseApp {
  app ??= initializeApp(readConfig())
  return app
}

/**
 * Native (Android/iOS WebView): persistence IndexedDB, TANPA popupRedirectResolver
 * (popup/redirect tidak jalan di WebView; login lewat plugin native + signInWithCredential).
 * Web (dev): IndexedDB (fallback localStorage) + popup resolver untuk signInWithPopup.
 */
export function getFirebaseAuth(): Auth {
  if (!auth) {
    const firebaseApp = getFirebaseApp()
    auth = Capacitor.isNativePlatform()
      ? initializeAuth(firebaseApp, { persistence: indexedDBLocalPersistence })
      : initializeAuth(firebaseApp, {
          persistence: [indexedDBLocalPersistence, browserLocalPersistence],
          popupRedirectResolver: browserPopupRedirectResolver,
        })
  }
  return auth
}

/**
 * Firestore dengan cache persisten IndexedDB (offline penuh).
 * Multiple-tab manager: aman untuk beberapa tab saat dev web; di native hanya ada satu WebView.
 * Setelah `syncService.clearLocalCache()` (terminate + clear) instance ini tidak boleh dipakai lagi;
 * aplikasi wajib reload (D11).
 */
export function getDb(): Firestore {
  db ??= initializeFirestore(getFirebaseApp(), {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
  return db
}
