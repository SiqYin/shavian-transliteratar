<!-- lang-switch:start -->
<div align="center">
    <p><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.fr.md">Français</a> · <b>Español</b> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a></p>
</div>
<!-- lang-switch:end -->

<div align="center">
    <h1>𐑖𐑱𐑝𐑾𐑯 Transliterador shaviano</h1>
    <p><b>Texto inglés ⇄ alfabeto shaviano, todo en tu navegador.</b></p>
    <p>Sin servidor, sin compilación para el usuario, sin cuenta.</p>
</div>

---

## Aplicación web

**→ [https://siqyin.github.io/shavian-transliteratar/](https://siqyin.github.io/shavian-transliteratar/)** — instalable como app sin conexión (PWA) en escritorio y Android. Instalador/portable de Windows y APK de Android en [Releases](https://github.com/SiqYin/shavian-transliteratar/releases).

## Funciones

- Inglés → shaviano con [CMUdict](https://github.com/cmusphinx/cmudict) (versión fijada en `data/sources.lock.json`), en modos **General American** y **inglés británico (no rótico)**. El modo británico convierte los fonemas estadounidenses mediante una capa fonológica británica (conjuntos léxicos LOT/CLOTH/BATH, r de enlace, ligaduras NEAR/SQUARE/NORTH/START, excepciones `-urry`); reglas y excepciones en `docs/design.md`.
- Salida **AFI amplia** con marcas de acento en ambos modos; el AFI y el shaviano se generan desde los mismos tokens fonológicos y siempre coinciden.
- Shaviano → inglés: **decodificador de Viterbi** ponderado por frecuencia (lectura de palabra completa, candidatos del diccionario, segmentos desconocidos reescritos), conservando puntuación, guiones y texto mixto.
- La salida inversa restaura mayúscula inicial, `I` y la mayúscula indicada por los **namer dots**; las siglas con puntos (`U.S.`) se deletrean.
- Palabras fuera del diccionario: reglas **grafema → fonema** basadas en datos (`web/lts.js`) con acento y reducción vocálica automáticos; `tools/eval_g2p.js` mide su calidad sobre palabras de CMUdict reservadas (≈30 % de coincidencia fonémica exacta en esa muestra con muchos nombres propios; es un recurso heurístico, no un diccionario de pronunciación).
- **Siglas fuera del diccionario** (2–4 mayúsculas como `RP`, `ATM`, tickers desconocidos y formas con puntos) se deletrean con nombres de letras; una lista breve de siglas-palabra (`NASA`, `NATO`, `AIDS`, …) se pronuncia como palabra.
- Números: cardinales de cualquier longitud (exactos, por cadena), ordinales (`1st`, `21st`), años (`1905`, `2000`, `2024`), decimales leídos dígito a dígito, horas (`3:45`), fracciones (`3/4`), moneda (`$5.50`), porcentajes, negativos, códigos `007` y versiones con puntos.
- Cinco abreviaturas clásicas (`the`, `of`, `and`, `to`, `for`), namer dots opcionales, variantes de pronunciación por fragmento (también palabras con guion: `read`, `record`, `live`…).
- Interfaz en **8 idiomas**: English, 简体中文, 繁體中文, 日本語, Français, Español, Deutsch, Italiano.
- PWA con caché versionada (el id de compilación lo escribe `tools/build_data.py` en `sw.js`), tokens de palabra accesibles por teclado y pestañas/regiones de estado ARIA.
- Interfaz Material You: temas claro / oscuro, efecto de vidrio esmerilado, animaciones de burbujas y página del alfabeto por categorías.

## Ejecución local

```bash
python -m http.server 8000   # → http://127.0.0.1:8000/
```

## Detección automática de idioma

- **Página web**: geo-IP (`ipwho.is` / `get.geojs.io` / `api.country.is`, como respaldo sucesivo). China continental → 简体中文; Hong Kong/Macao/Taiwán → 繁體中文; Japón → 日本語; países francófonos → Français; Alemania/Austria/Liechtenstein → Deutsch; países con español o portugués oficial → Español; Italia/San Marino/Vaticano → Italiano. Países anglófonos, regiones sin asignar y países con **dos o más** idiomas oficiales candidatos (Suiza, Bélgica, Luxemburgo, Canadá, Camerún…) → inglés.
- **App instalada**: primero se comprueba el idioma del sistema; la geo-IP solo se consulta si no es uno de los ocho.
- La elección manual se guarda en su propia clave `shavian-lang-manual` y siempre prevalece; el resultado de geo-IP no se guarda como elección manual.
- La página contacta hasta tres servicios públicos de geo-IP al inicio; la CSP enumera exactamente esos hosts. Sin servidor propio.

## Pruebas

```bash
npm test                        # motor + regresiones + reglas de idioma + i18n + evaluación G2P
node tests/test.js
node tests/test_regressions.js
node tests/test_lang.js
node tests/test_i18n.js
node tools/eval_g2p.js 25
```

## Canal de datos

```bash
python tools/fetch_data.py   # descarga CMUdict fijado (sha256 verificado)
python tools/fetch_aux.py    # descarga lista de frecuencia y fuente fijadas (sha256 verificado)
python tools/build_data.py   # genera web/tables.js, data.js, reverse.js y marca el id de compilación en sw.js
```

Los archivos generados están versionados; las fuentes, URL, commits y SHA-256 están en `data/sources.lock.json`. La compilación es determinista y la verifica la CI.

## Estructura

| Ruta | Uso |
| --- | --- |
| `index.html`, `sw.js`, `manifest.webmanifest` | Página (CSP), caché sin conexión, manifiesto PWA |
| `web/engine.js` | Pipeline: tokenización, léxico, conversión directa/inversa, segmentos |
| `web/phonetics.js` | Capa ARPABET / fonemas británicos → shaviano + AFI |
| `web/g2p.js`, `web/lts.js` | Emparejador grafema-fonema y acento; datos de reglas |
| `web/numbers.js` | Números (cardinales, ordinales, años, decimales, horas, fracciones) |
| `web/tables.js`, `web/data.js`, `web/reverse.js` | Tablas y léxicos generados; `reverse.js` se carga de forma diferida |
| `web/i18n.js`, `web/lang-detect.js`, `web/app.js`, `web/styles.css` | Interfaz |
| `tools/`, `data/`, `tests/` | Scripts, datos fuente, pruebas Node |
| `electron-main.js`, `android/` | Envoltorios de escritorio y Android |
| `licenses/`, `THIRD_PARTY_NOTICES.md` | Textos de licencia y atribuciones |

## Limitaciones conocidas

- Los homófonos (`sells`/`cells`, `would`/`wood`) se resuelven por frecuencia; los nombres propios sin namer dot quedan en minúscula.
- El modo británico es una conversión por reglas y conjuntos léxicos con una pequeña lista de excepciones; palabras raras y nombres propios pueden fallar en una vocal británica concreta.
- Las reglas LTS y el acento son un recurso heurístico cuya calidad sigue `tools/eval_g2p.js`.
- El navegador analiza `web/data.js` (≈ 2,4 MB) y, bajo demanda, `web/reverse.js` (≈ 2,2 MB); ver `docs/design.md`.

## Licencia

Código: [MIT](LICENSE). Datos: CMUdict (licencia BSD), FrequencyWords (CC BY-SA 4.0), Noto Sans Shavian (SIL OFL 1.1) — textos completos en `licenses/`, detalles en [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
