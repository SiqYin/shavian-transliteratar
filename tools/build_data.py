# -*- coding: utf-8 -*-
"""Build web/data.js + web/tables.js from cmudict + the frequency list.

Output encoding (compact, ASCII only):
  phone index -> PH_CHARS[i];  '+' = primary stress, '/' = secondary stress
  forward lexicon : "word enc" per line
  variant lexicon : "word enc" per line (extra pronunciations only)
  reverse lexicon : "keyenc cand1,cand2,cand3" per line, sorted by key
"""
import hashlib
import json
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
DATA = os.path.join(ROOT, "data")
WEB = os.path.join(ROOT, "web")
os.makedirs(WEB, exist_ok=True)

sys.path.insert(0, HERE)
from shavian_tables import (LETTERS, LIGATURES, PHONES, VOWELS, SYLLABIC_OK,  # noqa: E402
                            IPA_US, IPA_LONG, IPA_REDUCED, build_phone_to_shavian,
                            build_shavian_to_arpabet, SHAVIAN_ABBREV, NAMER_DOT, RESPELL)

PH_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
PH_IDX = {p: PH_CHARS[i] for i, p in enumerate(PHONES)}
STR1, STR2 = "+", "/"
WORD_OK = re.compile(r"^[a-z'\-\.]+$")


def write_lf(path, text):
    """Write UTF-8 with LF regardless of platform (keeps builds byte-identical)."""
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def encode(phones):
    """[phone] or [(phone, stress)] -> compact string"""
    out = []
    for item in phones:
        if isinstance(item, tuple):
            p, s = item
        else:
            p, s = item, 0
        if s == 1:
            out.append(STR1)
        elif s == 2:
            out.append(STR2)
        out.append(PH_IDX[p])
    return "".join(out)


def strip_stress(phones):
    return [p for p, _ in phones]


# ---------------------------------------------------------------- read inputs
freq = {}
with open(os.path.join(DATA, "freq_en.txt"), encoding="utf-8") as f:
    for line in f:
        parts = line.split()
        if len(parts) == 2:
            w = parts[0].lower()
            try:
                c = int(parts[1])
            except ValueError:
                continue
            if w not in freq:
                freq[w] = c

pron = {}        # word -> [ [(phone, stress), ...] , ... ]   (order = cmudict order)
with open(os.path.join(DATA, "cmudict.dict"), encoding="latin-1") as f:
    for line in f:
        line = line.strip()
        if not line or line.startswith(";;;"):
            continue
        parts = line.split(" ")
        raw_word = parts[0]
        word = re.sub(r"\(\d+\)$", "", raw_word).lower()
        if not WORD_OK.match(word):
            continue
        seq = []
        for tok in parts[1:]:
            m = re.match(r"^([A-Z]+)([0-2])?$", tok)
            if m and m.group(1) in PH_IDX:
                seq.append((m.group(1), int(m.group(2) or 0)))
        if not seq:
            continue
        lst = pron.setdefault(word, [])
        if seq not in lst:
            lst.append(seq)

print("lexicon words: %d   pronunciations: %d" % (len(pron), sum(len(v) for v in pron.values())))
print("multi-pronunciation words: %d" % sum(1 for v in pron.values() if len(v) > 1))

# ------------------------------------------------------------- forward lexicon
fwd, var = [], []
for w in sorted(pron):
    lst = pron[w]
    fwd.append("%s %s" % (w, encode(lst[0])))
    for extra in lst[1:]:
        var.append("%s %s" % (w, encode(extra)))

# ------------------------------------------------------------- reverse lexicon
cands = {}     # stressless key -> {word: (score_tuple, primary_flag)}
for w, lst in pron.items():
    fw = freq.get(w, 0)
    for i, seq in enumerate(lst):
        key = encode(strip_stress(seq))
        cur = cands.setdefault(key, {})
        # rank: frequency desc, primary pron first, shorter word, alphabetical
        score = (fw, 1 if i == 0 else 0, -len(w))
        if w not in cur or score > cur[w][0]:
            cur[w] = (score, i == 0)
MAXCAND = 4
B36 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
# frequency bucket: log-scaled, 1 base36 char per candidate so the reverse DP
# can still prefer the common spelling of a homophone
def bucket(f):
    if not f:
        return 0
    v = int(round((__import__("math").log10(f + 1)) * 3))
    return min(35, v)

rev_lines = []
for key in sorted(cands):
    items = sorted(cands[key].items(), key=lambda kv: (-kv[1][0][0], -kv[1][0][1], -kv[1][0][2], kv[0]))
    words = ["%s%s" % (w, B36[bucket(freq.get(w, 0))]) for w, _ in items[:MAXCAND]]
    rev_lines.append("%s %s" % (key, ",".join(words)))

print("reverse keys: %d" % len(rev_lines))

# ------------------------------------------------------ frequent-word helper
# used at runtime to tell "The dog" (capitalised sentence start) from "John"
common_words = [w for w, _ in sorted(freq.items(), key=lambda kv: -kv[1])][:3000]
print("common-word list: %d" % len(common_words))

# ------------------------------------------------------------------ tables.js
ph2sh_us = build_phone_to_shavian("us")
sh2ph = build_shavian_to_arpabet()

letters_json = []
for ch, name, ipa, kind, arp, alts, ex in LETTERS:
    letters_json.append({"c": ch, "n": name, "ipa": ipa, "k": kind, "arp": arp, "ex": ex})
