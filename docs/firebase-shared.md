# Firebase Bersama — project `fir-push-d1e1b`

Semua aplikasi (lama, sekarang, dan berikutnya) memakai **satu** project Firebase: `fir-push-d1e1b`.
Auth, Firestore, Authorized domains, OAuth client, dan sertifikat SHA Android ada di project yang sama.

## Aturan paling penting

> **Satu project = satu ruleset Firestore.** Setiap `firebase deploy ... firestore:rules` dari repo mana pun
> **menimpa seluruh** rules project. Karena itu rules semua aplikasi disimpan di satu file:
> **`/Users/yayan/Work/personal/Piutang/firestore.rules`** — dan hanya di-deploy dari repo ini.

Insiden 2026-11: rules Utang Piutang di-deploy dan menimpa rules Sehatku, sehingga Sehatku tidak bisa membaca
`users/{uid}` & `healthRecords` (data tetap utuh, hanya ditolak rules). Diperbaiki dengan ruleset gabungan.

## Aplikasi & path data

| Aplikasi | Repo | Path Firestore milik aplikasi |
|---|---|---|
| Sehatku | `/Users/yayan/Work/others/kesehatan` | `users/{uid}` (dokumen profil), `users/{uid}/healthRecords/{id}` |
| Utang Piutang | `/Users/yayan/Work/personal/Piutang` | `users/{uid}/contacts/{id}`, `users/{uid}/transactions/{id}`, `.../transactions/{id}/payments/{id}` |
| `web-php-56-push` (web app terdaftar) | ? | belum diketahui — lihat "Cek riwayat rules" |

Login Google dengan akun yang sama menghasilkan **uid yang sama** di semua aplikasi, jadi data tiap aplikasi
berada berdampingan di bawah `users/{uid}`.

## Menambah aplikasi baru

1. Pakai project yang sama (`fir-push-d1e1b`); daftarkan app baru (Android/iOS/Web) di Project settings.
2. Pilih nama subkoleksi **unik** di bawah `users/{uid}` (mis. `users/{uid}/<app>_<koleksi>`); jangan memakai
   koleksi/dokumen milik aplikasi lain. Dokumen `users/{uid}` sendiri milik Sehatku (profil) — jangan ditimpa.
3. Tambahkan blok `match` aplikasi tersebut di `Piutang/firestore.rules` (di dalam `match /users/{uid}`),
   beri komentar header seperti bagian Sehatku/Utang Piutang, dan perbarui tabel di atas.
4. Tambah test di `tests/rules/firestore.rules.test.ts` (pemilik boleh, user lain & anonim ditolak).
5. `npm run test:rules` harus lulus, lalu deploy (di bawah).
6. Di repo aplikasi baru: **jangan** ada kunci `firestore` di `firebase.json` (atau jangan pernah deploy
   `firestore:rules` dari sana). Hosting boleh: `firebase deploy --only hosting`.

## Deploy rules

Dari `/Users/yayan/Work/personal/Piutang`:

```bash
npm run test:rules
npx firebase-tools deploy --only firestore:rules --project fir-push-d1e1b
```

Setelah deploy: buka Sehatku dan Utang Piutang, pastikan data keduanya tampil.

## Cek riwayat rules

Firebase Console → Firestore Database → **Rules** → panel riwayat (kiri). Bandingkan versi sebelum deploy
Utang Piutang pertama dengan `firestore.rules` sekarang. Jika ada `match` untuk path lain (mis. milik
`web-php-56-push`), salin ke ruleset gabungan lalu deploy ulang.

## Hal lain yang ikut bersama

- **Firebase Auth**: user yang sama untuk semua aplikasi. Menghapus user Auth dari satu aplikasi memutus akses
  ke data di **semua** aplikasi (uid baru saat login lagi). Karena itu tidak ada aplikasi yang boleh menghapus
  user Auth: Utang Piutang hanya "Hapus semua data" (koleksinya sendiri) lalu keluar (sejak 1.2.1).
- **Authorized domains** (Auth → Settings): domain web semua aplikasi (`piutang.sinau.biz.id`, hosting Sehatku).
- **SHA certificate** Android & OAuth client: per app, tetapi di project yang sama — jangan dihapus saat merapikan.
- **Kuota/billing** Firestore dihitung per project (gabungan semua aplikasi).
