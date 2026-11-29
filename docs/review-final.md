# Review Akhir (Fase 10) — Keamanan & Kualitas sebelum Rilis

Tanggal: 2026-11-29. Basis: commit `f2ccccf` + perubahan belum di-commit (`git status`).

## Verifikasi

| Perintah | Hasil |
|---|---|
| `npm run build` | Lulus. Peringatan chunk `index-*.js` 808,8 kB (gzip 251 kB). |
| `npm test` | 36 file, 320 test lulus. |
| `npm run test:rules` (JDK jbr-21) | 25 test lulus. |
| `npm audit --omit=dev` | 5 high, semuanya dari `@grpc/grpc-js <1.13.6` (transitif `firebase` → `@firebase/firestore`). Transport gRPC hanya dipakai di Node, tidak ter-bundle ke WebView → tidak berdampak ke aplikasi. |

Sudah benar (tidak perlu diubah): `git ls-files` bersih dari `google-services.json`, `GoogleService-Info.plist`, `.env`, keystore (semua ter-ignore, dicek `git check-ignore`); `.env.example` kosong; Info.plist hanya berisi REVERSED_CLIENT_ID (publik); `allowBackup=false` + `data_extraction_rules` exclude semua domain; tanpa cleartext/`server.url`; `SCHEDULE_EXACT_ALARM` dihapus; targetSdk 36; rules: isolasi `request.auth.uid == uid`, whitelist field (`hasExactKeys`), batas panjang/nominal, default deny; redirect login aman (`src/router/redirect.ts`); CSV injection ditangani (`src/utils/csv.ts:28-33`); kanal notifikasi Android `VISIBILITY_PRIVATE`; hapus akun mencakup transactions+payments+contacts, logout membersihkan notifikasi, settings, cache IndexedDB; ikon tombol & chart punya `aria-*`.

---

## Status perbaikan (update Fase 10)

- Selesai oleh architect: **A2, A3, A4, A5, A6, C22, C23 (path pribadi di docs)**. `npm run test:rules` 29/29 lulus; iOS simulator build `BUILD SUCCEEDED`, `PrivacyInfo.xcprivacy` ada di `App.app`.
- Dikerjakan developer (paralel, `src/`/`package.json`): A1, A7, A8, C20, C23 (versi, test template).
- **Wajib developer sebelum deploy rules:** `validatePaymentInput` (`src/utils/validation.ts:79-93`) belum menolak `date < transactionDate` padahal `context.transactionDate` sudah diterima; rules sekarang menolaknya → pembayaran offline bertanggal lebih awal akan diterima lokal lalu ditolak server. Tambah `else if (input.date < context.transactionDate) errors.date = 'Tanggal bayar tidak boleh sebelum tanggal transaksi'` + test, dan `min` = tanggal transaksi di input tanggal `PaymentForm.vue`.
- Sisa: B9–B16 (aksi user), C17–C19, C21, C24.

## A. WAJIB sebelum rilis — bisa dikerjakan agent

1. **[developer]** **[penting] Payment yatim saat hapus transaksi offline** — `src/services/transactionService.ts:153`.
   Offline + `paidAmount` lokal basi (perangkat lain menambah pembayaran online) → hanya dokumen transaksi yang terhapus di server; payment tertinggal di `transactions/{id}/payments` tanpa induk. Tidak terjangkau `deleteAllUserData` (`src/services/accountService.ts:52-66` mengenumerasi transaksi) → data keuangan tersisa setelah "Hapus akun" (Play/Apple mensyaratkan data ikut terhapus).
   Perbaikan: hapus transaksi wajib online — jika `!online` (atau `getDocsFromServer` gagal `offline`) → `throw notSyncedError()`. Ubah D6 di `docs/architecture.md:84` + test `transactionService.test.ts`.

2. **[SELESAI]** **[penting] `paidAmount` tidak dibatasi `amount` di rules** — `firestore.rules:87-88`.
   Dua perangkat offline masing-masing melunasi → `increment` menghasilkan `paidAmount > amount` (sisa negatif, status salah). Perbaikan: tambah `&& d.paidAmount <= d.amount` di `validTransaction`; batch pembayaran kedua ditolak dan di-rollback (sudah dilaporkan `reportWriteError`). Tambah 2 test emulator (create payment melebihi sisa ditolak; update `amount < paidAmount` ditolak).
   Selesai: `firestore.rules` `validTransaction` + test pelunasan berlebih, dua perangkat, edit amount < paidAmount. repairStatus & hapus payment tetap lolos.

