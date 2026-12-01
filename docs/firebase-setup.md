> **Penting:** project Firebase dipakai bersama aplikasi lain. Rules adalah ruleset gabungan — lihat [firebase-shared.md](firebase-shared.md).

# Setup Firebase, Google, Apple & Xcode — checklist untuk user

Langkah di dokumen ini butuh akun/Console sehingga **harus dikerjakan sendiri**. Kerjakan berurutan; urutan penting (mis. provider Google harus aktif SEBELUM mengunduh `google-services.json` / `GoogleService-Info.plist`, karena OAuth client baru dibuat saat provider aktif).

Konvensi:
- `<PROJECT_ID>` = Project ID Firebase Anda (contoh `utang-piutang-1a2b3`). Terlihat di Project settings > General.
- Semua perintah dijalankan dari root repo kecuali disebut lain.
- File rahasia (`google-services.json`, `GoogleService-Info.plist`, `.env`, keystore, `keystore.properties`, `.p8`) **sudah di-gitignore — jangan di-commit, jangan ditempel ke chat**.

---

## 1. Project Firebase

1. Buka https://console.firebase.google.com → **Create a project** (Add project).
2. Nama: mis. `Utang Piutang`. Catat Project ID yang dibuat.
3. Google Analytics: **matikan** (tidak dipakai; mengurangi data yang dikumpulkan) → **Create project**.

## 2. Authentication

1. Menu kiri **Build > Authentication** → **Get started**.
2. Tab **Sign-in method** → **Add new provider** → **Google** → **Enable**.
   - Public-facing name: `Utang Piutang`
   - Support email: pilih email Anda → **Save**.
3. **Add new provider** → **Apple** → **Enable** → untuk sementara klik **Save** (Services ID & OAuth code flow diisi di langkah 8.5 setelah Apple Developer siap).
4. Tab **Settings > Authorized domains**: pastikan `localhost` ada (untuk dev web). Jangan tambah domain lain.

## 3. Firestore

1. **Build > Firestore Database** → **Create database**.
2. Edition: **Standard** (jika ditanya). Database ID: biarkan `(default)`.
3. Location: **`asia-southeast2` (Jakarta)**. Lokasi **permanen**, tidak bisa diubah.
4. Mode: **Start in production mode** → **Create**.
5. Deploy rules dari repo (rules di Console akan ditimpa):
   ```bash
   source ~/.nvm/nvm.sh && nvm use 22
   npx firebase-tools login
   npx firebase-tools deploy --only firestore:rules --project <PROJECT_ID>
   ```
   Hasil yang diharapkan: `Deploy complete!`. Cek di Console **Firestore > Rules** bahwa isinya sama dengan `firestore.rules`.
   Tidak perlu `firebase init` / `.firebaserc` (`firebase.json` sudah ada; `.firebaserc` di-gitignore).

## 4. Web app (config untuk `.env`)

Config Web SDK dipakai di web **dan** native (sesi & Firestore lewat JS SDK).

1. **Project settings** (ikon gear) > **General** > **Your apps** → ikon **Web `</>`**.
2. Nickname: `utang-piutang-web`. **Jangan** centang Firebase Hosting → **Register app**.
3. Salin nilai dari objek `firebaseConfig`, lalu:
   ```bash
   cp .env.example .env
   ```
   Isi `.env`: `apiKey`→`VITE_FIREBASE_API_KEY`, `authDomain`→`VITE_FIREBASE_AUTH_DOMAIN`, `projectId`→`VITE_FIREBASE_PROJECT_ID`, `storageBucket`→`VITE_FIREBASE_STORAGE_BUCKET`, `messagingSenderId`→`VITE_FIREBASE_MESSAGING_SENDER_ID`, `appId`→`VITE_FIREBASE_APP_ID`.
4. Nilai `.env` ikut ter-bundle saat build, jadi setiap ubah `.env` → `npm run build && npx cap sync`.

## 5. Google Cloud — OAuth consent screen

Project Firebase otomatis punya project Google Cloud dengan ID yang sama.

