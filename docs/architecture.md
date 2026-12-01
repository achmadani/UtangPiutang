# Arsitektur — Catatan Utang Piutang

Dokumen ini adalah **kontrak teknis** untuk Fase 3–8. Jika implementasi butuh menyimpang, ubah dokumen ini dulu (lewat architect), jangan diam-diam.

- Stack: Vue 3.5 + Vite 8 + TS, Tailwind 3.4 (PostCSS + autoprefixer; v4 butuh Chrome 111+), vue-router 5 (hash history), Pinia 4, Vitest 5 (jsdom), Capacitor 8.6, Firebase JS SDK (Auth + Firestore), `@capacitor-firebase/authentication`.
- appId / Bundle ID: `id.biz.sinau.utangpiutang`.
- Target WebView: Chrome/Android WebView 80+ dan Safari 14+ (`build.target`/`cssTarget` di `vite.config.ts` + `browserslist` di `package.json`). Alasan: WebView lama di perangkat uji (POCO X3 Pro). Jangan memakai fitur CSS/JS di atas target ini.
- UI Bahasa Indonesia. Nominal = integer Rupiah (`number`, tanpa desimal).
- Istilah: **utang** = saya berutang ke kontak; **piutang** = kontak berutang ke saya. **Sisa** = `amount - paidAmount`.

---

## 1. Struktur folder & tanggung jawab lapisan

```
src/
  types/        Tipe domain murni (tanpa runtime, tanpa import firebase). index.ts = barrel `export type *`.
  utils/        Fungsi MURNI (tanpa Firebase/Capacitor/Vue): perhitungan, validasi, tanggal, CSV, rencana notifikasi.
                Semua wajib unit test (*.test.ts berdampingan). Konstanta batas di limits.ts.
  services/     SATU-SATUNYA tempat import firebase/* dan plugin Capacitor.
                firebase.ts (init, Fase 3), paths.ts (path Firestore), *Service.ts (lihat §6).
                Service tidak mengimpor stores/vue/router. Hanya accountService boleh memanggil service lain.
  stores/       Pinia (setup store). Menyimpan state listener (read model) + status sinkron. Tidak memanggil firebase langsung.
                auth.ts, contacts.ts, transactions.ts, sync.ts, settings.ts.
  composables/  Logika UI yang dipakai ulang: form (useContactForm, useTransactionForm, usePaymentForm),
                useSessionData (start/stop listener sesuai login), useReminderSync, useToast, useConfirm,
                useDeleteTransaction (konfirmasi + hapus + navigasi), useBackHandler (stack handler tombol back
                Android untuk dialog/sheet; handler teratas dipanggil dulu).
  components/   Komponen kecil presentasional. Props in, emits out. Tidak memanggil service.
                ui/ (dasar), shared/ (dipakai >1 modul), contact/, transaction/, payment/, dashboard/, filter/,
                report/ (chart SVG tanpa library, kartu laporan), settings/, layout/.
  views/        Halaman per route. Merangkai store + composable + komponen. Boleh panggil service untuk aksi tulis.
  router/       index.ts (createRouter + guard), routes/*.ts (satu file per modul), meta.d.ts (tipe RouteMeta),
                redirect.ts (validasi redirect login), notificationTap.ts (tap notifikasi -> detail transaksi),
                androidBack.ts (tombol back Android, lihat §2.1).
```

Aturan:
- Firestore path hanya lewat `src/services/paths.ts`. Setiap fungsi service menerima `uid` eksplisit (dari `authStore.uid`), tidak membaca `auth.currentUser` diam-diam (kecuali authService/accountService).
- Mapping `DocumentSnapshot -> domain` di service: `snap.data({ serverTimestamps: 'estimate' })`, `Timestamp.toDate()`, `pending = snap.metadata.hasPendingWrites`. Domain tidak pernah berisi `Timestamp`/`FieldValue`.
- Komponen > ~150 baris template/script: pecah.
- Error ke UI selalu `AppError` (`src/utils/errors.ts`) dengan pesan Bahasa Indonesia; konversi lewat `toAppError()`.

---

## 2. Route & guard

| Path | name | Modul | Meta | Keterangan |
|---|---|---|---|---|
| `/login` | `login` | Fondasi | `guestOnly` | Tombol Google (semua), Apple (iOS saja, sesuai `authService.availableProviders()`). |
| `/` | `dashboard` | C | `requiresAuth` | Ringkasan + daftar jatuh tempo. |
| `/transaksi` | `transactions` | C | `requiresAuth` | Daftar + cari & filter. Filter disinkron ke query: `q, jenis, status, dari, sampai, kontak, urut`. |
| `/transaksi/baru` | `transaction-new` | B | `requiresAuth` | Query opsional `contactId`, `type`. |
| `/transaksi/:id` | `transaction-detail` | B | `requiresAuth` | Detail, daftar pembayaran, tambah/hapus pembayaran, tombol "Lunasi". |
| `/transaksi/:id/ubah` | `transaction-edit` | B | `requiresAuth` | |
| `/kontak` | `contacts` | A | `requiresAuth` | Daftar kontak + saldo per kontak, cari nama. |
| `/kontak/baru` | `contact-new` | A | `requiresAuth` | |
| `/kontak/:id` | `contact-detail` | A | `requiresAuth` | Saldo + riwayat transaksi kontak. |
| `/kontak/:id/ubah` | `contact-edit` | A | `requiresAuth` | |
| `/laporan` | `report` | Laporan | `requiresAuth` | Ringkasan per periode (chart utang/piutang, kontak teratas). Perhitungan murni di `utils/report.ts`, tipe di `types/report.ts`. |
| `/pengaturan` | `settings` | D | `requiresAuth` | Notifikasi on/off, export CSV, logout, hapus semua data (akun Google tidak dihapus). |
| `/:pathMatch(.*)*` | — | Fondasi | — | redirect `/`. |

`src/router/meta.d.ts`:
```ts
import 'vue-router'
declare module 'vue-router' {
  interface RouteMeta { requiresAuth?: boolean; guestOnly?: boolean; title?: string }
}
```

