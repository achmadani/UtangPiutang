# Maintenance Web — piutang.sinau.biz.id

Versi web aplikasi Catatan Utang Piutang (build Vite statis, SPA dengan hash router) yang di-host di server **lenovo** dan dibuka ke publik lewat **Cloudflare Tunnel**.

## Ringkasan

| Item | Nilai |
|---|---|
| URL publik | https://piutang.sinau.biz.id |
| Server | `ssh lenovo` (Debian 13, user `yayan`) |
| Folder deploy | `/home/yayan/piutang` |
| Rilis aktif | `/home/yayan/piutang/current` → symlink ke `releases/<YYYYMMDD-HHMMSS>` |
| Web server | nginx sistem, site `/etc/nginx/sites-available/piutang.sinau.biz.id` (symlink di `sites-enabled`) |
| Log nginx | `/var/log/nginx/piutang.access.log`, `/var/log/nginx/piutang.error.log` |
| Tunnel | cloudflared service `cloudflared`, config `/etc/cloudflared/config.yml`, tunnel ID `87e49a8e-fbc7-4662-9f95-b23ed5fa0541` |
| DNS | CNAME `piutang.sinau.biz.id` → tunnel (dibuat via `cloudflared tunnel route dns`) |
| Halaman unduh | https://piutang.sinau.biz.id/download/ → `/home/yayan/piutang/downloads` |
| Backend data | Firebase Auth + Firestore (bukan di server ini) |

Alur request: Browser → Cloudflare (HTTPS) → tunnel → `http://127.0.0.1:80` dengan `Host: piutang.sinau.biz.id` → nginx → file statis di `current/`.

## Struktur folder di server

```
/home/yayan/piutang/
├── current -> releases/20261129-210131   # rilis yang sedang dilayani
├── releases/
│   ├── 20261129-210131/                   # index.html, assets/, favicon...
│   └── ...                                # maks 5 rilis (default script)
└── downloads/                             # halaman unduh (tidak tersentuh deploy web)
    ├── index.html, changelog.json         # dari repo: download/
    ├── manifest.json                      # dibuat otomatis oleh scripts/build-manifest.py
    ├── android/UtangPiutang-<versi>.apk
    └── ios/UtangPiutang-<versi>-unsigned.ipa
```

Izin akses:
- `/home/yayan` tetap `700`; nginx (`www-data`) hanya diberi ACL traverse: `setfacl -m u:www-data:x /home/yayan` (tidak bisa membaca/menampilkan isi home).
- `/home/yayan/piutang` dan isinya: `u=rwX,go=rX`.

## Deploy rilis baru

Prasyarat di laptop: Node 22 (nvm), file `.env` berisi konfigurasi Firebase, akses `ssh lenovo` tanpa password.

```bash
scripts/deploy-web.sh
```

Yang dilakukan script:
1. `npm test` lalu `npm run build` (gagal test = deploy batal).
2. Upload `dist/` ke `releases/<waktu>/` dengan rsync.
3. Pindahkan symlink `current` secara atomik ke rilis baru (tanpa downtime, tanpa reload nginx).
4. Hapus rilis lama, simpan 5 terakhir (`DEPLOY_KEEP=10 scripts/deploy-web.sh` untuk mengubah).
5. Cek `https://piutang.sinau.biz.id` harus HTTP 200.

Cache: `index.html` dikirim dengan `Cache-Control: no-cache`, aset di `/assets/` ber-hash dan di-cache 1 tahun — user otomatis mendapat versi baru setelah reload.

## Halaman unduh & binary (APK/IPA)

URL: https://piutang.sinau.biz.id/download/ — menampilkan versi terbaru Android & iOS, catatan rilis, SHA-256, dan riwayat semua build.

Rilis binary baru:
1. Naikkan versi (`package.json`, `android/app/build.gradle` versionCode/versionName, iOS `MARKETING_VERSION`/`CURRENT_PROJECT_VERSION`).
2. Build Android release → `build-output/UtangPiutang-<versi>.apk` (lihat `docs/release.md`).
3. Build iOS (unsigned, tanpa Apple Developer Program):
   ```bash
   npm run build && npx cap sync ios
   xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Release -sdk iphoneos \
     -destination 'generic/platform=iOS' -archivePath /tmp/App.xcarchive archive \
     CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY=""
   rm -rf /tmp/Payload && mkdir /tmp/Payload && cp -R /tmp/App.xcarchive/Products/Applications/App.app /tmp/Payload/
   (cd /tmp && zip -qry UtangPiutang.ipa Payload) && mv /tmp/UtangPiutang.ipa build-output/UtangPiutang-<versi>-unsigned.ipa
   ```
4. Tambah catatan rilis di `download/changelog.json`.
5. Upload: `scripts/publish-binaries.sh` (cek isi: `scripts/publish-binaries.sh --list`).

Perilaku script:
- Hanya file bernama `UtangPiutang-<x.y.z>.apk` dan `UtangPiutang-<x.y.z>[-unsigned].ipa` (build debug dilewati).
- `--ignore-existing`: file yang sudah ada di server tidak ditimpa. Jika perlu mengganti build versi sama, hapus dulu di server lalu jalankan ulang.
- `manifest.json` dibangun ulang di server dari isi `android/` & `ios/` (urut versi terbaru). Menghapus versi lama = hapus file di server lalu jalankan script lagi.

