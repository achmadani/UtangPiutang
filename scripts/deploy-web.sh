#!/usr/bin/env bash
# Deploy versi web ke server lenovo -> https://piutang.sinau.biz.id
# Pemakaian (dari root repo):
#   scripts/deploy-web.sh             build + upload + aktifkan rilis baru
#   scripts/deploy-web.sh --rollback  kembali ke rilis sebelumnya
#   scripts/deploy-web.sh --list      tampilkan daftar rilis
# Detail: docs/web-maintenance.md
set -euo pipefail

HOST="${DEPLOY_HOST:-lenovo}"
BASE="/home/yayan/piutang"
KEEP="${DEPLOY_KEEP:-5}"
URL="https://piutang.sinau.biz.id"

cd "$(dirname "$0")/.."

remote() { ssh -o BatchMode=yes "$HOST" "$@"; }

case "${1:-}" in
  --list)
    remote "cd $BASE && ls -1 releases && echo && echo -n 'aktif: ' && readlink current"
    exit 0
    ;;
  --rollback)
    remote "set -e; cd $BASE
      cur=\$(basename \$(readlink current))
      prev=\$(ls -1 releases | sort | grep -B1 -x \"\$cur\" | head -n1)
      if [ -z \"\$prev\" ] || [ \"\$prev\" = \"\$cur\" ]; then echo 'Tidak ada rilis sebelumnya.'; exit 1; fi
      ln -sfn releases/\$prev current.tmp && mv -T current.tmp current
      echo \"Rollback: \$cur -> \$prev\""
    exit 0
    ;;
  "") ;;
  *) echo "Opsi tidak dikenal: $1"; exit 1 ;;
esac

if [ ! -f .env ]; then
  echo "File .env tidak ada. Build web butuh konfigurasi Firebase (lihat .env.example)."
  exit 1
fi

# Node 22 via nvm
if [ -s "$HOME/.nvm/nvm.sh" ]; then
  # shellcheck disable=SC1091
  source "$HOME/.nvm/nvm.sh" >/dev/null
  nvm use 22 >/dev/null
fi

echo "==> Test & build"
npm test
npm run build

REL="$(date +%Y%m%d-%H%M%S)"
echo "==> Upload rilis $REL ke $HOST:$BASE/releases/$REL"
remote "mkdir -p $BASE/releases/$REL"
rsync -az --delete dist/ "$HOST:$BASE/releases/$REL/"

echo "==> Aktifkan rilis & bersihkan rilis lama (simpan $KEEP)"
remote "set -e; cd $BASE
  chmod -R u=rwX,go=rX releases/$REL
  ln -sfn releases/$REL current.tmp && mv -T current.tmp current
  ls -1 releases | sort | head -n -$KEEP | while read -r old; do rm -rf \"releases/\$old\"; done
  echo -n 'aktif: '; readlink current"

echo "==> Cek $URL"
code=$(curl -s -o /dev/null -w '%{http_code}' "$URL/")
echo "HTTP $code"
[ "$code" = "200" ] || { echo "Peringatan: situs tidak mengembalikan 200. Pertimbangkan: scripts/deploy-web.sh --rollback"; exit 1; }
echo "Selesai."