1. Buka https://console.cloud.google.com → pilih project `<PROJECT_ID>` (dropdown atas).
2. **APIs & Services > OAuth consent screen** (di Console baru: **Google Auth Platform > Branding / Audience**).
   - App name: `Utang Piutang`; User support email: email Anda; Developer contact: email Anda.
   - Audience / User type: **External**.
   - Scope: biarkan default (`email`, `profile`, `openid`) — tidak perlu verifikasi Google.
   - Status publikasi: **Publish app / In production** (jika tetap "Testing", hanya akun test user yang bisa login).
   - URL kebijakan privasi & beranda: isi nanti sebelum rilis (dibutuhkan juga oleh Play/App Store).
3. **Jangan membuat OAuth client manual.** Client Web, Android (per SHA), dan iOS dibuat otomatis oleh Firebase saat provider Google aktif, SHA didaftarkan, dan app iOS ditambahkan. Cek saja di **APIs & Services > Credentials** bahwa ada "Web client (auto created by Google Service)".

## 6. Android

### 6.1 SHA debug
JDK default di laptop (25) tidak dipakai; gunakan JDK 21:
```bash
export JAVA_HOME=$HOME/Library/Java/JavaVirtualMachines/jbr-21.0.11/Contents/Home
"$JAVA_HOME/bin/keytool" -list -v -keystore ~/.android/debug.keystore \
  -alias androiddebugkey -storepass android -keypass android | grep -E "SHA1:|SHA256:"
```