Guard (`router.beforeEach`, di `router/index.ts`):
1. `await authService.ready()` (promise di-cache; hanya menunggu emisi pertama `onAuthStateChanged`, jalan offline).
2. `requiresAuth && !user` → `{ name: 'login', query: { redirect: to.fullPath } }`.
3. `guestOnly && user` → `{ name: 'dashboard' }`.
4. Setelah login sukses: `router.replace(redirect)` hanya jika `redirect` string diawali `/` dan bukan `//`; selain itu ke `dashboard`.
5. Jika `onAuthChange` berubah ke `null` saat di halaman `requiresAuth` → `router.replace({ name: 'login' })`.
6. Route `:id` yang tidak ditemukan di store (setelah status `ready`) → tampilkan EmptyState "Data tidak ditemukan" + tombol kembali (jangan crash).

Tab bawah (BottomNav): Beranda (`dashboard`), Transaksi, Laporan, Kontak, Pengaturan.

### 2.1 Tombol back Android (`router/androidBack.ts`)
`App.addListener('backButton')` (hanya Android), urutan:
1. `runBackHandlers()` (`composables/useBackHandler.ts`): dialog/sheet terbuka menutup diri dulu.
2. `decideBackAction` (fungsi murni, ber-test): `dashboard`/`login` → keluar app; root tab lain → `replace` ke `dashboard`; ada riwayat → `router.back()`; tanpa riwayat (mis. dibuka dari notifikasi) → `replace` ke parent logis (edit → detail, detail/baru → daftar).

---

## 3. Keputusan desain

| # | Keputusan | Alasan singkat |
|---|---|---|
| D1 | `date` & `dueDate` disimpan sebagai **string `'YYYY-MM-DD'`** (tanggal kalender lokal). `dueDate` = `null` jika tidak ada. | Tanggal utang adalah tanggal kalender, bukan instan waktu. Timestamp menyebabkan geser hari antar zona waktu (WIB/WITA/WIT, perjalanan). String ISO bisa dibandingkan leksikografis → query/filter rentang & validasi `dueDate >= date` di rules tetap jalan. |
| D2 | `createdAt`/`updatedAt` = `serverTimestamp()` (Timestamp). Payment hanya `createdAt`. | Sesuai kontrak; audit urutan tulis. Di klien dibaca dengan `serverTimestamps: 'estimate'` agar tidak `null` saat offline. |
| D3 | Field tambahan **`paidAmount`** (int ≥ 0) di transaksi, di-update dengan `increment()` dalam `writeBatch` bersama dokumen payment. | Dashboard, saldo kontak, filter status, CSV, notifikasi cukup membaca koleksi `transactions` (tanpa N query subkoleksi). `increment` konvergen walau dua perangkat offline menambah pembayaran bersamaan (set absolut akan kehilangan salah satu). `writeBatch` atomik & jalan offline; `runTransaction` **dilarang** (gagal offline). Rules memverifikasi `paidAmount` naik tepat sebesar `amount` payment baru (create). |
| D4 | `status` **disimpan** (dihitung klien saat tulis) tetapi **UI selalu memakai `deriveStatus(amount, paidAmount)`**. | Disimpan agar data di Firestore/Console tetap lengkap & bisa dipakai query kelak. Bisa tertinggal saat konflik multi-device (status dihitung dari view lokal, `paidAmount` hasil increment server) → rules TIDAK menegakkan konsistensi status (agar tulis offline tidak ditolak & hilang), dan `transactionsStore` memanggil `transactionService.repairStatus` untuk snapshot server (`fromCache=false`, `!pending`) yang tidak konsisten. |
| D5 | **Hapus kontak dilarang** jika masih punya transaksi (lunas pun). UI menampilkan pesan "Hapus atau pindahkan transaksinya dulu". | Mencegah batch besar offline & hilang data tak sengaja. Cascade bisa ditambah nanti. (Menunggu persetujuan user, lihat §14.) |
| D6 | Hapus transaksi = cascade hapus semua payment-nya dan **wajib online**: payments dibaca dengan `getDocsFromServer`; offline (atau baca server gagal `offline`) → `AppError('transaction/payments-not-synced')` "Butuh koneksi internet untuk menghapus transaksi ini". | Cache lokal bisa basi walau tampak lengkap (perangkat lain menambah pembayaran online) → hapus offline meninggalkan payment yatim di server yang tak terjangkau hapus akun (enumerasi lewat transaksi). Revisi Fase 10 (sebelumnya offline diizinkan jika `sumPayments(cache) === paidAmount`). |
| D7 | Pembayaran **immutable** (tidak ada edit). Koreksi = hapus + tambah. | Menyederhanakan konsistensi `paidAmount` & rules. |
| D8 | Bayar **tidak boleh melebihi sisa** dan **tanggal bayar >= tanggal transaksi** (validasi klien **dan** rules). Tombol "Lunasi" = tambah payment sebesar sisa. Edit nominal transaksi tidak boleh < `paidAmount`. | Tidak ada konsep kembalian/kelebihan bayar. Rules menegakkan `paidAmount <= amount` (revisi Fase 10): pada konflik multi-device (dua pelunasan offline) batch yang sampai kedua ditolak, SDK me-rollback cache lokal, user mendapat toast `reportWriteError`. Kehilangan tulis itu disengaja: lebih baik daripada sisa negatif. Klien tetap memvalidasi sama persis sehingga penolakan hanya terjadi saat konflik. |
| D9 | Semua transaksi user di-load dengan satu listener; **filter & pencarian in-memory** (`utils/filter.ts`). | Data personal kecil (ratusan–ribuan dokumen); bekerja penuh offline; tidak perlu composite index; pencarian nama kontak (join) mudah. |
| D10 | Tanpa dokumen `users/{uid}` (rules menolak). Pengaturan lokal di Preferences. | Tidak dibutuhkan; mengurangi permukaan data. |
| D11 | Logout menghapus cache Firestore lokal (`clearIndexedDbPersistence`) lalu reload. | Mencegah data user A terlihat oleh user B di perangkat yang sama. Data kembali dari server setelah login. |
| D12 | Write API: service mengembalikan `WriteHandle { id, committed }` secara **sinkron** (setelah tulis lokal). | Promise commit Firestore baru resolve saat server ack → kalau di-await, UI menggantung saat offline. |

