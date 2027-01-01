# Design notes

This document records the conventions and internal contracts that the code and
tests rely on. It is the reference for changes to `web/engine.js`,
`web/phonetics.js`, `web/g2p.js` and the data pipeline.

## 1. Pipeline and token model

`textToShavian()` and `shavianToEnglish()` both return a **structured token
stream** in addition to their legacy fields:

```js
textToShavian(text, opts) -> {
  shavian, ipa, unknown,
  words: [word],
  segments: [{ text, word? }]      // text concat === shavian
}

shavianToEnglish(text, opts) -> {
  english, anyGuess,
  words: [word],
  segments: [{ text, word? }]      // text concat === english
}
```

The UI renders `segments` directly (`web/app.js: renderSegments`) and never
re-tokenises rendered output. Every non-whitespace token, including raw numbers
that cannot be interpreted, owns a `word` object or is explicitly punctuation,
so word metadata can never shift onto a neighbouring token.

A `word` entry has: `src`, `shavian`, `ipa`, `status`
(`dict | guess | spell | abbrev | num | mixed`), `proper`, `pieces[]` (one
entry per hyphen part with its own `shavian`, `ipa`, `status`, `phones`,
`variants`, `chosen`), and for numbers `spoken`; for the reverse direction it
has `text`, `homophones[]`, `segments[]`, `segmented`.

## 2. Text normalisation and tokenisation

- Latin letters with diacritics are folded for lookup with NFD + stripping
  combining marks and a small map (`æ→ae`, `œ→oe`, `ß→ss`, `ø→o`, `ł→l`,
  `đ/ð→d`, `þ→th`, `ı→i`). `café` therefore uses the `cafe` lexicon entry.
- Apostrophes `‘ ’ ʼ` are unified to `'` before lookup.
- Token classes: dotted initialisms (`U.S.`), leading-apostrophe contractions
  (`'em`, `'n'`), words with internal `'` or `-`, numbers
  (`\d+(?:[.,:/]\d+)*` plus an optional `st|nd|rd|th`), whitespace, and single
  punctuation characters.
- Sentence starts (for `nameAtStart`) reset after `. ! ? ; : — –` and after a
  newline. Nameless tokens such as quotes do not consume the first-word slot.
- Namer dot heuristic: a word starting with an upper-case letter gets a dot
  when it is mid-sentence, except the pronoun contractions `I`, `I'm`, `I'll`,
  `I've`, `I'd`. Sentence-initially it gets a dot only for ALL-CAPS initialisms
  or when `nameAtStart` is on and the word is not in the 3000-word common list
  (rank > 500). This is a heuristic, not a named-entity recogniser.

## 3. Numbers (`web/numbers.js`)

All integer arithmetic is done on digit strings; values beyond
`Number.MAX_SAFE_INTEGER` are still read exactly. Scales cover up to decillion;
longer digit strings fall back to digit-by-digit reading.

| Form | Example | Reading |
| --- | --- | --- |
| ordinal | `21st`, `100th` | twenty-first, one hundredth |
| decimal | `3.14` | three point one four (digit by digit) |
| grouped | `1,000,000` | one million |
| year | `1900`, `1905`, `2000`, `2005`, `2024` | nineteen hundred, nineteen oh five, two thousand, twenty oh five, twenty twenty-four |
| time | `3:45`, `3:00`, `3:05` | three forty-five, three o'clock, three oh five |
| fraction | `3/4`, `1/2` | three quarters, one half |
| multi-dot | `1.2.3` | one point two point three |
| code | `007` | zero zero seven |
| money | `$5.50` | five dollars and fifty cents |
| other | `5%`, `-5` | five percent, minus five |

`1,2,3` is not a valid grouping: the token is preserved verbatim, marked
`status:"num", raw:true`, and still owns a word entry so UI pairing stays
aligned.

## 4. Phonetics and the UK layer (`web/phonetics.js`)