nginx: `location /download/` (alias ke `downloads/`), `.apk` dikirim sebagai `application/vnd.android.package-archive`, `.ipa` `application/octet-stream`, keduanya `Content-Disposition: attachment`, cache 1 hari; `index.html`/`manifest.json` `no-cache`.

Cloudflare meng-cache `.apk` (ekstensi default), termasuk respons 404 selama beberapa menit. Karena nama file berisi versi dan tidak pernah ditimpa, cache aman; jika file sempat 404 lalu diunggah, tunggu beberapa menit atau Purge Cache URL tersebut di dashboard Cloudflare.

Catatan iOS: IPA unsigned dipasang lewat Sideloadly/AltStore dengan Apple ID user (Apple ID gratis: tanda tangan berlaku 7 hari). Distribusi normal (TestFlight/App Store/Ad Hoc) butuh Apple Developer Program berbayar.

## Rollback

```bash
scripts/deploy-web.sh --list       # lihat rilis & yang aktif
scripts/deploy-web.sh --rollback   # kembali ke rilis sebelumnya
```

Manual di server:

```bash
ssh lenovo
cd /home/yayan/piutang
ls releases
ln -sfn releases/<NAMA_RILIS> current.tmp && mv -T current.tmp current
```

## Cek kesehatan

```bash
curl -sI https://piutang.sinau.biz.id/ | head -5                       # dari mana saja
ssh lenovo 'curl -s -o /dev/null -w "%{http_code}\n" -H "Host: piutang.sinau.biz.id" http://127.0.0.1/'   # nginx lokal
ssh lenovo 'systemctl is-active nginx cloudflared'
ssh lenovo 'sudo tail -n 50 /var/log/nginx/piutang.error.log'
ssh lenovo 'sudo journalctl -u cloudflared -n 50 --no-pager'
```

## Troubleshooting

| Gejala | Kemungkinan penyebab | Tindakan |
|---|---|---|
| 502/1033 di Cloudflare | cloudflared mati / tunnel putus | `sudo systemctl restart cloudflared`, cek `journalctl -u cloudflared` |
| 404 dari Cloudflare tunnel | hostname tidak ada di ingress | cek `/etc/cloudflared/config.yml`, `cloudflared tunnel ingress rule https://piutang.sinau.biz.id/` |
| Muncul situs lain (judul `sinau.biz.id`) | nginx belum memuat site piutang | `sudo nginx -t && sudo systemctl reload nginx`, cek symlink di `sites-enabled` |
| 403 Forbidden | izin folder / ACL hilang | `getfacl /home/yayan` harus berisi `user:www-data:--x`; `chmod -R u=rwX,go=rX /home/yayan/piutang` |
| Halaman putih | build rusak / `.env` kosong saat build | buka DevTools console; `scripts/deploy-web.sh --rollback`; pastikan `.env` lengkap lalu deploy ulang |
| `/download/android/*.apk` 404 padahal file ada | cache 404 Cloudflare | tunggu beberapa menit / Purge Cache URL; cek origin: `ssh lenovo 'curl -sI -H "Host: piutang.sinau.biz.id" http://127.0.0.1/download/android/<file>'` |
| Login Google gagal di web (`auth/unauthorized-domain`) | domain belum diizinkan Firebase | Firebase Console → Authentication → Settings → Authorized domains → tambah `piutang.sinau.biz.id` |

## Konfigurasi nginx

File: `/etc/nginx/sites-available/piutang.sinau.biz.id`

- `listen 80`, `server_name piutang.sinau.biz.id`, `root /home/yayan/piutang/current`.
- `try_files $uri $uri/ /index.html` (SPA).
- `/assets/` → cache 1 tahun `immutable`; `/index.html` → `no-cache`.
- Header: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`; file tersembunyi (`/.`) ditolak; gzip untuk CSS/JS/JSON/SVG.

Setelah mengubah: `sudo nginx -t && sudo systemctl reload nginx`.

## Konfigurasi Cloudflare Tunnel

Entri di `/etc/cloudflared/config.yml` (sebelum aturan `http_status:404`):

```yaml
  - hostname: piutang.sinau.biz.id
    service: http://127.0.0.1:80
```

Backup sebelum perubahan: `/etc/cloudflared/config.yml.bak.piutang.20261129210208`.

Setelah mengubah:

```bash
sudo cloudflared tunnel --config /etc/cloudflared/config.yml ingress validate
sudo systemctl restart cloudflared
```

Catatan: service memakai `/usr/bin/cloudflared`, sedangkan `cloudflared` di PATH user adalah `/usr/local/bin/cloudflared` — cek keduanya saat update cloudflared (`cloudflared --version`).

## Menghapus / menonaktifkan subdomain

```bash
ssh lenovo
sudo rm /etc/nginx/sites-enabled/piutang.sinau.biz.id && sudo nginx -t && sudo systemctl reload nginx
# hapus 2 baris hostname piutang di /etc/cloudflared/config.yml, lalu:
sudo systemctl restart cloudflared
```

DNS CNAME `piutang` dihapus dari dashboard Cloudflare (DNS → Records).

## Catatan keamanan

- Server hanya menyajikan file statis; data ada di Firestore dan dilindungi `firestore.rules` (per-uid).
- Konfigurasi Firebase di bundle web memang publik (API key web bukan secret); batasi API key di Google Cloud Console → Credentials → HTTP referrer `https://piutang.sinau.biz.id/*` (opsional, disarankan) dan aktifkan App Check bila perlu.
- Jangan upload `.env`, `google-services.json`, `GoogleService-Info.plist`, atau keystore ke server — script hanya mengirim isi `dist/`.