Batas nilai (sama persis di `src/utils/limits.ts` dan `firestore.rules`): amount 1..1.000.000.000.000; name 1..100 (trim); phone 0..30 `[0-9+() -]`; note 0..500; `contactId` 1..128.

---

## 4. Model data Firestore

```
users/{uid}                                  (tidak dipakai, rules: deny)
  contacts/{contactId}
    name: string, phone: string (''), note: string (''), createdAt: ts, updatedAt: ts
  transactions/{txId}
    contactId: string, type: 'utang'|'piutang', amount: int, paidAmount: int,
    date: 'YYYY-MM-DD', dueDate: 'YYYY-MM-DD'|null, note: string (''),
    status: 'belum_lunas'|'lunas_sebagian'|'lunas', createdAt: ts, updatedAt: ts
    payments/{paymentId}
      amount: int, date: 'YYYY-MM-DD', note: string (''), createdAt: ts
```

- Semua field selalu ada (whitelist + hasAll di rules). Opsional = `''` (teks) atau `null` (`dueDate`).
- ID dokumen dibuat klien: `doc(collection(db, paths.contacts(uid))).id`.
- Query: `contacts orderBy name`, `transactions orderBy date desc`, `payments orderBy date asc` → semua single-field, tidak perlu `firestore.indexes.json`.

Pola tulis (wajib):

| Operasi | Tulis |
|---|---|
| Buat transaksi | `setDoc` dengan `paidAmount: 0, status: 'belum_lunas'`. Kontak harus sudah ada (rules `exists`). |
| Edit transaksi | `updateDoc` hanya field berubah + `status` + `updatedAt`. **Tidak** menulis `paidAmount`; **tidak** `setDoc` penuh. |
| Tambah payment | `writeBatch`: `set payment` + `update tx {paidAmount: increment(+a), status, updatedAt}` |
| Hapus payment | `writeBatch`: `delete payment` + `update tx {paidAmount: increment(-a), status, updatedAt}`. Rules: payment **harus masih ada** (`resource != null`), jadi hapus ganda dari dua perangkat ditolak dan seluruh batch (termasuk `increment(-a)`) batal. |
| Hapus transaksi | Ref = `[...payments, tx]`, di-chunk `BATCH_LIMIT`: **payments dulu, `delete tx` di batch TERAKHIR** (≤ 449 payments → satu batch atomik). Alasan: jika batch tengah gagal, transaksi masih ada sehingga hapus bisa diulang; urutan sebaliknya meninggalkan payment yatim yang tak terjangkau (tidak ada `collectionGroup`). Rules delete payment tidak butuh parent ada. |

---

## 5. Alur auth

### 5.1 Inisialisasi (Fase 3, `src/services/firebase.ts` — sudah diimplementasi)
Inisialisasi **lazy** (tanpa efek samping saat import) agar build/test tidak crash bila `.env` kosong:
```ts
export function getFirebaseApp(): FirebaseApp      // initializeApp(config dari VITE_FIREBASE_*)
export function getFirebaseAuth(): Auth
  // native: initializeAuth(app, { persistence: indexedDBLocalPersistence })  — tanpa popupRedirectResolver
  // web:    initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  //                               popupRedirectResolver: browserPopupRedirectResolver })
export function getDb(): Firestore
  // initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })
export function isFirebaseConfigured(): boolean
export function missingFirebaseConfig(): string[]
```
- Key wajib: `VITE_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_APP_ID` (storageBucket & messagingSenderId opsional). Kosong → getter melempar `AppError('config/firebase-missing')` + `console.error` berisi key yang kurang.
- Service memanggil `getFirebaseAuth()`/`getDb()` di dalam fungsi, **bukan** di top-level modul.
- Multiple-tab manager (bukan single-tab): dev web sering membuka >1 tab; di native hanya satu WebView sehingga tidak ada beda perilaku.
- `capacitor.config.ts`: `plugins.FirebaseAuthentication = { skipNativeAuth: true, providers: ['google.com', 'apple.com'] }`.
- Konfigurasi web di `.env` (gitignored) + `.env.example` (di-commit, nilai kosong). `google-services.json` & `GoogleService-Info.plist` tetap dibutuhkan native dan **tidak di-commit**.
- `main.ts`: `await authService.ready()` sebelum `app.mount()` (hindari kedip halaman login).

### 5.2 Android — Google
1. `FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true })`.
2. `GoogleAuthProvider.credential(result.credential.idToken, result.credential.accessToken)`.
3. `signInWithCredential(auth, credential)` → sesi JS (dipakai Firestore).
4. Dibatalkan user → `AppError('auth/cancelled')` (tanpa toast error, cukup diam).

### 5.3 iOS — Google & Apple
- Google: sama seperti Android.
- Apple: `FirebaseAuthentication.signInWithApple({ skipNativeAuth: true })` → `new OAuthProvider('apple.com').credential({ idToken: cred.idToken, rawNonce: cred.nonce })` → `signInWithCredential`.
- Nama Apple hanya dikirim saat login pertama; `displayName` boleh `null` (UI pakai email/"Pengguna").
- Guideline App Store 4.8: karena ada Google login di iOS, Sign in with Apple wajib tampil di iOS.

### 5.4 Web (dev)
- `signInWithPopup(auth, new GoogleAuthProvider())`. Apple tidak disediakan di web (provider tidak tersedia → tombol disembunyikan).

### 5.5 Logout (`accountService.logout({ force, beforeSignOut? })`)
1. Jika `!force` dan `syncService.waitForPendingWrites(3000)` = false → `AppError('sync/pending-writes')` → UI konfirmasi "Ada perubahan belum tersinkron dan akan hilang. Tetap keluar?" → panggil ulang `force: true`.
2. `beforeSignOut?.()` — dipanggil **setelah** cek pending, **sebelum** langkah lain. Pemanggil mengisi `() => { contactsStore.reset(); transactionsStore.reset() }` (service tidak boleh mengimpor store). Wajib: listener harus mati sebelum `signOut`, kalau tidak listener menerima `permission-denied` dan memicu `expireSession` ganda.
3. `notificationService.cancelAll()`, `settingsService.clear()` (best-effort: gagal → `console.warn`, lanjut).
4. `authService.signOut()` (JS `signOut` + `FirebaseAuthentication.signOut()`).
5. `syncService.clearLocalCache()` (best-effort) → `window.location.replace('#/login')` + `location.reload()`.

