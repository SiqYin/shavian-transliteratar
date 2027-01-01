# Third-Party Notices

This project bundles the following third-party data and assets. The full
license texts are included under `licenses/`.

## CMU Pronouncing Dictionary (CMUdict)

- File: `data/cmudict.dict` (source), derived lexicon in `web/data.js` and
  `web/reverse.js`
- Source: https://github.com/cmusphinx/cmudict (pinned commit in
  `data/sources.lock.json`)
- License: CMUdict BSD-style license — full text in
  `licenses/CMUdict-LICENSE.txt`

```
Copyright (C) 1993-2015 Carnegie Mellon University. All rights reserved.
```

The full copyright notice, conditions and disclaimer are reproduced verbatim in
`licenses/CMUdict-LICENSE.txt`.

## Read Lexicon (ReadLex)

- File: `data/readlex.tsv` (source), derived lexicon in `web/readlex.js`
- Source: https://github.com/Shavian-info/readlex (pinned commit in
  `data/sources.lock.json`)
- License: MIT, Copyright (c) 2024 Shavian-info — full text in
  `licenses/ReadLex-LICENSE.txt`

## Noto Sans Shavian

- File: `data/noto-sans-shavian.woff2`
- Copyright 2022 The Noto Project Authors (https://github.com/notofonts/shavian)
- License: SIL Open Font License, Version 1.1 — full text in
  `licenses/OFL-1.1.txt`

## FrequencyWords (word-frequency list)

- File: `data/freq_en.txt` (source); frequency buckets and the common-word
  ranking in `web/data.js` and `web/reverse.js` are derived from it.
- Source: https://github.com/hermitdave/FrequencyWords (pinned commit in
  `data/sources.lock.json`), list `content/2018/en/en_50k.txt`
- Upstream data: OpenSubtitles2018 (http://opus.nlpl.eu/OpenSubtitles2018.php)
- License: Creative Commons Attribution-ShareAlike 4.0 International
  (CC BY-SA 4.0) — full text in `licenses/CC-BY-SA-4.0.txt`

Attribution: FrequencyWords by Hermit Dave, derived from the OpenSubtitles2018
corpus. Modifications: the list was lower-cased, de-duplicated, reduced to a
log-scaled frequency bucket per word for the reverse lexicon, and its top 3000
entries are stored as the common-word ranking. The derived frequency buckets
and common-word ranking are likewise provided under CC BY-SA 4.0. The code of
this project remains under the MIT License (see `LICENSE`).

## Wikipedia reference texts

Earlier versions of this repository downloaded and committed two Wikipedia
pages as reference material. They were never read by the build script and have
been removed.
