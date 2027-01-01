<!-- lang-switch:start -->
<div align="center">
    <p><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <b>Deutsch</b> · <a href="README.it.md">Italiano</a></p>
</div>
<!-- lang-switch:end -->

<div align="center">
    <h1>𐑖𐑱𐑝𐑾𐑯 Shaw-Transliterator</h1>
    <p><b>Englischer Text ⇄ Shaw-Alphabet, vollständig im Browser.</b></p>
    <p>Kein Server, kein Build für Endnutzer, kein Konto.</p>
</div>

---

## Web-App

**→ [https://siqyin.github.io/shavian-transliteratar/](https://siqyin.github.io/shavian-transliteratar/)** — als Offline-App (PWA) auf Desktop und Android installierbar. Windows-Installer/Portable und Android-APK unter [Releases](https://github.com/SiqYin/shavian-transliteratar/releases).

## Funktionen

- Englisch → Shaw über [CMUdict](https://github.com/cmusphinx/cmudict) (Version in `data/sources.lock.json` fixiert), im Modus **General American** und **Britisches Englisch (nicht-rhotisch)**. Der UK-Modus bildet die US-Phoneme über eine britische Phonemschicht ab (LOT/CLOTH/BATH-Lexemsets, linking r, NEAR/SQUARE/NORTH/START-Ligaturen, `-urry`-Ausnahmen); Regeln und Ausnahmen in `docs/design.md`.
- **Breite IPA-Ausgabe** mit Betonungszeichen in beiden Modi; IPA und Shaw werden aus denselben Phonem-Tokens erzeugt und können nicht auseinanderlaufen.
- Shaw → Englisch: frequenzgewichteter **Viterbi-Decoder** über das Rückwärtslexikon (Ganzwortlesarten, Wörterbuchkandidaten, neu buchstabierte unbekannte Abschnitte); Satzzeichen, Bindestriche und gemischter Text bleiben erhalten.
- Die Rückrichtung stellt Großschreibung am Satzanfang, `I` und die durch **Namer Dots** markierte Großschreibung wieder her; gepunktete Abkürzungen (`U.S.`) werden buchstabiert.
- Wörter außerhalb des Wörterbuchs: datengetriebene **Buchstaben-zu-Laut-Regeln** (`web/lts.js`) mit automatischer Betonung und Vokalreduktion; `tools/eval_g2p.js` misst die Qualität an zurückgehaltenen CMUdict-Wörtern (≈30 % exakte Phonemtreffer in dieser namenlastigen Stichprobe; heuristischer Notbehelf, kein Aussprachewörterbuch).
- **Initialwörter außerhalb des Wörterbuchs** (2–4 Großbuchstaben wie `RP`, `ATM`, unbekannte Ticker sowie gepunktete Formen) werden als Buchstabennamen buchstabiert; eine kleine Liste von Wort-Akronymen (`NASA`, `NATO`, `AIDS`, …) wird weiterhin als Wort ausgesprochen.
- Zahlen: beliebig lange Kardinalzahlen (exakt, stringbasiert), Ordinalzahlen (`1st`, `21st`), Jahreszahlen (`1905`, `2000`, `2024`), Ziffer-für-Ziffer gelesene Dezimalzahlen, Uhrzeiten (`3:45`), Brüche (`3/4`), Währung (`$5.50`), Prozent, negative Zahlen, `007`-Codes, Punkt-Versionen.
- Fünf klassische Shaw-Abkürzungen (`the`, `of`, `and`, `to`, `for`), optionale Namer Dots, Aussprachevarianten pro Bestandteil (auch bei Bindestrichwörtern: `read`, `record`, `live` …).
- Oberfläche in **8 Sprachen**: English, 简体中文, 繁體中文, 日本語, Français, Español, Deutsch, Italiano.
- Offline-fähige PWA mit versioniertem Cache (Build-ID schreibt `tools/build_data.py` in `sw.js`), per Tastatur erreichbare Wort-Tokens, ARIA-Tabs und Statusbereiche.
- Material-You-Oberfläche mit hellem / dunklem Design, Milchglaseffekt, Blasenanimationen und einer Alphabetseite nach Kategorien.

## Lokal ausführen

```bash
python -m http.server 8000   # → http://127.0.0.1:8000/
```

## Automatische Spracherkennung

- **Webseite**: Geo-IP (`ipwho.is` / `get.geojs.io` / `api.country.is`, jeweils als Fallback). Festlandchina → 简体中文; Hongkong/Macau/Taiwan → 繁體中文; Japan → 日本語; französischsprachige Länder → Français; Deutschland/Österreich/Liechtenstein → Deutsch; Länder mit Spanisch oder Portugiesisch als Amtssprache → Español; Italien/San Marino/Vatikan → Italiano. Englischsprachige Länder, nicht zugeordnete Regionen und Länder mit **zwei oder mehr** Kandidaten-Amtssprachen (Schweiz, Belgien, Luxemburg, Kanada, Kamerun …) fallen auf Englisch zurück.
- **Installierte App**: Zuerst wird die Systemsprache geprüft; Geo-IP nur, wenn sie keine der acht Sprachen ist.
- Manuelle Auswahl wird unter dem eigenen Schlüssel `shavian-lang-manual` gespeichert und gilt immer; das Geo-IP-Ergebnis wird nicht als manuelle Auswahl gespeichert.
- Die Seite kontaktiert beim Start bis zu drei öffentliche Geo-IP-Dienste; die CSP listet genau diese Hosts. Kein eigener Server.

## Tests

```bash
npm test                        # Engine + Regressionen + Sprachregeln + i18n + G2P-Bewertung
node tests/test.js
node tests/test_regressions.js
node tests/test_lang.js
node tests/test_i18n.js
node tools/eval_g2p.js 25
```

## Datenpipeline

```bash
python tools/fetch_data.py   # lädt fixiertes CMUdict (sha256 geprüft)
python tools/fetch_aux.py    # lädt fixierte Frequenzliste und Schrift (sha256 geprüft)
python tools/build_data.py   # erzeugt web/tables.js, data.js, reverse.js und schreibt die Build-ID in sw.js
```

Erzeugte Dateien sind eingecheckt; Herkunft, URLs, Commits und SHA-256 stehen in `data/sources.lock.json`. Der Build ist deterministisch und wird von der CI geprüft.

## Struktur

| Pfad | Zweck |
| --- | --- |
| `index.html`, `sw.js`, `manifest.webmanifest` | Seite (CSP), Offline-Cache, PWA-Manifest |
| `web/engine.js` | Pipeline: Tokenisierung, Lexikon, Hin-/Rückwandlung, Segmente |
| `web/phonetics.js` | ARPABET-/UK-Phonemschicht → Shaw + IPA |
| `web/g2p.js`, `web/lts.js` | Graphem-Phonem-Matcher, Betonung; Regeldaten |
| `web/numbers.js` | Zahlwörter (Kardinal, Ordinal, Jahre, Dezimal, Uhrzeit, Brüche) |
| `web/tables.js`, `web/data.js`, `web/reverse.js` | Erzeugte Tabellen/Lexika; `reverse.js` lädt verzögert |
| `web/i18n.js`, `web/lang-detect.js`, `web/app.js`, `web/styles.css` | Oberfläche |
| `tools/`, `data/`, `tests/` | Skripte, Quelldaten, Node-Tests |
| `electron-main.js`, `android/` | Desktop- und Android-Hülle |
| `licenses/`, `THIRD_PARTY_NOTICES.md` | Lizenztexte und Zuordnungen |

## Bekannte Grenzen

- Homophone (`sells`/`cells`, `would`/`wood`) werden nach Frequenz aufgelöst; Eigennamen ohne Namer Dot bleiben klein geschrieben.
- Der UK-Modus ist eine Regel-/Lexemset-Konvertierung mit kleiner Ausnahmeliste; seltene Wörter und Namen können bei einem britischen Vokal abweichen.
- LTS-Regeln und Betonung sind ein heuristischer Notbehelf, dessen Qualität `tools/eval_g2p.js` verfolgt.
- Der Browser analysiert `web/data.js` (≈ 2,4 MB) und bei Bedarf `web/reverse.js` (≈ 2,2 MB); siehe `docs/design.md`.

## Lizenz

Code: [MIT](LICENSE). Daten: CMUdict (BSD-artig), FrequencyWords (CC BY-SA 4.0), Noto Sans Shavian (SIL OFL 1.1) — Volltexte in `licenses/`, Details in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