for ch, name, ipa, kind, arp, alts, ex in LIGATURES:
    letters_json.append({"c": ch, "n": name, "ipa": ipa, "k": kind, "arp": arp, "ex": ex})

tables = {
    "letters": letters_json,
    "ph2sh_us": ph2sh_us,
    "sh2ph": sh2ph,
    "phones": PHONES,
    "vowels": sorted(VOWELS),
    "syllabic": sorted(SYLLABIC_OK),
    "ipa": IPA_US,
    "ipaLong": sorted(IPA_LONG),
    "ipaReduced": IPA_REDUCED,
    "abbrev": SHAVIAN_ABBREV,
    "respell": [[list(seq), txt] for seq, txt in RESPELL],
    "namerDot": NAMER_DOT,
}
tables_text = ("// generated by tools/build_data.py - do not edit\n"
               "window.SHAVIAN_TABLES = "
               + json.dumps(tables, ensure_ascii=False, sort_keys=True) + ";\n")
write_lf(os.path.join(WEB, "tables.js"), tables_text)

# ------------------------------------------------------------------- data.js
def js_string(s):
    return json.dumps(s, ensure_ascii=False)

data_text = ("// generated by tools/build_data.py - do not edit\n"
             "window.SHAVIAN_DATA = {\n"
             "  phChars: %s,\n" % js_string(PH_CHARS)
             + "  words: %s,\n" % js_string("\n".join(fwd))
             + "  variants: %s,\n" % js_string("\n".join(var))
             + "  common: %s,\n" % js_string(" ".join(common_words))
             + "  counts: %s\n" % json.dumps({"words": len(fwd), "rev": len(rev_lines)}, sort_keys=True)
             + "};\n")
write_lf(os.path.join(WEB, "data.js"), data_text)

# reverse lexicon is split into its own file: the UI loads it only when the
# user switches to Shavian -> English (or after idle when a service worker can
# cache it), which keeps the first paint from parsing a second 2 MB script.
write_lf(os.path.join(WEB, "reverse.js"),
         "// generated by tools/build_data.py - do not edit\n"
         + "window.SHAVIAN_REVERSE = %s;\n" % js_string("\n".join(rev_lines)))

# ---------------------------------------------------------------- readlex.js
# "word <TAB> rp-bucket us-bucket <TAB> code <TAB> ipa [<TAB> code <TAB> ipa]"
# where code is one ASCII char per Shavian letter (U+10450 -> "0").
readlex = {}
with open(os.path.join(DATA, "readlex.tsv"), encoding="utf-8") as f:
    for line in f:
        cols = line.rstrip("\r\n").split("\t")
        if len(cols) < 5:
            continue
        word = cols[0].lower().replace("\u2019", "'")
        shaw = cols[1].lstrip("\u00b7")
        if not WORD_OK.match(word) or not shaw or any(not 0x10450 <= ord(c) <= 0x1047F for c in shaw):
            continue
        code = "".join(chr(0x30 + ord(c) - 0x10450) for c in shaw)
        spellings = readlex.setdefault(word, {})
        entry = spellings.setdefault(code, [0, len(spellings), cols[3]])
        entry[0] += int(cols[4] or 0)

rl_lines = []
for w in sorted(readlex):
    items = sorted(readlex[w].items(), key=lambda kv: (-kv[1][0], kv[1][1]))
    total = sum(v[0] for _, v in items)
    parts = [w, B36[bucket(total)] + B36[bucket(freq.get(w, 0))]]
    for code, (_, _, ipa) in items:
        parts += [code, ipa]
    rl_lines.append("\t".join(parts))
print("readlex words: %d" % len(rl_lines))
write_lf(os.path.join(WEB, "readlex.js"),
         "// generated by tools/build_data.py - do not edit\n"
         + "window.SHAVIAN_READLEX = %s;\n" % js_string("\n".join(rl_lines)))

for name in ("tables.js", "data.js", "reverse.js", "readlex.js"):
    p = os.path.join(WEB, name)
    print("%-10s %8.1f KB" % (name, os.path.getsize(p) / 1024))

# --------------------------------------------------------- build id for the SW
# Hash every browser asset so the service worker cache name changes whenever
# anything user-visible changes.
ROOT = os.path.dirname(HERE)
ASSETS = [
    "index.html", "manifest.webmanifest",
    "web/tables.js", "web/lts.js", "web/numbers.js", "web/phonetics.js", "web/g2p.js",
    "web/data.js", "web/reverse.js", "web/engine.js", "web/app.js", "web/i18n.js",
    "web/lang-detect.js", "web/styles.css",
    "web/theme.js", "web/motion.js", "web/readlex.js",
]
h = hashlib.sha1()
for rel in ASSETS:
    with open(os.path.join(ROOT, rel), "rb") as af:
        # normalise line endings so the build id is identical on Windows and Linux
        payload = af.read().replace(b"\r\n", b"\n")
        h.update(rel.encode("utf-8") + b"\0" + payload + b"\0")
build_id = h.hexdigest()[:12]
sw_path = os.path.join(ROOT, "sw.js")
sw_src = open(sw_path, encoding="utf-8").read()
sw_new = re.sub(r'var CACHE = "shavian-[^"]*";', 'var CACHE = "shavian-%s";' % build_id, sw_src, count=1)
if sw_new == sw_src and ('var CACHE = "shavian-%s";' % build_id) not in sw_src:
    raise SystemExit("sw.js cache placeholder not found")
if sw_new != sw_src:
    write_lf(sw_path, sw_new)
print("build id  %s" % build_id)