3. **[SELESAI]** **[penting] iOS: tidak ada `PrivacyInfo.xcprivacy` app-level** — `ios/App/App/`.
   Hanya Capacitor core yang membawa manifest; `@capacitor/preferences` (UserDefaults) dan `@capacitor/filesystem` (file timestamp) tidak. App Store Connect menolak/memperingatkan (ITMS-91053). Perbaikan: buat `ios/App/App/PrivacyInfo.xcprivacy` dengan `NSPrivacyTracking=false`, `NSPrivacyAccessedAPITypes`: `NSPrivacyAccessedAPICategoryUserDefaults` (CA92.1), `NSPrivacyAccessedAPICategoryFileTimestamp` (C617.1); daftarkan ke target App di `project.pbxproj` (atau user: drag ke Xcode, centang target App).
   Selesai: `ios/App/App/PrivacyInfo.xcprivacy` (+ NSPrivacyCollectedDataTypes: email, nama, user ID, info keuangan lain, kontak; linked, tanpa tracking, App Functionality), terdaftar di Resources target App (`project.pbxproj`).

4. **[SELESAI]** **[minor] `docs/architecture.md` tidak sinkron dengan kode**:
   - `:5` "Tailwind 4" → Tailwind 3.4 + target chrome80/safari14 (alasan WebView lama).
   - `:27` folder components tanpa `report/`; composables tanpa `useBackHandler`, `useDeleteTransaction`; `:29` router tanpa `androidBack.ts`, `notificationTap.ts`.
   - Tabel route (`:44-55`) tanpa `/laporan` (`report`), tanpa aturan tombol back Android.
   - D6 (`:84`) sesuaikan dengan temuan A1.

5. **[SELESAI]** **[minor] Nama keystore tidak konsisten**: `docs/release.md:17,29,65,91` memakai `release.jks`; `docs/firebase-setup.md:84,89,94,102` dan `android/app/build.gradle:4` memakai `utangpiutang-release.jks`. Seragamkan ke `utangpiutang-release.jks`.

6. **[SELESAI]** **[minor] iOS Info.plist**:
   - `ios/App/App/Info.plist:66-69` `UIRequiredDeviceCapabilities = armv7` → `arm64`.
   - Tambah `ITSAppUsesNonExemptEncryption = false` (hanya HTTPS standar) agar tidak ditanya export compliance tiap upload.
   - `:7-8` `CFBundleDevelopmentRegion en` → `id` (UI sistem berbahasa Indonesia).

7. **[developer]** **[minor] File CSV export tertinggal di cache** — `src/services/exportService.ts:64`. File berisi data keuangan tetap di `Directory.Cache` setelah share/logout. Perbaikan: sebelum menulis file baru hapus `utang-piutang-*.csv` lama (`Filesystem.readdir` + `deleteFile`), dan panggil pembersihan yang sama di `accountService.logout/deleteAccount` (best-effort). Jangan hapus langsung setelah `Share.share` (app penerima bisa masih membaca).

8. **[developer]** **[minor] Fungsi kritis tanpa unit test**: `src/composables/useDeleteTransaction.ts`, `src/services/syncService.ts` (`waitForPendingWrites` timeout, `clearLocalCache`), `src/composables/useLogout.ts`. Tambah test minimal (alur konfirmasi batal/sukses/gagal; timeout → `false`).

## B. WAJIB tetapi butuh aksi user (Console/akun/aset)

9. **[kritis — iOS] Sign in with Apple (Guideline 4.8)** masih nonaktif. Butuh Apple Developer Program berbayar. Ikuti `docs/release.md` §2.2 + `docs/firebase-setup.md` §8 (Services ID, Key `.p8`, Team ID di Firebase), uji hapus akun + revoke Apple di perangkat nyata. Tanpa ini jangan submit ke App Store (Android tidak terdampak).

10. **[SELESAI]** **[penting] Ikon & splash custom profesional**: aset master 1024×1024 (`assets/icon.png` RGB tanpa alpha untuk iOS App Store, `assets/icon-foreground.png` adaptive Android di safe-zone), splash universal 2732×2732 (`assets/splash.png`) + varian portrait dan landscape lengkap Android (`drawable-port-*`, `drawable-land-*`), `ic_stat_notify.xml` vektor monokrom final, favicon SVG/PNG web, serta `ic_launcher_background` `#042F2E`.

11. **[penting] OAuth consent screen Google** (Google Cloud Console > APIs & Services > OAuth consent screen): status harus **In production**, bukan *Testing* (mode Testing hanya mengizinkan test users & sesi kedaluwarsa 7 hari). Isi nama app, email dukungan, URL kebijakan privasi.

