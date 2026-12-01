# Catatan Utang Piutang

Aplikasi pencatat utang dan piutang pribadi. Pengguna bisa mencatat kontak, transaksi utang/piutang, pembayaran (cicilan), dan pengingat jatuh tempo. Aplikasi tetap berjalan offline; perubahan disinkronkan ke Firebase saat online.

- Stack: Vue 3 + Vite + TypeScript, Pinia, Tailwind CSS 3.4 (PostCSS + autoprefixer), Capacitor 8 (Android & iOS).
- Backend: Firebase Auth (Google) + Cloud Firestore dengan persistent local cache.
- Bundle ID: `id.biz.sinau.utangpiutang`
- Dukungan WebView: Android System WebView / Chrome 80+ (Safari 14+ di iOS). CSS dan JS di-build untuk target tersebut (`build.target`, `build.cssTarget`, `browserslist`); Tailwind v4 sengaja tidak dipakai karena butuh Chrome 111+.

## Prasyarat

- Node.js 22 via nvm: `source ~/.nvm/nvm.sh && nvm use 22`
- JDK 21 untuk Gradle dan emulator Firestore (JDK 25 tidak kompatibel):
  ```bash
  export JAVA_HOME=$(/usr/libexec/java_home -v 21)
  ```
- Android Studio + Android SDK (build Android).
- Xcode 16.3+ (SwiftPM, build iOS).

## Setup

1. Pasang dependensi: `npm install`
2. Salin konfigurasi web Firebase: `cp .env.example .env` lalu isi nilainya.
3. Tambahkan file rahasia yang **tidak** di-commit:
   - `android/app/google-services.json`
   - `ios/App/App/GoogleService-Info.plist`

Panduan lengkap (Firebase Console, Google/Apple provider, SHA, Xcode): `docs/firebase-setup.md`.

## Perintah

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dev server web (Vite) |
| `npm test` | Unit test (Vitest), tanpa test rules |
| `npm run test:rules` | Test Firestore rules di emulator (butuh `JAVA_HOME` JDK 21) |
| `npm run build` | Type-check (vue-tsc) + build production ke `dist/` |
| `npm run cap:sync` | Build lalu `cap sync` ke project native |
| `npx cap open android` | Buka project Android di Android Studio |
| `npx cap open ios` | Buka project iOS di Xcode |
| `npx cap run android` | Jalankan di emulator/perangkat Android |
| `npx cap run ios` | Jalankan di simulator/perangkat iOS |

Setelah mengubah kode web atau `.env`, jalankan `npm run cap:sync` agar native ikut terbarui.

Deploy Firestore rules (rules harus lulus `npm run test:rules` dulu):

```bash
npx firebase-tools deploy --only firestore:rules --project fir-push-d1e1b
```

## Struktur folder

- `src/types/` tipe domain; `src/utils/` fungsi murni (+ unit test).
- `src/services/` satu-satunya tempat yang memanggil Firebase dan plugin Capacitor.
- `src/stores/` Pinia; `src/composables/` logika UI yang dipakai ulang.
- `src/components/`, `src/views/`, `src/router/` UI dan routing.
- `src/config/features.ts` flag fitur.
- `tests/rules/` dan `vitest.rules.config.ts` test Firestore rules.
- `android/`, `ios/` project native Capacitor.
- `docs/` setup Firebase (`firebase-setup.md`), arsitektur (`architecture.md`), rilis (`release.md`).

Detail arsitektur dan aturan data: `docs/architecture.md`.

## Catatan

- **Sign in with Apple dinonaktifkan sementara** (menunggu Apple Developer Program). Yang dinonaktifkan:
  - `APPLE_SIGN_IN_ENABLED = false` di `src/config/features.ts`
  - `providers` di `capacitor.config.ts` hanya `google.com`
  - entitlement `applesignin` dikomentari di `ios/App/App/App.entitlements`

  Wajib diaktifkan kembali sebelum rilis App Store (Guideline 4.8). Lihat `docs/architecture.md` §15 dan `docs/release.md`.

## File yang tidak boleh di-commit

- `.env`
- `.firebaserc`
- `android/app/google-services.json`
- `ios/App/App/GoogleService-Info.plist`
- `android/keystore.properties`, file keystore (`*.jks`) dan password-nya
- `*.p8` (private key Apple)

Simpan keystore dan `.p8` di luar repo (mis. `~/Secure/utangpiutang/`).

## Versi web

Live di https://piutang.sinau.biz.id (server `lenovo`, nginx + Cloudflare Tunnel). Deploy: `scripts/deploy-web.sh` — rollback: `scripts/deploy-web.sh --rollback`. Panduan lengkap: [docs/web-maintenance.md](docs/web-maintenance.md).

Unduh APK/IPA: https://piutang.sinau.biz.id/download/ — upload build dari `build-output/`: `scripts/publish-binaries.sh`.

## Firebase bersama

Project `fir-push-d1e1b` dipakai bersama aplikasi lain (Sehatku, dst.). `firestore.rules` di repo ini adalah **ruleset gabungan semua aplikasi** — baca [docs/firebase-shared.md](docs/firebase-shared.md) sebelum mengubah atau men-deploy rules.
