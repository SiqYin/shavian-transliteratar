<!-- lang-switch:start -->
<div align="center">
    <p><b>English</b> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a></p>
</div>
<!-- lang-switch:end -->

<div align="center">
    <h1>𐑖𐑱𐑝𐑾𐑯 Shavian Transliteratar</h1>
    <p><b>English text ⇄ Shavian alphabet, running entirely in your browser.</b></p>
    <p>No backend, no build step for end users, no account.</p>
</div>

---

## Web app

**→ [https://siqyin.github.io/shavian-transliteratar/](https://siqyin.github.io/shavian-transliteratar/)**

The same page installs as an offline app (PWA) on desktop and Android.

## Downloads

Grab the **Windows installer / portable exe** and the **Android APK** from [Releases](https://github.com/SiqYin/shavian-transliteratar/releases). Both are offline apps bundling the full CMUdict lexicon.

## Features

- English → Shavian via [CMUdict](https://github.com/cmusphinx/cmudict) (pinned in `data/sources.lock.json`), in **General American** and **British English (non-rhotic)** modes.
  The UK mode maps CMUdict's American phonemes through a UK phoneme layer (LOT/CLOTH/BATH lexical sets, linking r, NEAR/SQUARE/NORTH/START ligatures, `-urry` exceptions) and documents its exceptions in `docs/design.md`.
- **IPA** output with stress marks in both modes; the IPA line is generated from the same phoneme tokens as the Shavian line, so the two always agree.
- Shavian → English with a frequency-weighted **Viterbi decoder** over the reverse lexicon (whole-word readings, dictionary candidates, unknown segments respelled), preserving punctuation and hyphens.
- Reverse output restores sentence capitalisation, `I`, and the capitalisation signalled by **namer dots**; dotted initialisms (`U.S.`) are spelled out.
- Out-of-dictionary words use data-driven **letter-to-sound rules** (`web/lts.js`) with automatic stress assignment and vowel reduction. Rule accuracy is measured by `tools/eval_g2p.js` against held-out CMUdict words (≈30% exact phoneme match on that name-heavy sample; it is a heuristic fallback, not a pronunciation dictionary).
- Out-of-dictionary **initialisms** (all-caps words of 2–4 letters such as `RP`, `ATM`, unknown tickers, plus dotted forms) are spelled out as letter names; a small list of acronym-words (`NASA`, `NATO`, `AIDS`, …) stays word-pronounced.
- Numbers: cardinals of any length (exact, string-based), ordinals (`1st`, `21st`), years (`1905`, `2000`, `2024`), decimals read digit by digit, times (`3:45`), fractions (`3/4`), currency (`$5.50`), percent, negative numbers, `007`-style codes and dotted versions.
- Five classic Shavian abbreviations (`the`, `of`, `and`, `to`, `for`), optional namer dots for proper names, per-piece pronunciation variants (`read`, `record`, `live`, …) for hyphenated words too.
- Interface in **8 languages**: English, 简体中文, 繁體中文, 日本語, Français, Español, Deutsch, Italiano.
- Offline-capable installable PWA with versioned cache (build id is stamped into `sw.js` by `tools/build_data.py`), keyboard-accessible word tokens and ARIA tabs/status regions.
- Material You interface with light / dark themes, glass surfaces, bubble motion and a browsable alphabet page.

## Run locally

```bash
python -m http.server 8000
# → http://127.0.0.1:8000/
```

Nothing needs to be installed to use the web app.

## Automatic language detection

- **Web page:** geo-IP decides (`ipwho.is` / `get.geojs.io` / `api.country.is`, each tried only as a fallback). Mainland China → 简体中文; Hong Kong / Macau / Taiwan → 繁體中文; Japan → 日本語; French-speaking countries → Français; Germany / Austria / Liechtenstein → Deutsch; countries where Spanish or Portuguese is an official language → Español; Italy / San Marino / Vatican City → Italiano. English-speaking countries, unassigned regions, and countries with **two or more** of the candidate official languages (Switzerland, Belgium, Luxembourg, Canada, Cameroon, …) fall back to English.
- **Installed app (desktop / Android):** the system UI language is checked first; geo-IP is consulted only when it is not one of the eight offered languages.
- A manual language choice is stored under its own `localStorage` key (`shavian-lang-manual`) and always wins. The language picked by geo-IP is applied without being stored as a manual choice, so it can follow the user's location on later visits.
- The web page contacts up to three public geo-IP services on startup; the app's CSP lists exactly those three hosts. There is no server of our own.

## Tests

```bash
npm test                  # engine + regressions + language rules + i18n + G2P evaluation
node tests/test.js        # engine: spelling, IPA, UK, reverse, round trips, initialisms, namer dots
node tests/test_regressions.js  # audit regressions: numbers, punctuation, UK, LTS, reverse, robustness
node tests/test_lang.js   # geo-IP and system-language mapping rules
node tests/test_i18n.js   # all 8 locales define the same keys and placeholders
node tools/eval_g2p.js 25 # held-out LTS/stress metrics against CMUdict
```

## Data pipeline

```bash
python tools/fetch_data.py   # download the pinned CMUdict (sha256 verified)
python tools/fetch_aux.py    # download the pinned frequency list + Shavian webfont (sha256 verified)
python tools/build_data.py   # generate web/tables.js, web/data.js, web/reverse.js and stamp sw.js
```

Generated files are committed, so end users never need Python. Provenance, URLs, commits and SHA-256 checksums live in `data/sources.lock.json`; `tools/build_data.py` is deterministic and CI checks that regenerating produces no diff. `tools/verify_chars.py` checks the 48 Shavian character codes against Unicode names.

## Layout

| Path | Purpose |
| --- | --- |
| `index.html`, `sw.js`, `manifest.webmanifest` | Page (with CSP), offline cache, PWA manifest |
| `web/engine.js` | Pipeline: tokenisation, lexicon lookup, forward/reverse conversion, structured segments |
| `web/phonetics.js` | ARPABET / UK phoneme layer → Shavian + IPA (US and UK) |
| `web/g2p.js`, `web/lts.js` | Letter-to-sound matcher + stress assignment; G2P rule data |
| `web/numbers.js` | Number naming (cardinals, ordinals, years, decimals, times, fractions) |
| `web/tables.js` | Generated phoneme/letter tables |
| `web/data.js`, `web/reverse.js` | Generated lexicon; `reverse.js` is loaded lazily on first reverse use |
| `web/i18n.js`, `web/lang-detect.js` | UI translations and automatic language detection |
| `web/app.js`, `web/styles.css` | Browser UI |
| `tools/` | Pinned fetch scripts, data build, G2P evaluation, icon builder, Android build script |
| `data/` | Source dictionary, frequency list, font, `sources.lock.json` |
| `tests/` | Node test suites |
| `electron-main.js`, `android/` | Desktop and Android shells (same static web app) |
| `licenses/`, `THIRD_PARTY_NOTICES.md` | Full third-party license texts and attribution |

## Known limitations

- Reverse spelling is ambiguous for homophones (`sells`/`cells`, `would`/`wood`): the decoder picks the more frequent spelling. Namer dots and sentence position are restored, but un-dotted proper names come out lower-case.
- The UK mode is a rule/lexical-set conversion of CMUdict's American phonemes with a small exception list; rare words and names can miss a UK-specific vowel (`BATH`, `CLOTH`, linking r).
- LTS rules and stress heuristics are a fallback for OOV words/names; `tools/eval_g2p.js` tracks their quality.
- The project is heavily data-driven: `web/data.js` (~2.4 MB) and `web/reverse.js` (~2.2 MB) are parsed by the browser; see `docs/design.md` for the loading strategy.

## License

Code: [MIT](LICENSE). Bundled data: CMUdict (BSD-style), FrequencyWords (CC BY-SA 4.0), Noto Sans Shavian (SIL OFL 1.1) — full texts in `licenses/` and details in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
