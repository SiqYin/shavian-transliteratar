# -*- coding: utf-8 -*-
"""Download the pinned CMU pronouncing dictionary (see data/sources.lock.json)."""
import hashlib
import json
import os
import sys
import urllib.request

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOCK = os.path.join(BASE, "data", "sources.lock.json")


def fetch_source(name):
    lock = json.load(open(LOCK, encoding="utf-8"))["sources"][name]
    dest = os.path.join(BASE, lock["dest"])
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    req = urllib.request.Request(lock["url"], headers={"User-Agent": "shavian-converter build script"})
    with urllib.request.urlopen(req, timeout=120) as r:
        raw = r.read()
    got = hashlib.sha256(raw).hexdigest()
    if got != lock["sha256"]:
        raise SystemExit("%s: sha256 mismatch\n  expected %s\n  got      %s" % (name, lock["sha256"], got))
    with open(dest, "wb") as f:
        f.write(raw)
    print("saved %-28s %9d bytes  sha256 ok" % (os.path.basename(dest), len(raw)))


if __name__ == "__main__":
    fetch_source("cmudict")
    print("done")
