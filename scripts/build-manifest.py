#!/usr/bin/env python3
"""Buat manifest.json dari binary di folder downloads (dijalankan di server).

Pemakaian: python3 build-manifest.py /home/yayan/piutang/downloads
Nama file yang dikenali:
  android/UtangPiutang-<versi>.apk
  ios/UtangPiutang-<versi>[-unsigned].ipa
"""
import hashlib
import json
import os
import re
import sys
from datetime import datetime, timezone

ROOT = sys.argv[1] if len(sys.argv) > 1 else "."
PATTERN = re.compile(r"^UtangPiutang-(\d+)\.(\d+)\.(\d+)(-unsigned)?\.(apk|ipa)$")
PLATFORM_EXT = {"android": "apk", "ios": "ipa"}


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


builds = []
for platform, ext in PLATFORM_EXT.items():
    folder = os.path.join(ROOT, platform)
    if not os.path.isdir(folder):
        continue
    for name in os.listdir(folder):
        m = PATTERN.match(name)
        if not m or m.group(5) != ext:
            continue
        path = os.path.join(folder, name)
        st = os.stat(path)
        builds.append({
            "platform": platform,
            "version": f"{m.group(1)}.{m.group(2)}.{m.group(3)}",
            "_key": (int(m.group(1)), int(m.group(2)), int(m.group(3))),
            "file": f"{platform}/{name}",
            "unsigned": bool(m.group(4)),
            "size": st.st_size,
            "sha256": sha256(path),
            "date": datetime.fromtimestamp(st.st_mtime, timezone.utc).isoformat(timespec="seconds"),
        })

builds.sort(key=lambda b: (b["_key"], b["platform"]), reverse=True)
for b in builds:
    del b["_key"]

manifest = {
    "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    "builds": builds,
}
out = os.path.join(ROOT, "manifest.json")
tmp = out + ".tmp"
with open(tmp, "w") as f:
    json.dump(manifest, f, indent=2)
os.replace(tmp, out)
print(f"manifest.json: {len(builds)} build")