Pemanggil (lapisan composable, bukan service):
- `composables/useLogout.ts` — tombol "Keluar" (SettingsView): konfirmasi "Keluar dari akun?" → `logout({ force: false, beforeSignOut })`; jika `sync/pending-writes` → konfirmasi kedua → `force: true`. Batal di salah satu konfirmasi → tidak ada yang berubah. Error lain → toast.
- `composables/useSessionExpiry.ts` — `expireSession()` dipanggil store saat listener `permission-denied` (§7). Menulis `sessionStorage['logout-notice'] = 'Sesi berakhir, silakan masuk lagi.'` lalu `logout({ force: true, beforeSignOut })`. `LoginView` membaca + menghapus key `logout-notice` saat mount dan menampilkannya.
- Flag modul `sessionEnding` (diekspor dari `useSessionExpiry.ts`): di-set `true` oleh `useLogout` (setelah konfirmasi) dan `expireSession`. Selama `true`, `expireSession()` langsung return (tidak ada logout ganda, tidak ada pesan "Sesi berakhir" pada logout biasa). Di-reset `false` hanya jika logout gagal (sukses → reload).

### 5.6 Hapus data (`accountService.deleteAccount`) — diubah 2026-12-01

> **Perubahan:** project Firebase dipakai bersama aplikasi lain (docs/firebase-shared.md). User Firebase Auth
> **tidak lagi dihapus** — menghapusnya memutus akses user ke data Sehatku dll. Fitur menjadi "Hapus semua data"
> (data Utang Piutang saja) lalu keluar. Step `revoking_apple` & `deleting_user` dihapus; `authService.deleteCurrentUser`
> / `revokeAppleToken` tidak dipanggil. Jika kelak rilis App Store (5.1.1(v) mewajibkan hapus akun), sediakan
> penghapusan akun lewat mekanisme terpusat untuk semua aplikasi, bukan dari satu aplikasi.
> Tabel di bawah = desain awal; baris `revoking_apple`/`deleting_user` tidak berlaku lagi.

Keputusan: **sepenuhnya di klien** (tanpa Cloud Functions/Blaze), wajib online, dengan re-login di awal agar `requires-recent-login` tidak terjadi.

UI: dialog konfirmasi berisi penjelasan + ketik `HAPUS`. Tampilkan progres per `DeleteAccountStep`. Tombol tidak bisa ditutup selama proses.

| Step | Aksi |
|---|---|
| — | `syncService.isOnline()` false → `AppError('offline')`, tidak ada yang dihapus. |
| `reauth` | `authService.reauthenticate()`: native → `signInWithGoogle/Apple({ skipNativeAuth: false })` (sesi **native** dibutuhkan untuk revoke Apple & `deleteUser` native; lihat catatan). Web → `reauthenticateWithPopup`. **Cek `result.user.uid === uid` saat ini**, jika beda → sign-out native, `AppError('auth/user-mismatch')`. Dibatalkan → berhenti, tidak ada yang dihapus. Provider dipilih: `apple.com` jika user punya provider Apple dan platform iOS, selain itu `google.com`. |
| `deleting_data` | Stop listener. `getDocsFromServer(transactions)`; per transaksi `getDocsFromServer(payments)`; batch: payments lalu `delete tx` (chunk `BATCH_LIMIT`, tx di batch **terakhir**, sama dengan hapus transaksi §4). Lalu contacts (chunk). Dokumen `users/{uid}` tidak pernah dibuat (D10) sehingga tidak dihapus. Setiap `batch.commit()` di-await (online). Gagal di tengah → error, user bisa ulang (operasi idempoten). |
| `revoking_apple` | Jika provider `apple.com` dan `appleAuthorizationCode` ada → `authService.revokeAppleToken(code)`. Gagal → coba sekali lagi, lalu lanjut (dicatat `console.warn`; tidak menghalangi penghapusan). |
| `deleting_user` | `authService.deleteCurrentUser()`: native `FirebaseAuthentication.deleteUser()`; web `deleteUser(auth.currentUser)`. Jika tetap `auth/requires-recent-login` → error "Silakan ulangi", kembali ke step `reauth`. |
| `cleanup` | `notificationService.cancelAll()`, `settingsService.clear()`, `authService.signOut()`, `syncService.clearLocalCache()`, reload ke `#/login` dengan pesan "Akun dan semua data telah dihapus". |

Catatan teknis (terverifikasi dari source plugin & Firebase iOS SDK):
- `FirebaseAuthentication.revokeAccessToken({ token })` di iOS memanggil `Auth.revokeToken(withAuthorizationCode:)`; parameter `token` = `credential.authorizationCode` (hanya ada untuk Apple di iOS).
- `Auth.revokeToken` iOS memakai `_currentUser?` native: jika user native `nil` (karena `skipNativeAuth: true`), **completion tidak pernah dipanggil → promise menggantung**. Karena itu re-login hapus akun memakai `skipNativeAuth: false`. Tetap pasang timeout 15 dtk di `revokeAppleToken`.
- Re-login native dengan provider yang sama menghasilkan uid Firebase yang sama dengan sesi JS; pengecekan uid tetap wajib.
- Harus diuji di perangkat iOS nyata pada Fase 7 (simulator tidak andal untuk Apple Sign-In).

---

## 6. Service (kontrak di `src/services/*.ts`)

| Service | Tanggung jawab | Fase |
|---|---|---|
| `paths.ts` | Path Firestore + validasi segmen. **Sudah final.** | 2 |
| `firebase.ts` | Init app/auth/db (belum ada; dibuat Fase 3). | 3 |
| `authService` | Login Google/Apple, `ready`, `onAuthChange`, signOut, reauth, revoke Apple, delete user. | 3 |
| `syncService` | Online status (`navigator.onLine` + event `online`/`offline`, lihat §7), `waitForPendingWrites`, `clearLocalCache`. | 4 |
| `contactService` | `listen` (Fase 4) ; `create/update/remove` (Fase 5-A). | 4 / 5 |
| `transactionService` | `listen`, `repairStatus` (Fase 4) ; `create/update/remove` (Fase 5-B). | 4 / 5 |
| `paymentService` | `listen/add/remove` (batch + increment). | 5-B |
| `settingsService` | Preferences `settings.v1`. | 5-D |
| `notificationService` | Local notifications sync/cancel/tap. | 5-D |
| `exportService` | Tulis & bagikan CSV. | 5-D |
| `accountService` | Orkestrasi logout & hapus akun. | 5-D |