### 6.2 Keystore release (sekali seumur aplikasi — hilang = tidak bisa update di Play tanpa reset kunci)
1. Buat folder aman di **luar repo** dan buat keystore (isi password kuat, simpan di password manager):
   ```bash
   mkdir -p ~/Secure/utangpiutang && chmod 700 ~/Secure/utangpiutang
   export JAVA_HOME=$HOME/Library/Java/JavaVirtualMachines/jbr-21.0.11/Contents/Home
   "$JAVA_HOME/bin/keytool" -genkeypair -v \
     -keystore ~/Secure/utangpiutang/utangpiutang-release.jks \
     -alias utangpiutang -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Ambil SHA-nya:
   ```bash
   "$JAVA_HOME/bin/keytool" -list -v -keystore ~/Secure/utangpiutang/utangpiutang-release.jks \
     -alias utangpiutang | grep -E "SHA1:|SHA256:"
   ```
3. Buat `android/keystore.properties` (gitignored; dibaca `android/app/build.gradle`):
   ```properties
   storeFile=/Users/<user>/Secure/utangpiutang/utangpiutang-release.jks
   storePassword=<password keystore>
   keyAlias=utangpiutang
   keyPassword=<password key>
   ```
   ```bash
   chmod 600 android/keystore.properties
   ```
4. Backup `utangpiutang-release.jks` + password ke tempat terpisah (mis. password manager / drive terenkripsi).

### 6.3 Daftarkan app Android di Firebase
1. **Project settings > General > Your apps > Add app > Android**.
   - Package name: `id.biz.sinau.utangpiutang`
   - Nickname: `utang-piutang-android`
   - Debug signing certificate SHA-1: tempel SHA-1 debug (6.1) → **Register app**.
2. Masih di kartu app Android: **Add fingerprint** → tambahkan **SHA-256 debug**, **SHA-1 release**, **SHA-256 release** (6.2).
3. **Download `google-services.json`** (unduh SETELAH semua SHA ditambahkan & provider Google aktif) → simpan di:
   ```
   android/app/google-services.json
   ```
   Lewati langkah "Add Firebase SDK" di wizard — sudah dikonfigurasi (plugin google-services otomatis aktif bila file ada).
4. Build:
   ```bash
   source ~/.nvm/nvm.sh && nvm use 22
   npm run build && npx cap sync android
   cd android && JAVA_HOME=$HOME/Library/Java/JavaVirtualMachines/jbr-21.0.11/Contents/Home ./gradlew assembleDebug
   ```

### 6.4 Nanti, saat upload ke Google Play (Play App Signing)
1. Play Console > app > **Test and release > App integrity** (nama lama: Setup > App signing) → bagian **App signing key certificate** → salin **SHA-1** dan **SHA-256**.
2. Tambahkan keduanya di Firebase (kartu app Android > **Add fingerprint**), lalu **unduh ulang** `google-services.json` dan ganti file lama.
   Tanpa ini, login Google gagal di aplikasi yang diinstal dari Play.

## 7. iOS (bagian Firebase)

1. **Project settings > General > Your apps > Add app > Apple (iOS)**.
   - Bundle ID: `id.biz.sinau.utangpiutang`; Nickname: `utang-piutang-ios`; App Store ID: kosongkan → **Register app**.
2. **Download `GoogleService-Info.plist`** (setelah provider Google aktif; jika diunduh sebelumnya, unduh ulang) → simpan di:
   ```
   ios/App/App/GoogleService-Info.plist
   ```
3. Buka plist tersebut, salin nilai key **`REVERSED_CLIENT_ID`** (bentuk `com.googleusercontent.apps.123…-abc…`).
   Di `ios/App/App/Info.plist`, ganti `com.googleusercontent.apps.GANTI-DENGAN-REVERSED-CLIENT-ID` dengan nilai tersebut (atau lewat Xcode: target App > Info > URL Types). Nilai ini bukan rahasia; Info.plist boleh di-commit.
4. Menambahkan plist ke target dilakukan di Xcode (langkah 9.5).

## 8. Apple Developer (Sign in with Apple + revoke token saat hapus akun)

Butuh keanggotaan **Apple Developer Program** (berbayar). Personal team gratis tidak mendukung Sign in with Apple.

1. **Team ID**: https://developer.apple.com/account → **Membership details** → catat Team ID (10 karakter).
2. **App ID**: Certificates, IDs & Profiles > **Identifiers** > **+** > **App IDs** > **App**.
   - Description: `Utang Piutang`; Bundle ID **Explicit**: `id.biz.sinau.utangpiutang`.
   - Capabilities: centang **Sign In with Apple** (Enable as a primary App ID). **Push Notifications tidak dicentang** (notifikasi lokal saja) → Continue > Register.
   (Jika Xcode automatic signing sudah membuat App ID ini, cukup edit dan centang Sign In with Apple.)
3. **Services ID** (diminta Firebase untuk konfigurasi Apple provider & revoke token):
   Identifiers > **+** > **Services IDs**.
   - Description: `Utang Piutang Sign In`; Identifier: `id.biz.sinau.utangpiutang.signin` → Register.
   - Buka Services ID tadi → centang **Sign In with Apple** → **Configure**:
     - Primary App ID: `id.biz.sinau.utangpiutang`
     - Domains and Subdomains: `<PROJECT_ID>.firebaseapp.com`
     - Return URLs: `https://<PROJECT_ID>.firebaseapp.com/__/auth/handler`
     → Next > Done > Continue > Save.
4. **Key (.p8)**: **Keys** > **+**.
   - Key Name: `Utang Piutang SIWA`; centang **Sign in with Apple** > **Configure** > Primary App ID `id.biz.sinau.utangpiutang` > Save > Continue > Register.
   - Catat **Key ID**. **Download** file `.p8` (hanya bisa sekali) → simpan di `~/Secure/utangpiutang/` (di luar repo).
5. **Isi di Firebase**: Authentication > Sign-in method > **Apple** > edit:
   - Services ID: `id.biz.sinau.utangpiutang.signin`
   - OAuth code flow configuration: **Apple team ID**, **Key ID**, **Private key** (buka file `.p8` dengan TextEdit, salin seluruh isi termasuk baris `-----BEGIN PRIVATE KEY-----`/`END`, tempel langsung di Console) → **Save**.
   Tanpa langkah ini, revoke token Apple saat hapus akun (syarat App Store) gagal.

## 9. Xcode (belum terpasang di laptop ini)

