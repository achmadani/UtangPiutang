#!/usr/bin/env bash
# Upload binary Android/iOS + halaman download ke server lenovo
#   -> https://piutang.sinau.biz.id/download/
# Pemakaian (dari root repo):
#   scripts/publish-binaries.sh          upload semua build di build-output/ + perbarui halaman & manifest
#   scripts/publish-binaries.sh --list   tampilkan isi folder downloads di server
# File yang dikirim (build debug dilewati):
#   build-output/UtangPiutang-<versi>.apk            -> downloads/android/
#   build-output/UtangPiutang-<versi>[-unsigned].ipa -> downloads/ios/
# File lama di server tidak dihapus (riwayat build).
# Detail: docs/web-maintenance.md
set -euo pipefail

HOST="${DEPLOY_HOST:-lenovo}"
DIR="/home/yayan/piutang/downloads"
URL="https://piutang.sinau.biz.id/download/"

cd "$(dirname "$0")/.."

remote() { ssh -o BatchMode=yes "$HOST" "$@"; }

if [ "${1:-}" = "--list" ]; then
  remote "cd $DIR && find android ios -type f -printf '%TY-%Tm-%Td %10s  %p\n' | sort"
  exit 0
fi
[ -z "${1:-}" ] || { echo "Opsi tidak dikenal: $1"; exit 1; }

shopt -s nullglob
apks=(); ipas=()
for f in build-output/UtangPiutang-*.apk; do
  [[ "$(basename "$f")" =~ ^UtangPiutang-[0-9]+\.[0-9]+\.[0-9]+\.apk$ ]] && apks+=("$f")
done
for f in build-output/UtangPiutang-*.ipa; do
  [[ "$(basename "$f")" =~ ^UtangPiutang-[0-9]+\.[0-9]+\.[0-9]+(-unsigned)?\.ipa$ ]] && ipas+=("$f")
done
echo "==> Android: ${apks[*]:-(tidak ada)}"
echo "==> iOS    : ${ipas[*]:-(tidak ada)}"

remote "mkdir -p $DIR/android $DIR/ios"
# --ignore-existing: build yang sudah terbit tidak ditimpa diam-diam
[ ${#apks[@]} -gt 0 ] && rsync -t --ignore-existing "${apks[@]}" "$HOST:$DIR/android/"
[ ${#ipas[@]} -gt 0 ] && rsync -t --ignore-existing "${ipas[@]}" "$HOST:$DIR/ios/"

echo "==> Halaman download & manifest"
rsync -t download/index.html download/changelog.json "$HOST:$DIR/"
remote "python3 - $DIR" < scripts/build-manifest.py
remote "chmod 755 $DIR $DIR/android $DIR/ios && find $DIR -type f -exec chmod 644 {} +"

code=$(curl -s -o /dev/null -w '%{http_code}' "$URL")
echo "HTTP $code $URL"
[ "$code" = "200" ] || { echo "Peringatan: halaman download tidak 200."; exit 1; }
echo "Selesai."