Paket terpasang Fase 3: `firebase@^12` (peer `@capacitor-firebase/authentication@8` = `firebase ^12.6.0`; **jangan naik ke firebase 13** sebelum plugin mendukung), `@capacitor-firebase/authentication@^8.6`, `@capacitor/local-notifications@^8.3` (butuh ≥8.3 untuk `isExactNotification`), `@capacitor/preferences@^8`.
Dipasang oleh fase yang memakainya (major 8): `@capacitor/app` (Fase 4/5-D, resume), `@capacitor/filesystem` + `@capacitor/share` (5-D, export). Setelah install: `npx cap sync`.

---

## 7. Offline & sinkronisasi

- Cache: `persistentLocalCache` (IndexedDB). Login pertama butuh internet; setelah itu app berjalan penuh offline (sesi Auth tersimpan di IndexedDB, `ready()` resolve offline).
- Reinstall / HP baru: cache kosong → login → listener mengambil data dari server. Tidak ada langkah khusus.
- Listener: `onSnapshot(q, { includeMetadataChanges: true }, next, error)`. Store menyimpan:
  `status: 'idle'|'loading'|'ready'|'error'`, `items`, `fromCache`, `hasPendingWrites`, `error: AppError|null`.
  - `status` jadi `ready` pada snapshot pertama (meski `fromCache`).
  - Item ber-`pending: true` diberi indikator kecil "belum tersinkron" (ikon jam).
  - Banner global (`syncStore`): offline → "Mode offline — perubahan akan disinkron saat online"; online + ada pending → "Menyinkronkan…".
- Status online: `syncService.watchOnline/isOnline` memakai `navigator.onLine` + event `window` `online`/`offline` (cukup andal di WebView Android & WKWebView). `@capacitor/network` **tidak** dipakai. Keterbatasan: `navigator.onLine` hanya mengecek ada koneksi jaringan, bukan internet (Wi-Fi tanpa internet / captive portal → `true`). Konsekuensi diterima: banner bisa tidak muncul, tulis tetap aman (antre di cache); operasi wajib-online (hapus akun, hapus transaksi online) tetap aman karena `getDocsFromServer` gagal dengan `unavailable` → `AppError('offline')`, sebelum ada yang dihapus.
- Error listener (listener mati setelah error):
  - `permission-denied` → kemungkinan sesi tidak valid → store memanggil `expireSession()` (§5.5) → `accountService.logout({ force: true, beforeSignOut })` dengan pesan "Sesi berakhir, silakan masuk lagi". Diabaikan jika `sessionEnding` sudah `true`.
  - lainnya → `status='error'`, tampilkan tombol "Coba lagi" (subscribe ulang). `unavailable` tidak muncul di listener (SDK otomatis retry).
- Tulis: service memanggil `setDoc/updateDoc/batch.commit()` **tanpa await di UI**; kembalikan `WriteHandle`. View langsung navigasi/tutup form + toast "Tersimpan". `committed.catch(err => syncStore.reportWriteError(toAppError(err)))` → toast "Perubahan ditolak server: {pesan}" (cache lokal otomatis di-rollback SDK).
- Baca sekali (`getDocs`): default (server jika online, fallback cache). Pakai `getDocsFromServer` hanya untuk hapus akun & hapus transaksi (keduanya wajib online).
- Status repair (D4): di `transactionsStore` setelah snapshot `fromCache=false`, untuk setiap tx `!pending && status !== deriveStatus(...)` → `transactionService.repairStatus` (maks sekali per tx per sesi).
- Validasi klien wajib mencerminkan rules: tulis offline yang kemudian ditolak server akan hilang, jadi rules tidak boleh lebih ketat daripada validasi klien.

---

## 8. Fungsi murni wajib unit test (`src/utils/`)

Signature & spesifikasi ada di file masing-masing. Hapus `notImplemented.ts` setelah semua terisi. Test berdampingan: `src/utils/<nama>.test.ts`. Kasus minimum:

**money.ts**
- `isValidAmount`: 1 ✓; 1_000_000_000_000 ✓; 0 ✗; -1 ✗; 1.5 ✗; NaN ✗; Infinity ✗; '100' ✗; MAX+1 ✗.
- `parseAmountInput`: '1.250.000'→1250000; 'Rp 5.000'→5000; ' 7500 '→7500; ''→null; '0'→null; '-500'→null; '12,5'→null; 'abc'→null; '1.000.000.000.001'→null.

**date.ts**
- `isValidDateString`: '2026-11-28' ✓; '2024-02-29' ✓; '2026-02-29' ✗; '2026-13-01' ✗; '2026-1-5' ✗; '' ✗; null ✗.
- `toDateString(new Date(2026, 0, 5, 23, 59))` → '2026-01-05' (lokal, bukan UTC).
- `addDays`: ('2026-01-31', 1)→'2026-02-01'; ('2026-03-01', -1)→'2026-02-28'; ('2024-02-28', 1)→'2024-02-29'; ('2026-12-31', 1)→'2027-01-01'.
- `diffDays`: ('2026-11-28','2026-11-29')→1; sama→0; ('2026-11-28','2026-11-20')→-8; lintas tahun ('2026-12-31','2027-01-01')→1.
- `parseDateString('2026-11-28')` → jam 0 lokal; input tidak valid → throw.
- `formatTanggal('2026-11-28')` → '28 Nov 2026'.

