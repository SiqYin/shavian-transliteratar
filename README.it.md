<!-- lang-switch:start -->
<div align="center">
    <p><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.de.md">Deutsch</a> · <b>Italiano</b></p>
</div>
<!-- lang-switch:end -->

<div align="center">
    <h1>𐑖𐑱𐑝𐑾𐑯 Traslitteratore shaviano</h1>
    <p><b>Testo inglese ⇄ alfabeto shaviano, tutto nel browser.</b></p>
    <p>Nessun server, nessuna compilazione per l'utente, nessun account.</p>
</div>

---

## App web

**→ [https://siqyin.github.io/shavian-transliteratar/](https://siqyin.github.io/shavian-transliteratar/)** — installabile come app offline (PWA) su desktop e Android. Installer/portable Windows e APK Android nelle [Release](https://github.com/SiqYin/shavian-transliteratar/releases).

## Funzionalità

- Inglese → shaviano con [CMUdict](https://github.com/cmusphinx/cmudict) (versione bloccata in `data/sources.lock.json`), in modalità **General American** e **inglese britannico (non rotico)**. La modalità britannica converte i fonemi americani con uno strato fonologico britannico (insiemi lessicali LOT/CLOTH/BATH, r di collegamento, legature NEAR/SQUARE/NORTH/START, eccezioni `-urry`); regole ed eccezioni in `docs/design.md`.
- Output **AFI largo** con accenti in entrambe le modalità; AFI e shaviano nascono dagli stessi token fonologici e non possono discordare.
- Shaviano → inglese: **decoder di Viterbi** pesato per frequenza (lettura a parola intera, candidati del dizionario, segmenti sconosciuti riscritti), mantenendo punteggiatura, trattini e testo misto.
- L'output inverso ripristina la maiuscola a inizio frase, `I` e la maiuscola segnalata dai **namer dot**; gli acronimi puntati (`U.S.`) vengono compitati.
- Parole fuori dizionario: regole **grafemma → fonema** guidate dai dati (`web/lts.js`) con accento e riduzione vocalica automatici; `tools/eval_g2p.js` ne misura la qualità su parole CMUdict tenute da parte (≈30 % di corrispondenza fonemica esatta in quel campione ricco di nomi propri; è un ripiego euristico, non un dizionario di pronuncia).
- **Sigle fuori dizionario** (2–4 maiuscole come `RP`, `ATM`, ticker sconosciuti e forme puntate) compitate con i nomi delle lettere; una breve lista di sigle-parola (`NASA`, `NATO`, `AIDS`, …) resta pronunciata come parola.
- Numeri: cardinali di qualsiasi lunghezza (esatti, su stringa), ordinali (`1st`, `21st`), anni (`1905`, `2000`, `2024`), decimali letti cifra per cifra, orari (`3:45`), frazioni (`3/4`), valuta (`$5.50`), percentuali, negativi, codici `007`, versioni puntate.
- Cinque abbreviazioni classiche (`the`, `of`, `and`, `to`, `for`), namer dot opzionali, varianti di pronuncia per pezzo (anche parole con trattino: `read`, `record`, `live`…).
- Interfaccia in **8 lingue**: English, 简体中文, 繁體中文, 日本語, Français, Español, Deutsch, Italiano.
- PWA offline con cache versionata (l'id di build è scritto in `sw.js` da `tools/build_data.py`), token di parola accessibili da tastiera, schede e aree di stato ARIA.
- Interfaccia Material You: temi chiaro / scuro, effetto vetro smerigliato, animazioni a bolle e pagina dell’alfabeto per categorie.

## Esecuzione locale

```bash
python -m http.server 8000   # → http://127.0.0.1:8000/
```

## Rilevamento automatico della lingua

- **Pagina web**: geo-IP (`ipwho.is` / `get.geojs.io` / `api.country.is`, in ordine di ripiego). Cina continentale → 简体中文; Hong Kong/Macao/Taiwan → 繁體中文; Giappone → 日本語; paesi francofoni → Français; Germania/Austria/Liechtenstein → Deutsch; paesi con spagnolo o portoghese ufficiale → Español; Italia/San Marino/Vaticano → Italiano. Paesi anglofoni, regioni non assegnate e paesi con **due o più** lingue ufficiali candidate (Svizzera, Belgio, Lussemburgo, Canada, Camerun…) → inglese.
- **App installata**: prima la lingua di sistema; il geo-IP solo se non è una delle otto lingue.
- La scelta manuale è salvata in una chiave dedicata `shavian-lang-manual` e vince sempre; l'esito del geo-IP non viene salvato come scelta manuale.
- La pagina contatta fino a tre servizi pubblici di geo-IP all'avvio; la CSP elenca esattamente quegli host. Nessun server proprio.

## Test

```bash
npm test                        # motore + regressioni + regole lingua + i18n + valutazione G2P
node tests/test.js
node tests/test_regressions.js
node tests/test_lang.js
node tests/test_i18n.js
node tools/eval_g2p.js 25
```

## Pipeline dei dati

```bash
python tools/fetch_data.py   # scarica CMUdict bloccato (sha256 verificato)
python tools/fetch_aux.py    # scarica lista di frequenze e font bloccati (sha256 verificato)
python tools/build_data.py   # genera web/tables.js, data.js, reverse.js e scrive l'id di build in sw.js
```

I file generati sono versionati; fonti, URL, commit e SHA-256 sono in `data/sources.lock.json`. La build è deterministica ed è verificata dalla CI.

## Struttura

| Percorso | Uso |
| --- | --- |
| `index.html`, `sw.js`, `manifest.webmanifest` | Pagina (CSP), cache offline, manifest PWA |
| `web/engine.js` | Pipeline: tokenizzazione, lessico, conversione diretta/inversa, segmenti |
| `web/phonetics.js` | Strato ARPABET / fonemi britannici → shaviano + AFI |
| `web/g2p.js`, `web/lts.js` | Matcher grafema-fonema e accento; dati delle regole |
| `web/numbers.js` | Numeri (cardinali, ordinali, anni, decimali, orari, frazioni) |
| `web/tables.js`, `web/data.js`, `web/reverse.js` | Tabelle e lessici generati; `reverse.js` caricato in modo differito |
| `web/i18n.js`, `web/lang-detect.js`, `web/app.js`, `web/styles.css` | Interfaccia |
| `tools/`, `data/`, `tests/` | Script, dati sorgente, test Node |
| `electron-main.js`, `android/` | Involucri desktop e Android |
| `licenses/`, `THIRD_PARTY_NOTICES.md` | Testi di licenza e attribuzioni |

## Limiti noti

- Gli omofoni (`sells`/`cells`, `would`/`wood`) sono risolti per frequenza; i nomi propri senza namer dot restano minuscoli.
- La modalità britannica è una conversione per regole e insiemi lessicali con una piccola lista di eccezioni; parole rare e nomi propri possono mancare una vocale britannica specifica.
- Regole LTS e accento sono un ripiego euristico monitorato da `tools/eval_g2p.js`.
- Il browser analizza `web/data.js` (≈ 2,4 MB) e, su richiesta, `web/reverse.js` (≈ 2,2 MB); vedere `docs/design.md`.

## Licenza

Codice: [MIT](LICENSE). Dati: CMUdict (licenza BSD), FrequencyWords (CC BY-SA 4.0), Noto Sans Shavian (SIL OFL 1.1) — testi integrali in `licenses/`, dettagli in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