1. Install **Xcode 16.3 atau lebih baru** dari App Store (dibutuhkan: `capacitor.config.ts` memakai SwiftPM `swiftToolsVersion 6.1` + package traits).
2. Aktifkan dan inisialisasi:
   ```bash
   sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
   sudo xcodebuild -license accept
   xcodebuild -runFirstLaunch
   ```
   Lalu Xcode > Settings > **Components**: unduh platform iOS (dan simulator).
3. Sinkron & buka project:
   ```bash
   source ~/.nvm/nvm.sh && nvm use 22
   npm run build && npx cap sync ios
   npx cap open ios
   ```
   Tunggu Xcode selesai "Resolving Package Graph" (mengunduh Firebase iOS SDK & GoogleSignIn).
4. Target **App** > **Signing & Capabilities**:
   - Centang **Automatically manage signing**; **Team**: pilih team Apple Developer Anda.
   - Pastikan Bundle Identifier `id.biz.sinau.utangpiutang`.
   - Capability **Sign in with Apple** seharusnya sudah tampil (dari `App/App.entitlements` yang sudah dibuat). Jika tidak tampil: **+ Capability** > **Sign in with Apple**. Jangan tambah Push Notifications / Background Modes.
5. Tambahkan `GoogleService-Info.plist` ke target: di navigator kiri klik kanan folder **App** > **Add Files to "App"…** > pilih `ios/App/App/GoogleService-Info.plist` > **Copy items if needed: TIDAK** (file sudah di tempatnya), **Add to targets: App** dicentang > Add.
   Opsional: tambahkan juga `App.entitlements` ke navigator dengan cara yang sama tetapi **jangan** centang target (file entitlements tidak boleh masuk Copy Bundle Resources).
6. Cek target App > **Info** > URL Types berisi REVERSED_CLIENT_ID asli (langkah 7.3).
7. Pilih perangkat iPhone nyata → **Run**. Sign in with Apple wajib diuji di perangkat nyata.

---

## 10. Kirim balik ke orchestrator (TANPA secret)

Jangan menempel isi `.env`, `google-services.json`, `GoogleService-Info.plist`, `.p8`, password keystore, atau `keystore.properties` ke chat. Cukup kirim hasil/konfirmasi berikut:

1. Project ID Firebase (bukan rahasia) dan konfirmasi lokasi Firestore `asia-southeast2`.
2. Konfirmasi provider **Google** dan **Apple** berstatus Enabled; Apple sudah berisi Services ID + Team ID + Key ID + private key (jawab ya/tidak).
3. Output terakhir `npx firebase-tools deploy --only firestore:rules --project <PROJECT_ID>` (baris "Deploy complete!").
4. Hasil perintah cek file (hanya menampilkan TERISI/ADA, bukan nilai):
   ```bash
   node -e "const t=require('fs').readFileSync('.env','utf8');for(const k of ['VITE_FIREBASE_API_KEY','VITE_FIREBASE_AUTH_DOMAIN','VITE_FIREBASE_PROJECT_ID','VITE_FIREBASE_APP_ID']){const m=t.match(new RegExp('^'+k+'=(.*)$','m'));console.log(k,m&&m[1].trim()?'TERISI':'KOSONG')}"
   ls -l android/app/google-services.json ios/App/App/GoogleService-Info.plist
   grep -c '"certificate_hash"' android/app/google-services.json   # jumlah SHA-1 terdaftar
   grep -c '"client_type": 3' android/app/google-services.json     # >= 1 (web client ada)
   grep -c 'GANTI-DENGAN-REVERSED-CLIENT-ID' ios/App/App/Info.plist  # harus 0
   git status --short --ignored | grep -E "google-services|GoogleService|\.env|keystore|\.p8"  # harus berawalan !! (ignored)
   ```
5. Konfirmasi SHA-1 & SHA-256 debug dan release sudah ditambahkan (ya/tidak); Play App Signing: belum/sudah.
6. OAuth consent screen: status publikasi (Testing / In production).
7. Setelah Xcode terpasang: output `xcodebuild -version`, dan apakah build ke perangkat iOS sukses (atau pesan error-nya).
8. Hasil uji login Google di Android (debug APK) — berhasil / pesan error yang tampil.