12. **[penting] Kebijakan privasi & URL hapus akun** (wajib Play & App Store): halaman web publik berisi data yang dikumpulkan (nama, email, data keuangan, nama & no. HP kontak yang diinput user), penyimpanan di Firebase, cara hapus (Pengaturan > Hapus akun) + cara minta hapus tanpa aplikasi (email).

13. **[penting] Play Console — App content**: Data safety (Personal info: nama, email; Financial info: other; data pihak ketiga yang diinput user: nama & no. HP kontak; dienkripsi saat transit: ya; bisa minta dihapus: ya), **Financial features declaration** (pilih bahwa app hanya pencatat pribadi, bukan penyedia pinjaman), content rating, target audience (18+ disarankan), ads: tidak.

14. **[penting] SHA release + Play App Signing** didaftarkan ke Firebase lalu unduh ulang `google-services.json` (`docs/release.md` §1.5) — tanpa ini login Google gagal di build dari Play.

15. **[penting] Deploy rules final** setelah A2: `npx firebase-tools deploy --only firestore:rules --project <PROJECT_ID>` → `Deploy complete!`. Sebelum deploy, cek di Firebase Console > Firestore bahwa tidak ada transaksi lama dengan `paidAmount > amount` (data uji); dokumen seperti itu tidak bisa diedit/dibayar lagi setelah rules baru — hapus atau koreksi dulu.

16. **[minor] App Store Connect**: App Privacy (sama dengan Data safety), akun uji / catatan reviewer, screenshot iPhone 6.9" & iPad 13" (orientasi iPad landscape diizinkan → screenshot iPad wajib).

## C. Saran (tidak memblokir rilis)

17. **[minor] Proteksi kuota/biaya**: siapa pun dengan akun Google bisa menulis tanpa batas jumlah dokumen ke `users/{uid}` miliknya. Aktifkan **Firebase App Check** (Play Integrity / App Attest) untuk Firestore, budget alert di Google Cloud Billing, dan batasi API key (Google Cloud > Credentials: restriksi API ke Identity Toolkit, Token Service, Firestore).

18. **[minor] Sisa data pasca hapus akun (pertahanan berlapis)**: extension "Delete User Data" (Blaze) atau Cloud Function `onDelete` auth → `recursiveDelete('users/{uid}')` membersihkan payment yatim lama yang tak terjangkau klien.

19. **[minor] Bundle 808 kB** (`dist/assets/index-*.js`): route sudah lazy; sisa didominasi Firebase Auth+Firestore yang memang dibutuhkan saat boot (`authService.ready()`). Di Capacitor aset lokal, jadi dampaknya hanya waktu parse di perangkat lama. Opsi: `build.rolldownOptions.output.codeSplitting`/`manualChunks` memisah `firebase/firestore` dan import dinamis Firestore setelah login; atau cukup naikkan `chunkSizeWarningLimit` dan ukur cold start di POCO X3 Pro.

20. **[developer]** **[minor] `npm audit`**: tambah `"overrides": { "@grpc/grpc-js": "^1.13.6" }` di `package.json` untuk membersihkan laporan (tidak memengaruhi bundle). Jangan `npm audit fix --force`.

21. **[minor] Notifikasi iOS** menampilkan nama kontak + nominal (`src/utils/reminders.ts:65`); di iOS pratinjau lock screen tergantung setelan user. Opsi: body generik ("Ada transaksi jatuh tempo besok") dengan detail setelah dibuka. **[DIPUTUSKAN user: tetap nama & nominal]**

22. **[SELESAI rules; klien → developer, WAJIB sebelum deploy rules]** **[minor] Rules payment**: `date` payment tidak dicek `>= transaksi.date` (`firestore.rules:117-123`); bisa ditambah `d.date >= get(txPath()).data.date`. Hanya memengaruhi data user sendiri.

23. **[SELESAI sebagian: docs; sisanya developer]** **[minor] Kebersihan**: `package.json` `version 0.0.0` (samakan 1.0.0 dengan versionName); test Android template `com/getcapacitor/myapp/*` bisa dihapus; `docs/firebase-setup.md:94` memuat path absolut pribadi (`/Users/<nama>/...`) → ganti `<user>`; `minifyEnabled false` (`android/app/build.gradle:43`) boleh tetap (kode native sedikit).

24. **[minor] File baru belum di-commit**: `tailwind.config.js`, `postcss.config.js`, `src/components/report/`, `src/router/androidBack.ts`, dll. masih untracked — pastikan ikut commit (build bergantung pada `tailwind.config.js`/`postcss.config.js`).
