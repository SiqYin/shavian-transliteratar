<!-- lang-switch:start -->
<div align="center">
    <p><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.ja.md">日本語</a> · <b>Français</b> · <a href="README.es.md">Español</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a></p>
</div>
<!-- lang-switch:end -->

<div align="center">
    <h1>𐑖𐑱𐑝𐑾𐑯 Translittérateur shavien</h1>
    <p><b>Texte anglais ⇄ alphabet shavien, entièrement dans votre navigateur.</b></p>
    <p>Sans serveur, sans étape de compilation pour l'utilisateur, sans compte.</p>
</div>

---

## Application web

**→ [https://siqyin.github.io/shavian-transliteratar/](https://siqyin.github.io/shavian-transliteratar/)** — installable comme application hors ligne (PWA) sur ordinateur et Android. Les installateurs Windows / version portable et l'APK Android sont dans [Releases](https://github.com/SiqYin/shavian-transliteratar/releases).

## Fonctionnalités

- Anglais → shavien via [CMUdict](https://github.com/cmusphinx/cmudict) (version figée dans `data/sources.lock.json`), en modes **General American** et **anglais britannique (non rhotique)**. Le mode britannique convertit les phonèmes américains par une couche phonologique britannique (ensembles lexicaux LOT/CLOTH/BATH, r de liaison, ligatures NEAR/SQUARE/NORTH/START, exceptions `-urry`) ; exceptions et règles dans `docs/design.md`.
- Sortie **API large** avec accents toniques dans les deux modes ; l'API et le shavien sont générés à partir des mêmes jetons phonologiques et ne peuvent pas diverger.
- Shavien → anglais : **décodeur de Viterbi** pondéré par la fréquence (lecture mot entier, candidats du dictionnaire, segments inconnus ré-orthographiés), conservation de la ponctuation, des tirets et du texte mixte.
- La sortie inverse restaure la majuscule initiale, `I` et la majuscule signalée par les **namer dots** ; les sigles pointés (`U.S.`) sont épelés.
- Mots hors dictionnaire : règles **graphème → phonème** pilotées par les données (`web/lts.js`), accent et réduction vocalique automatiques ; qualité mesurée par `tools/eval_g2p.js` sur des mots CMUdict mis de côté (≈30 % de correspondance phonémique exacte sur cet échantillon riche en noms propres ; c'est un recours heuristique, pas un dictionnaire de prononciation).
- **Sigles hors dictionnaire** (2 à 4 majuscules comme `RP`, `ATM`, tickers inconnus, formes pointées) épelés en noms de lettres ; une petite liste de sigles-mots (`NASA`, `NATO`, `AIDS`, …) reste prononcée comme un mot.
- Nombres : cardinaux de longueur quelconque (exacts, par chaîne), ordinaux (`1st`, `21st`), années (`1905`, `2000`, `2024`), décimales lues chiffre par chiffre, heures (`3:45`), fractions (`3/4`), monnaie (`$5.50`), pourcentages, nombres négatifs, codes `007`, versions pointées.
- Cinq abréviations classiques (`the`, `of`, `and`, `to`, `for`), namer dots optionnels, variantes de prononciation par fragment (y compris mots à tiret : `read`, `record`, `live`…).
- Interface en **8 langues** : English, 简体中文, 繁體中文, 日本語, Français, Español, Deutsch, Italiano.
- PWA hors ligne avec cache versionné (identifiant de build inscrit dans `sw.js` par `tools/build_data.py`), jetons de mots accessibles au clavier, onglets et zones d'état ARIA.
- Interface Material You : thèmes clair / sombre, effets de verre dépoli, animations à bulles et page de l’alphabet par catégorie.

## Exécution locale

```bash
python -m http.server 8000   # → http://127.0.0.1:8000/
```

## Détection automatique de la langue

- **Page web** : géo-IP (`ipwho.is` / `get.geojs.io` / `api.country.is`, en repli successif). Chine continentale → 简体中文 ; Hong Kong/Macao/Taïwan → 繁體中文 ; Japon → 日本語 ; pays francophones → Français ; Allemagne/Autriche/Liechtenstein → Deutsch ; pays où l'espagnol ou le portugais est officiel → Español ; Italie/Saint-Marin/Vatican → Italiano. Pays anglophones, régions non attribuées et pays à **deux langues officielles candidates ou plus** (Suisse, Belgique, Luxembourg, Canada, Cameroun…) → anglais.
- **Application installée** : la langue du système est testée d'abord ; la géo-IP n'est consultée que si elle ne fait pas partie des huit langues.
- Un choix manuel est stocké sous sa propre clé `shavian-lang-manual` et gagne toujours ; le résultat de la géo-IP n'est pas enregistré comme choix manuel.
- La page contacte jusqu'à trois services publics de géo-IP au démarrage ; la CSP liste exactement ces hôtes. Aucun serveur propre.

## Tests

```bash
npm test                        # moteur + régressions + règles de langue + i18n + évaluation G2P
node tests/test.js
node tests/test_regressions.js
node tests/test_lang.js
node tests/test_i18n.js
node tools/eval_g2p.js 25
```

## Pipeline de données

```bash
python tools/fetch_data.py   # télécharge CMUdict figé (sha256 vérifié)
python tools/fetch_aux.py    # télécharge la liste de fréquences et la police figées (sha256 vérifié)
python tools/build_data.py   # génère web/tables.js, web/data.js, web/reverse.js et inscrit l'ID de build dans sw.js
```

Les fichiers générés sont versionnés ; provenances, URL, commits et SHA-256 sont dans `data/sources.lock.json`. La construction est déterministe et vérifiée par la CI.

## Structure

| Chemin | Rôle |
| --- | --- |
| `index.html`, `sw.js`, `manifest.webmanifest` | Page (CSP), cache hors ligne, manifeste PWA |
| `web/engine.js` | Pipeline : jetons, lexique, conversion aller/retour, segments structurés |
| `web/phonetics.js` | Couche ARPABET / phonèmes britanniques → shavien + API |
| `web/g2p.js`, `web/lts.js` | Matcher graphème-phonème, accent ; données de règles |
| `web/numbers.js` | Nombres (cardinaux, ordinaux, années, décimales, heures, fractions) |
| `web/tables.js`, `web/data.js`, `web/reverse.js` | Tables et lexiques générés ; `reverse.js` chargé paresseusement |
| `web/i18n.js`, `web/lang-detect.js`, `web/app.js`, `web/styles.css` | Interface |
| `tools/`, `data/`, `tests/` | Scripts, données sources, tests Node |
| `electron-main.js`, `android/` | Coques bureau et Android |
| `licenses/`, `THIRD_PARTY_NOTICES.md` | Textes de licence et attributions |

## Limites connues

- Les homophones (`sells`/`cells`, `would`/`wood`) sont départagés par fréquence ; les noms propres sans namer dot restent en minuscules.
- Le mode britannique est une conversion par règles et ensembles lexicaux avec une petite liste d'exceptions ; mots rares et noms propres peuvent échapper à un phonème britannique spécifique.
- Les règles LTS et l'accent sont un recours heuristique suivi par `tools/eval_g2p.js`.
- Le navigateur analyse `web/data.js` (≈ 2,4 Mo) et, à la demande, `web/reverse.js` (≈ 2,2 Mo) ; voir `docs/design.md`.

## Licence

Code : [MIT](LICENSE). Données : CMUdict (licence BSD), FrequencyWords (CC BY-SA 4.0), Noto Sans Shavian (SIL OFL 1.1) — textes intégraux dans `licenses/`, détails dans [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