**calc.ts**
- `remaining`: (100000, 0)→100000; (100000, 40000)→60000; (100000, 100000)→0; (100000, 150000)→0 (bayar lebih → tidak negatif).
- `deriveStatus`: paid 0→'belum_lunas'; 1..amount-1→'lunas_sebagian'; =amount→'lunas'; >amount→'lunas'; paid negatif (data rusak)→'belum_lunas'.
- `isActive`: transaksi tanpa pembayaran → true; lunas → false.
- `sumPayments`: []→0; [1000, 2500]→3500.
- `dashboardSummary`: []→semua 0; campuran utang/piutang dengan sebagian lunas → total = jumlah sisa; transaksi lunas tidak dihitung di count aktif; saldoBersih bisa negatif.
- `contactBalance`: kontak tanpa transaksi → 0 & transactionCount 0; hanya transaksi kontak tsb dihitung; transactionCount termasuk yang lunas.
- `contactBalances`: hasil sama dengan memanggil `contactBalance` per kontak.
- `contactHasTransactions`: true/false; kontak lain tidak memengaruhi.
- `dueItems` (today '2026-11-28', within 7): due '2026-11-20' → overdue (-8); '2026-11-28' → today; '2026-12-05' → soon (7) masuk; '2026-12-06' → tidak masuk; dueDate null → tidak masuk; lunas → tidak masuk; urutan dueDate naik lalu remaining turun.

**validation.ts**
- Kontak: nama kosong/spasi ✗; 101 karakter ✗; phone 'abc' ✗; phone '+62 812-3456' ✓; note 501 ✗.
- Transaksi: amount 0 / negatif / pecahan ✗; type lain ✗; date tidak valid ✗; dueDate < date ✗; dueDate = date ✓; dueDate null ✓; contactId kosong ✗; mode edit amount < paidAmount ✗, = paidAmount ✓.
- Pembayaran: amount 0/negatif ✗; amount > sisa ✗ (pesan memuat nominal sisa); amount = sisa ✓; sisa 0 → ✗ 'Transaksi sudah lunas'; date tidak valid ✗.

**filter.ts**
- `normalizeSearch(' Budi  SANTOSO ')`→'budi santoso'; 'José'→'jose'.
- `filterTransactions`: query cocok nama kontak (case-insensitive) & note; type; status 'aktif' memakai deriveStatus (abaikan `tx.status` tersimpan yang basi); dateFrom/dateTo inklusif; dateFrom > dateTo → []; contactId; input tidak dimutasi.
- `sortTransactions`: tiap mode; `due_asc` null di akhir; tie-break id stabil.

**csv.ts**
- `escapeCsvField`: 'Budi'→'Budi'; 'a;b'→'"a;b"'; 'kata "x"'→'"kata ""x"""'; baris baru dibungkus; '=SUM(A1)'→"'=SUM(A1)"; '+62812'→"'+62812"; '-'→"'-".
- `buildTransactionsCsv`: diawali BOM; header sesuai urutan; CRLF; angka tanpa pemisah ribuan; dueDate null → sel kosong; kontak hilang → '(kontak terhapus)'; status dari deriveStatus; daftar kosong → BOM + header saja.
- `csvFileName(new Date(2026, 10, 28, 9, 5))` → 'utang-piutang-20261128-0905.csv'.

**reminders.ts**
- `notificationIdFor`: deterministik (dua panggilan sama); 'h' = 'h_minus_1' + 1; selalu 1..2_000_000_000 (uji 1000 id acak); id berbeda menghasilkan nilai berbeda untuk sampel kecil.
- `buildReminderPlan` (now = 2026-11-28 10:00, jam 8): due '2026-11-30' → 2 spec (29 & 30 jam 08:00); due '2026-11-29' → H-1 (28 08:00) sudah lewat → hanya H; due hari ini → kosong (08:00 sudah lewat); lunas/tanpa dueDate → kosong; notificationsEnabled false → []; > 60 kandidat → 60 terdekat; teks judul/isi sesuai.

**settings.ts** — `normalizeSettings`: null/'x'/{} → DEFAULT_SETTINGS; reminderHour 25 → 8; dueSoonDays 0 → 7; nilai valid dipertahankan.

**errors.ts** — `toAppError`: setiap baris pemetaan di JSDoc; AppError dikembalikan apa adanya; pesan Bahasa Indonesia tidak kosong.

---

## 9. Export CSV

- Isi: satu baris per transaksi (semua transaksi user, bukan hanya hasil filter). Kolom berurutan:
  `ID Transaksi; Nama Kontak; No. HP; Jenis; Tanggal; Jatuh Tempo; Jumlah; Terbayar; Sisa; Status; Catatan`
- Pemisah **`;`** (Excel locale Indonesia memakai koma sebagai desimal sehingga list separator = titik koma).
- Encoding **UTF-8 dengan BOM** (`﻿`) agar Excel mengenali UTF-8; akhir baris **CRLF**.
- Angka: integer polos tanpa pemisah ribuan & tanpa 'Rp' (Excel membaca sebagai angka). Tanggal `YYYY-MM-DD`.
- Teks di-escape (`escapeCsvField`): kutip ganda RFC 4180 + prefix `'` untuk sel diawali `= + - @ TAB CR` (cegah formula injection). Konsekuensi: nomor `+62…` tampil dengan apostrof; nomor `08…` bisa kehilangan nol depan di Excel (diterima).
- Nama file: `utang-piutang-YYYYMMDD-HHmm.csv`. Native: `Filesystem.writeFile` ke `Directory.Cache` → `Share.share({ files: [uri] })`. Web: Blob download.
- Riwayat pembayaran per cicilan tidak diekspor di v1 (Terbayar/Sisa sudah ada).

---

## 10. Notifikasi pengingat

- Plugin `@capacitor/local-notifications`. Pengaturan `notificationsEnabled`, `reminderHour` (default 8), `dueSoonDays` (default 7) di Preferences key `settings.v1` (lokal per perangkat).
- Default **off**. Saat user menyalakan toggle: `requestPermission()`; selain `granted` → toggle kembali off + pesan cara mengaktifkan di Pengaturan HP.
- Dua pengingat per transaksi aktif ber-`dueDate`: **H-1** dan **hari H**, pukul `reminderHour:00` waktu lokal.
- ID deterministik: `notificationIdFor(txId, kind)` (FNV-1a 32-bit, lihat `utils/reminders.ts`). `extra = { source: 'due-reminder', transactionId, kind }`.
- Strategi: **rekonsiliasi penuh, bukan patch per event.** `useReminderSync` menghitung `buildReminderPlan(transactions, contactsById, settings, new Date())` lalu `notificationService.sync(plan)` (cancel semua milik kita → schedule ulang). Dipicu oleh:
  - perubahan `transactionsStore.items` / `contactsStore.items` (debounce 2 dtk, hanya setelah status `ready`) → otomatis menangani tambah, edit dueDate/nominal, lunas, hapus;
  - perubahan settings;
  - `App.addListener('resume')` (pergantian hari, permission diubah di OS);
  - login di HP baru / reinstall: listener terisi dari server → sync berjalan. Jika Preferences ikut dipulihkan Android Auto Backup tetapi permission belum ada → `sync` hanya cancel, dan toggle ditampilkan off (`checkPermission` saat buka Pengaturan; jika tidak granted, simpan `notificationsEnabled=false`).