`phonesToIPA(phones, mode, word)` and `phonesToShavian(phones, mode, word)` use
the same phoneme token sequence, so the Shavian and IPA lines of one mode can
never disagree. US mode maps CMUdict ARPABET directly (`ER → Array 𐑼`,
`AH0 → Ado`, `Y UW → Yew`).

UK mode converts the US phoneme list into **UK phoneme tokens** (KIT, DRESS,
TRAP, BATH, LOT, THOUGHT, STRUT, FOOT, GOOSE, FLEECE, FACE, PRICE, CHOICE,
GOAT, MOUTH, COMMA, NURSE, NEAR, SQUARE, START, NORTH) plus consonants. Each
token maps to one Shavian letter/ligature and one IPA string.

Rules (see `ukTokens()`):

- `YR + vowel`: linking r is kept; word-final r is dropped unless a ligature
  represents it.
- `AA R` → START (`Are`) word-finally, LOT + r before a vowel (`sorry` → ˈsɒɹi).
- `EH R` → SQUARE (`Air`) word-finally, DRESS + r before a vowel (`very` → ˈveɹi).
- `IH R` → NEAR (`Ear`) word-finally; before a vowel, KIT + r (`spirit`,
  `mirror`) except words in `UK_NEAR_R` (`period`, `serious`, `hero`, `zero`,
  `experience`, …) which take NEAR + r.
- `IY R` → NEAR word-finally, FLEECE + r before a vowel.
- `AO R` → NORTH (`Or`) word-finally; `AO` otherwise THOUGHT unless the word is
  in `UK_CLOTH` (dog, gone, off, long, …) which use LOT.
- `UH R` word-finally → FOOT + schwa (`tour`); before a vowel FOOT + r
  (`tourist`).
- `AA` and `AE` use LOT/TRAP unless the word is in `UK_BATH` (ask, bath, can't,
  dance, class, father, …) which take BATH (`Ah`). This is a curated word list,
  not a phonological rule.
- `ER` stressed → NURSE (`Err`), unstressed `ER0`/`AXR` → COMMA.
- Words in `UK_PHONE_OVERRIDES` (`hurry`, `worry`, `courage`, `current`, …) get
  a US phone rewrite before conversion so `/ʌr/` is represented.
- Unstressed `IY0` uses short IPA `i` (happy vowel).

Limitations: rare words and names outside the exception lists can miss a
UK-specific vowel. The lists are deliberately small, reviewable and covered by
regression tests.

## 5. IPA conventions

Broad phonemic transcription: stress marks `ˈ` / `ˌ` are placed at the onset of
the stressed syllable (split with the onset-cluster heuristic in
`onsetSplit`). Syllabic consonants are written as `ə` + consonant (CMUdict
already supplies `AH0`), no allophonic detail, no syllabic diacritics. `ɹ`, `ɡ`,
`ɚ` are used; long vowels are marked `ː` when stressed (`AA AO IY UW` and the
UK long tokens). Word-level IPA in the sentence line is wrapped per word
(`/.../ /.../`); multi-word number readings are wrapped as one group.

## 6. Letter-to-sound and stress (`web/lts.js`, `web/g2p.js`)

Rules are `[leftRegex, text, rightRegex, phones]`. At each position the matcher
picks the **longest** matching `text` (ties → earlier rule); `leftRegex` is
tested against the already-consumed prefix anchored at its end, `rightRegex`
against the unconsumed suffix anchored at its start. This makes single-letter
rules unable to shadow digraphs.

After rule matching, `applyStress()` assigns a primary stress (suffix tables for
final/penult/antepenult stress, name endings, and an unstressed-prefix shift
only when followed by a consonant+vowel onset), optional secondary stress, and
reduces unstressed lax vowels (`AE EH AA AO UH`) to schwa. Unstressed `IH`,
`IY`, `ER` and tense vowels keep their quality.

