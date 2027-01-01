# Changelog

## 1.0.0 — two spelling standards

- Choose between the **ReadLex** standard and **General American** spelling, in
  both directions. The old rule-based British mode is replaced by ReadLex.
- Fixed American spellings: r-coloured vowels use their ligatures (𐑒𐑸 “car”,
  not 𐑒𐑭𐑮), the LOT vowel is 𐑪 (𐑣𐑪𐑑 “hot”), unstressed “i” and final “y”
  follow convention, and the five word signs are on by default.
- New data: ReadLex (MIT).

## 0.3.0 — terminology and interface redesign

### Terminology (all 8 languages)

- Reviewed every UI string and README: accent names (General American /
  Received Pronunciation), proper-noun marker, homophones, IPA abbreviations
  (AFI/API), letter classes (“mostly” voiceless / voiced, since 𐑘 𐑙 𐑣 are
  exceptions), Japanese and German wording.
- The Up letter 𐑳 is now documented as /ʌ/ (it was listed as /ʊ/).
- The abbreviation for “and” is now the standard 𐑯 (it was 𐑟), and lone
  abbreviation letters convert back to their words (𐑞 was read as “Th”).

### Interface

- Rebuilt in a Material You style with glass surfaces and drifting bubbles:
  sliding-bubble switches, separate Convert and Alphabet pages, category
  filter, word / letter bottom sheet, custom language menu.
- Light and dark themes with a circular reveal transition.
- Spring animations for every switch, button and panel; reduced-motion
  preferences are respected.
- New app icons. Android: follows the system theme and stays clear of the
  status bar and keyboard on Android 15.

## 0.2.0 — audit remediation

Full audit and remediation of the early prototype. Highlights:

### Correctness

- Numbers were rewritten (`web/numbers.js`): ordinals (`1st` was read as
  "one street"), digit-by-digit decimals (`3.14` was "three point fourteen"),
  grouped integers, years (`1000/1900/2000/2005`), times, fractions, currency,
  percent, negatives, codes, versions, exact large integers (string based).
- Diacritics are folded instead of silently dropped (`café` no longer "cuff").
- Abbreviation lookup no longer leaks `Object.prototype` (`constructor` with
  abbreviations on printed `function Object() { [native code] }`).
- Namer dots no longer mark `I'm/I'll/I've/I'd`; sentence boundaries include
  newlines and `;:—–`.
- All-caps initialisms of 2–4 letters (`US`, `IT`, `ATM`, `RP`, `ZZZ`) are
  spelled; dotted forms (`U.S.`) are supported; known acronym-words (`NASA`)
  stay words.
- UK mode was rebuilt as a UK phoneme token layer: `book/good` use Wool (not
  On), `hot/dog/sorry` use LOT, `very/hurry` keep linking r with the right
  vowel, BATH/CLOTH/NORTH/START/NEAR/SQUARE ligatures, IPA now matches the
  selected accent.
- LTS rules moved to `web/lts.js` with longest-match semantics, correct
  context handling, rebuilt rules (knight, thought, tough, through, enough,
  table, readable, …) and stress assignment/reduction (`web/g2p.js`).
  Evaluation tool added: `tools/eval_g2p.js`.
- Reverse engine: punctuation/hyphens/em dashes/U.S. dots and mixed text are
  preserved; sentence/name capitalisation and `I` are restored; decode is a
  trie + Viterbi decoder with primary-reading priority and whole-piece respell;
  segments/homophones are exposed separately.
- The reverse lexicon (`web/reverse.js`) is loaded lazily; stats no longer
  build it.

### UI, accessibility, performance

- UI renders engine-provided segments (no second tokenizer) so word details
  can no longer shift after raw numbers or mixed text.
- Word tokens are real buttons with arrow/Home/End navigation; tabs expose
  `aria-selected`; live regions moved from the whole output to status lines;
  detail is announced politely.
- Variant switching keeps the detail panel open; sample respects direction and
  options; copy has a fallback and reports failures; boot renders once.
- Input rendering is debounced; lookup/IPA hot paths optimised; manifest uses
  the PNG icons that already existed; PWA cache carries a build hash.

### Data, build, compliance

- Sources pinned by commit + SHA-256 (`data/sources.lock.json`); fetch scripts
  verify hashes; unused Wikipedia dumps removed.
- `D.proper` dead field removed; `android/.gradle` untracked and ignored;
  `package-lock.json` no longer ignored.
- Full third-party texts under `licenses/` and `THIRD_PARTY_NOTICES.md`
  (CMUdict BSD, OFL 1.1, CC BY-SA 4.0 for FrequencyWords-derived data).
- CI workflow runs lint, all test suites, Unicode table verification and a
  build-reproducibility diff.
- Electron hardened (CSP, navigation guard, sandbox, single instance) and
  dependencies updated; CSP meta added to the web page.
- Android shell migrated from `file://` universal file access to
  `WebViewAssetLoader` over HTTPS, external links handled safely, signing
  secrets required for release, `versionCode/versionName` injected by CI,
  SDK/AGP upgraded.
- READMEs rewritten in all 8 languages; design notes in `docs/design.md`.
