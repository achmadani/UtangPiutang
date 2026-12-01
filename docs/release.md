# Panduan Rilis

Langkah rilis Android (Google Play) dan iOS (App Store). Jalankan semua perintah dari root repo kecuali disebut lain.

Sebelum mulai: pastikan checklist di bagian 3 sudah terpenuhi, terutama rules sudah ter-deploy.

---

## 1. Android (AAB untuk Google Play)

### 1.1 Buat keystore release (sekali seumur aplikasi)

```bash
mkdir -p ~/Secure/utangpiutang && chmod 700 ~/Secure/utangpiutang
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
"$JAVA_HOME/bin/keytool" -genkeypair -v \
  -keystore ~/Secure/utangpiutang/utangpiutang-release.jks \
  -alias utangpiutang -keyalg RSA -keysize 2048 -validity 10000
```

- Isi password kuat dan simpan di password manager.
- Keystore berada di luar repo dan tidak boleh di-commit.

### 1.2 Buat `android/keystore.properties`

File ini dibaca `android/app/build.gradle` dengan key `storeFile`, `storePassword`, `keyAlias`, `keyPassword`. Gunakan path absolut:

```properties
storeFile=/Users/<user>/Secure/utangpiutang/utangpiutang-release.jks
storePassword=<password keystore>
keyAlias=utangpiutang
keyPassword=<password key>
```

```bash
chmod 600 android/keystore.properties
```

Tanpa file ini, `bundleRelease` menghasilkan AAB yang tidak ditandatangani.

### 1.3 Naikkan versi

Ubah `android/app/build.gradle` (blok `defaultConfig`):

- `versionCode`: angka bulat; **harus lebih besar** dari upload sebelumnya (saat ini `1`).
- `versionName`: teks versi untuk pengguna (saat ini `"1.0"`).

### 1.4 Build AAB

```bash
source ~/.nvm/nvm.sh && nvm use 22
export JAVA_HOME=$(/usr/libexec/java_home -v 21)
npm run build && npx cap sync android
cd android && ./gradlew bundleRelease
```

Lokasi output (default Android Gradle Plugin): `android/app/build/outputs/bundle/release/app-release.aab`. Pastikan path ini sesuai hasil build.

### 1.5 Daftarkan SHA ke Firebase dan unduh ulang `google-services.json`

Tanpa SHA release yang terdaftar, login Google gagal di aplikasi yang diinstal dari Play.

1. Ambil SHA-1 dan SHA-256 keystore release:
   ```bash
   "$JAVA_HOME/bin/keytool" -list -v -keystore ~/Secure/utangpiutang/utangpiutang-release.jks \
     -alias utangpiutang | grep -E "SHA1:|SHA256:"
   ```
2. Play Console > app > **Test and release > App integrity** > **App signing key certificate** (Play App Signing): salin SHA-1 dan SHA-256.
3. Firebase Console > Project settings > kartu app Android > **Add fingerprint**: tambahkan SHA-1 dan SHA-256 release, serta SHA-1 dan SHA-256 dari Play App Signing.
4. Unduh ulang `google-services.json`, ganti `android/app/google-services.json`.
5. Build ulang: `npx cap sync android` lalu `./gradlew bundleRelease`.

### 1.6 Upload ke Play Console

1. Play Console > Create app (jika belum ada), package `id.biz.sinau.utangpiutang`.
2. **Testing > Internal testing** > Create new release > upload `app-release.aab`.
3. Isi release notes, simpan, lalu rollout ke penguji internal.
4. Install dari Play Store di perangkat uji, lalu cek login Google dan fitur utama.
5. Setelah lulus, promosikan ke Production.

### 1.7 Data safety form

- Data yang dikumpulkan: **email, nama, data keuangan** yang diinput pengguna (utang, piutang, pembayaran, catatan).
- Data disimpan di Firebase (Google).
- Data dapat dihapus di aplikasi: Pengaturan > Hapus semua data (akun Google tidak dihapus karena dipakai bersama aplikasi lain; lihat docs/firebase-shared.md).
- Jawaban enkripsi saat transit dan kebijakan penghapusan disesuaikan dengan implementasi aktual.
- Isi URL kebijakan privasi dan URL web untuk permintaan hapus akun (wajib di Play).

### 1.8 Backup kunci