`tools/eval_g2p.js` feeds every Nth CMUdict word through `lts()` as if it were
OOV and reports exact phoneme match, edit distance, primary-stress accuracy and
the share of words with no stressed vowel. Current baseline on every 25th word
(4,572 mostly proper-name entries): 29.6 % exact phones, 1.35 average edit
distance, 96.0 % stress accuracy on exact matches, 0.15 % words without stress.
This is a regression metric, not a promise of dictionary-quality G2P.

## 7. Reverse decoding (`web/engine.js`)

- The reverse lexicon is a trie over phone-key characters. Each terminal node
  holds up to 4 candidates sorted by a log-scaled frequency bucket.
- Shavian characters map to ordered phone-key options (`T.sh2ph`); e.g. `Ah`
  tries `AA` first and `AE` second, `On` tries `AA, AH, UH`.
- Whole-word match: all complete readings are enumerated through the trie; the
  highest `bucket + (primary reading ? 2 : 0)` wins. The primary-reading bonus
  keeps `fox` (`AA`, bucket 12) ahead of `facts`/`fax` (`AE`), while a much more
  frequent secondary reading can still win (`bath` as UK BATH).
- No whole-word match: Viterbi over character positions. Dictionary edges cost
  `bucket * 0.85 - 3`; skipping an unknown character costs `-8` per phone and
  the character's first reading is respelled as one piece.
- Output is recased (default): sentence start after `.!?`, standalone `i` /
  `i'...` → `I`, and namer dots capitalize the next Shavian run. Latin runs are
  preserved verbatim. Punctuation, hyphens and em dashes are preserved.
- Homophones are inherently ambiguous and resolved by frequency; the chosen word
  exposes `homophones[]` and `segments[]` for the UI.

## 8. Data pipeline and loading

`data/sources.lock.json` pins CMUdict, the FrequencyWords list and the Noto
Sans Shavian font by URL, commit and SHA-256; `tools/fetch_data.py` and
`tools/fetch_aux.py` refuse mismatching downloads. `tools/build_data.py` is
deterministic and writes:

- `web/tables.js` — phoneme/letter tables;
- `web/data.js` — forward lexicon, variants, common list, counts (~2.4 MB);
- `web/reverse.js` — reverse lexicon string (~2.2 MB), loaded lazily by the
  UI only when the reverse tab is used (or prefetched after idle when a
  service worker can cache it);
- `sw.js` cache id — a 12-hex SHA-1 over all browser assets; CI rebuilds and
  checks `git diff --exit-code`.

Service worker: install caches only the small shell; `data.js` and `reverse.js`
are cached by the fetch handler (stale-while-revalidate with a build-versioned
cache name). Older `shavian-*` caches are deleted on activate.

## 9. Interface and motion

- `web/theme.js` runs before first paint and applies `localStorage.shavian-theme`
  or the system scheme.
- `web/motion.js` holds every motion primitive (`reveal`, sliding segment
  bubble, ripple, burst, drifting bubbles, view transitions). All of them are
  no-ops under `prefers-reduced-motion`.
- The CSP forbids inline style attributes in markup, so dynamic styles are set
  through the CSSOM only.
- The Android shell exposes `SHAVIAN_SHELL.setDark(boolean)` so the system bars
  follow the page theme.

## 10. Privacy and security

- The page makes no network requests except the three geo-IP endpoints listed
  in the CSP (`ipwho.is`, `get.geojs.io`, `api.country.is`); the font is
  local-only. Manual language choice lives in `localStorage.shavian-lang-manual`;
  automatic detection is not stored as a manual choice.
- CSP: `default-src 'self'` plus explicit `connect-src` for the three geo-IP
  hosts (and `file:` sources for the desktop shell).
- Electron: `contextIsolation` on, `nodeIntegration` off, sandbox on, external
  navigation blocked except the bundled `index.html`, `window.open` goes to the
  system browser, single-instance lock.
- Android: assets are served by `WebViewAssetLoader` under
  `https://appassets.androidplatform.net/assets/www/`; file access is disabled;
  external https links open in the system browser; cleartext traffic off.
- Dictionary lookups use `Map` / null-prototype objects; no user string is ever
  used as a plain-object key.