- Logout / hapus akun → `cancelAll()`.
- Batas: maks 60 terdekat (iOS maksimal 64 pending). Android: channel `due-reminders` (importance 4), izin `POST_NOTIFICATIONS` (Android 13+); tidak memaksa exact alarm (pakai `allowWhileIdle: true`, selisih beberapa menit diterima).
- **Wajib** setiap notifikasi dikirim dengan `isExactNotification: false` (plugin ≥8.3 default `true` → di Android 12+ membuka layar sistem "Alarm & pengingat" saat `schedule`). `SCHEDULE_EXACT_ALARM` dihapus dari manifest (`tools:node="remove"`).
- Ikon status bar: `res/drawable/ic_stat_notify.xml` (placeholder monokrom), warna `#0F766E` (`capacitor.config.ts`).
- Tap notifikasi → `router.push({ name: 'transaction-detail', params: { id } })`.

---

## 11. Rencana fase & pembagian modul

**Fase 3 — Firebase & auth:** install paket (§6), `firebase.ts`, `.env.example`, konfigurasi native, `authService`, `LoginView`. Butuh checklist Console (§13).

**Fase 4 — Fondasi (satu developer, sebelum paralel):**
- Implementasi + test semua `src/utils/*` (§8), `errors.ts`.
- `syncService`; `contactService.listen`; `transactionService.listen` + `repairStatus`.
- Stores: `auth`, `sync`, `contacts` (items, `byId` Map, status), `transactions` (items, status, repair), `settings` (state + `load/save` memanggil settingsService — boleh stub `DEFAULT_SETTINGS` sampai Fase 5-D).
- `router/index.ts` (guard) + `meta.d.ts` + **semua** file `router/routes/{dashboard,transactionList,transactions,contacts,settings}.ts` berisi route dengan view placeholder.
- `App.vue` layout: header, banner sinkron, bottom nav (Beranda, Transaksi, Kontak, Pengaturan), toast host; memanggil `useSessionData()` dan `useReminderSync()` (file composable dibuat sebagai no-op, diisi Modul D).
- Komponen bersama: `components/ui/*` (AppButton, AppInput, AmountInput, DateInput, SelectInput, ConfirmDialog, EmptyState, Toast), `components/shared/{TransactionListItem,StatusBadge,TypeBadge,MoneyText,PendingDot}.vue`, `composables/{useToast,useConfirm,useLogout,useSessionExpiry}.ts`.
- Tambahan bersama (wajib ada sebelum Fase 5 agar modul A–C tidak membuat versi sendiri):
  - `components/shared/ListState.vue` — props `status: ListStatus`, `error: AppError|null`, `notFound?: boolean`; emits `retry`. Menampilkan: `loading` → indikator memuat; `error` → pesan + tombol "Coba lagi" (emit `retry` → `store.retry()`); `notFound` → EmptyState "Data tidak ditemukan" + tombol kembali (§2.6); `ready` → slot default. Semua view list/detail A–C memakainya.
  - `components/ui/FabButton.vue` — tombol tambah melayang (props `label` untuk aria-label; emits `click`), posisi di atas BottomNav + safe-area.
  - Header actions: `AppHeader.vue` menyediakan `<div id="header-actions">` di sisi kanan; view menaruh aksi (Ubah/Hapus) lewat `<Teleport to="#header-actions">`. Judul default dari `route.meta.title`; judul dinamis (mis. nama kontak) lewat `useHeaderTitle(() => string)` (`src/composables/useHeaderTitle.ts`), kembali ke `meta.title` saat view dilepas. App.vue/AppHeader tidak diubah selama Fase 5.

**Fase 5 — paralel (tidak ada file bersama; jangan sentuh file Fase 4 — butuh perubahan → catat untuk integrator):**

| Modul | Boleh mengubah/membuat |
|---|---|
| A. Kontak | `services/contactService.ts` (create/update/remove), `router/routes/contacts.ts`, `views/contacts/*`, `components/contact/*`, `composables/useContactForm.ts` |
| B. Transaksi & Pembayaran | `services/transactionService.ts` (create/update/remove), `services/paymentService.ts`, `router/routes/transactions.ts`, `views/transactions/{TransactionFormView,TransactionDetailView}.vue`, `components/transaction/*`, `components/payment/*`, `composables/{useTransactionForm,usePaymentForm,usePayments}.ts` |
| C. Dashboard & Cari/Filter | `router/routes/{dashboard,transactionList}.ts`, `views/DashboardView.vue`, `views/transactions/TransactionListView.vue`, `components/dashboard/*`, `components/filter/*`, `composables/useTransactionFilter.ts` (sinkron query URL) |
| D. Pengaturan, Notifikasi, Export, Akun | `services/{settingsService,notificationService,exportService,accountService}.ts`, `stores/settings.ts`, `router/routes/settings.ts`, `views/SettingsView.vue`, `components/settings/*`, `composables/{useReminderSync,useDeleteAccount}.ts` |

**Fase 6+ (saran):** integrasi & polish UI, konfigurasi native notifikasi/share, uji perangkat (Android + iOS nyata, termasuk offline & hapus akun Apple), deploy rules, rilis.

---

## 12. Keamanan & review checklist