- Backup `utangpiutang-release.jks`, password keystore, dan password key ke tempat terpisah (password manager atau drive terenkripsi).
- Jangan simpan backup di repo atau di folder yang ter-sync tanpa enkripsi.
- Kehilangan keystore menyulitkan update aplikasi di Play.

---

## 2. iOS (App Store)

Butuh keanggotaan **Apple Developer Program**. Setup Apple (Services ID, Key `.p8`, Team ID) ada di `docs/firebase-setup.md` §8.

### 2.1 Set Team dan Bundle ID di Xcode

```bash
source ~/.nvm/nvm.sh && nvm use 22
npm run build && npx cap sync ios
npx cap open ios
```

Target **App** > **Signing & Capabilities**:
- Centang **Automatically manage signing**, pilih **Team**.
- Bundle Identifier: `id.biz.sinau.utangpiutang`.

### 2.2 Aktifkan kembali Sign in with Apple (Guideline 4.8)

Karena ada login Google di iOS, Sign in with Apple wajib tersedia. Ubah:

1. `src/config/features.ts`: `APPLE_SIGN_IN_ENABLED = true`.
2. `capacitor.config.ts`: `providers: ['google.com', 'apple.com']`.
3. `ios/App/App/App.entitlements`: aktifkan kembali entitlement `applesignin` (hapus komentar).
4. Firebase Console > Authentication > Sign-in method > **Apple**: pastikan aktif dan OAuth code flow sudah terisi (`docs/firebase-setup.md` §8).
5. Jalankan `npm run build && npx cap sync ios`, lalu uji Sign in with Apple di **perangkat iOS nyata**.

### 2.3 Naikkan Version dan Build

Xcode > target **App** > **General**: naikkan **Version** (teks) dan **Build** (angka, harus naik tiap upload).

### 2.4 Archive dan upload

1. Pilih scheme **App** dan destination **Any iOS Device (arm64)**.
2. **Product > Archive**.
3. Di Organizer: **Distribute App > App Store Connect > Upload**.
4. Tunggu proses build selesai di App Store Connect.

### 2.5 TestFlight

- App Store Connect > TestFlight: tunggu build diproses, lalu tambahkan penguji internal.
- Uji login Google, Sign in with Apple, mode offline, notifikasi, export CSV, dan hapus akun.

### 2.6 App Privacy

Isi App Privacy dengan data yang sama seperti Data safety Play (email, nama, data keuangan; disimpan di Firebase; dapat dihapus di aplikasi).

Jawaban harus sama dengan `ios/App/App/PrivacyInfo.xcprivacy` (email, nama, user ID, info keuangan lain, kontak yang diinput user; terhubung ke identitas user; tanpa tracking; tujuan App Functionality). Jika data yang dikumpulkan berubah, perbarui keduanya.

### 2.7 Fitur hapus akun (Guideline 5.1.1(v))

- Hapus akun tersedia di Pengaturan > Hapus akun, memerlukan koneksi internet.
- Revoke token Apple memerlukan konfigurasi Apple di Firebase (`.p8`, Key ID, Team ID). Verifikasi di perangkat nyata sebelum submit.
- Siapkan akun uji untuk App Review jika reviewer perlu masuk.

---

## 3. Checklist sebelum rilis

- [ ] Rules ter-deploy: `npx firebase-tools deploy --only firestore:rules --project <PROJECT_ID>` menampilkan `Deploy complete!`.
- [ ] `npm test` lulus.
- [ ] `npm run test:rules` lulus (`JAVA_HOME` JDK 21).
- [ ] `npm run build` lulus.
- [ ] Uji offline: data tampil tanpa internet; perubahan offline tersinkron saat online.
- [ ] Notifikasi pengingat (H-1 dan hari H) muncul di perangkat nyata.
- [ ] Export CSV bisa dibagikan dan dibuka.
- [ ] Hapus akun berhasil dari awal sampai akhir (Android dan iOS).
- [ ] Login Google berhasil pada build dari Play / TestFlight (SHA sudah terdaftar).
- [ ] iOS: Sign in with Apple sudah aktif (langkah 2.2).
- [ ] `versionCode` / `versionName` (Android) dan Version / Build (iOS) sudah naik.
- [ ] URL kebijakan privasi dan URL hapus akun tersedia.
- [ ] Backup keystore dan `.p8` tersimpan di luar repo.