- Rules: hanya `request.auth.uid == uid`; whitelist key; tipe & rentang; `createdAt` immutable; deny default. Deploy rules **sebelum** build rilis.
- Transaksi: `0 <= paidAmount <= amount` (D8). Create payment: `date >= transaksi.date` dan `paidAmount` setelah batch = sebelum + `amount`.
- Delete payment: `isOwner(uid) && resource != null` (tanpa get/getAfter, aman untuk batch hapus massal). Menolak hapus ganda sehingga `paidAmount` tidak berkurang dua kali.
- Test rules (emulator, project `demo-utangpiutang`, tidak menyentuh project nyata): `tests/rules/*.test.ts`, config `vitest.rules.config.ts`, port emulator 8180 (`firebase.json`). Jalankan:
  ```sh
  source ~/.nvm/nvm.sh && nvm use 22
  export JAVA_HOME=$HOME/Library/Java/JavaVirtualMachines/jbr-21.0.11/Contents/Home   # Java 21
  npm run test:rules   # butuh firebase CLI (firebase-tools) di PATH
  ```
  `npm test` tidak menjalankan test ini (`--exclude 'tests/rules/**'`). Seed data memakai REST emulator `Authorization: Bearer owner` (melewati rules). Setiap perubahan `firestore.rules` wajib lulus `npm run test:rules` sebelum deploy.
- Tidak ada query di luar `users/{uid}`; tidak ada `collectionGroup`.
- Tidak menyimpan token/kredensial di Preferences/localStorage.
- Logout menghapus cache lokal (D11). Android: `android:allowBackup="false"` + `dataExtractionRules` (`res/xml/data_extraction_rules.xml`, exclude semua domain untuk cloud-backup **dan** device-transfer — di Android 12+ `allowBackup=false` saja tidak mematikan transfer antar-perangkat).
- File rahasia tidak di-commit: `google-services.json`, `GoogleService-Info.plist`, keystore, `.env`, `*.p8`.

---

## 13. Checklist yang harus dilakukan user (Console/akun)

Versi rinci & berurutan: **`docs/firebase-setup.md`** (sumber utama; ringkasan di bawah). `.firebaserc` tidak dipakai/di-commit — deploy memakai `--project <id>`.

Firebase Console:
1. Buat project; tambah app Android `id.biz.sinau.utangpiutang` dan iOS `id.biz.sinau.utangpiutang`; tambah Web app (untuk config JS & dev).
2. Authentication → Sign-in method: aktifkan **Google** dan **Apple**.
3. Android: daftarkan SHA-1 & SHA-256 dari keystore debug, keystore release, dan (jika Play App Signing) sertifikat app signing dari Play Console. Unduh `google-services.json` → `android/app/` (jangan commit).
4. iOS: unduh `GoogleService-Info.plist` → tambahkan ke target App di Xcode (jangan commit). Tambahkan `REVERSED_CLIENT_ID` sebagai URL Scheme.
5. Firestore: buat database (mode production, lokasi mis. `asia-southeast2` Jakarta — permanen, pilih hati-hati). Deploy rules: `firebase deploy --only firestore:rules` (butuh `firebase login` & `firebase use <project>` lokal; `.firebaserc` tidak di-commit atau commit tanpa data sensitif — putuskan).
6. Authentication → Settings → Authorized domains: pastikan `localhost` ada (web dev).

Apple Developer:
1. Identifier `id.biz.sinau.utangpiutang` → aktifkan capability **Sign in with Apple**; di Xcode tambahkan capability yang sama.
2. Untuk revoke token: buat **Key** dengan Sign in with Apple, catat Key ID, Team ID, unduh `.p8` (simpan aman, jangan commit) → isi di Firebase Console → Apple provider → OAuth code flow configuration (Services ID, Team ID, Key ID, private key). Tanpa ini `revokeAccessToken` gagal.
3. Push Notifications **tidak** diperlukan (notifikasi lokal).

Google Play / App Store:
- Isi formulir Data Safety / App Privacy (data: email, nama, data keuangan yang diinput user; disimpan di Firebase; dapat dihapus di aplikasi).
- Sediakan URL kebijakan privasi & instruksi hapus akun (Play mewajibkan juga tautan web untuk permintaan hapus akun).

---

## 14. Keputusan terbuka (menunggu persetujuan user)

1. D5 — hapus kontak dilarang selama masih ada transaksi (alternatif: cascade dengan konfirmasi).
2. Notifikasi default **off** dan pengaturan lokal per perangkat (tidak ikut pindah ke HP baru).
3. Hapus akun sepenuhnya di klien, wajib online; revoke Apple gagal tidak menghalangi penghapusan.
4. Logout menghapus cache lokal; perubahan offline yang belum tersinkron hilang jika user memaksa keluar.
5. `android:allowBackup="false"` untuk mencegah pemulihan cache ke perangkat lain.
6. Export CSV hanya transaksi (tanpa rincian cicilan) di v1.
7. Lokasi Firestore (permanen) — saran `asia-southeast2`.

Status: butir 1–7 **disetujui user** (Fase 3).

## 15. Perubahan setelah Fase 3 (disetujui user)
- **Sign in with Apple dinonaktifkan sementara** (Apple Developer Program berbayar belum ada). `providers: ['google.com']` di `capacitor.config.ts`, entitlement `applesignin` dikomentari di `ios/App/App/App.entitlements`. Kode Apple di service tetap mengikuti kontrak tetapi tombol Apple disembunyikan lewat flag `APPLE_SIGN_IN_ENABLED = false` di **`src/config/features.ts`** (satu-satunya tempat flag fitur). Flag diterapkan di `authService.availableProviders()` (Apple hanya muncul jika `platform()==='ios' && APPLE_SIGN_IN_ENABLED`), sehingga UI cukup membaca `availableProviders()`. Pengecualian layering: `src/config/` boleh diimpor dari lapisan mana pun (konstanta murni, tanpa runtime). Aktifkan kembali sebelum rilis App Store (Guideline 4.8).
- Project Firebase memakai project existing; OAuth consent screen existing.
- **Fase 6–10:** Tailwind diturunkan ke 3.4 + build target chrome80/safari14 (WebView lama); tombol Hapus transaksi tambahan (`useDeleteTransaction`); tombol back Android (§2.1); fitur Laporan (`/laporan`, tab baru); default jenis transaksi baru `piutang`; rules `paidAmount <= amount` + tanggal payment (D8); hapus transaksi wajib online (D6); iOS `PrivacyInfo.xcprivacy` (UserDefaults CA92.1, FileTimestamp C617.1; data dikumpulkan: email, nama, user ID, info keuangan, kontak — linked, tanpa tracking, App Functionality).
