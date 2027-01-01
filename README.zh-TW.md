<!-- lang-switch:start -->
<div align="center">
    <p><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <b>繁體中文</b> · <a href="README.ja.md">日本語</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a></p>
</div>
<!-- lang-switch:end -->

<div align="center">
    <h1>𐑖𐑱𐑝𐑾𐑯 蕭伯納字母轉寫器</h1>
    <p><b>英語文字 ⇄ 蕭伯納字母，完全在瀏覽器中執行。</b></p>
    <p>無後端、終端使用者無需建置、無需帳號。</p>
</div>

---

## 網頁應用

**→ [https://siqyin.github.io/shavian-transliteratar/](https://siqyin.github.io/shavian-transliteratar/)**

同一頁面可安裝為離線應用（PWA），支援桌面與 Android。Windows 安裝檔／免安裝版與 Android APK 見 [Releases](https://github.com/SiqYin/shavian-transliteratar/releases)。

## 功能

- 英語 → 蕭伯納字母：以 [CMUdict](https://github.com/cmusphinx/cmudict)（版本固定於 `data/sources.lock.json`）為基礎，提供**通用美式英語**與**英式英語（不捲舌）**模式。英式模式以獨立的英式音素層轉換 CMUdict 的美式音素（LOT/CLOTH/BATH 詞彙集、連音 r、NEAR/SQUARE/NORTH/START 連字、`-urry` 例外），詳見 `docs/design.md`。
- 兩種模式均輸出含重音符號的**寬式 IPA**；IPA 與蕭伯納字母由同一串音素 token 產生，兩者始終一致。
- 蕭伯納字母 → 英語：以詞頻加權的詞典進行 **Viterbi 解碼**（整詞讀音、詞典候選、未知片段重新拼寫），保留標點、連字號與混合文字。
- 反向輸出會還原句首大寫、`I` 的大寫，以及 **namer dot** 所標示的專名大寫；帶點的縮寫（`U.S.`）逐字母拼讀。
- 詞典外的詞使用資料驅動的**字母—讀音規則**（`web/lts.js`）並自動指派重音、弱化非重讀母音；可用 `tools/eval_g2p.js` 對留出的 CMUdict 詞評測（人名較多的樣本上逐音素完全一致約 30%；此為啟發式備援，非發音詞典）。
- 詞典外的**首字母縮寫**（2–4 個全大寫字母，如 `RP`、`ATM`、未知股票代號，以及帶點形式）按字母名稱拼讀；`NASA`、`NATO`、`AIDS` 等固定縮寫詞仍按詞讀。
- 數字：任意長度基數詞（字串精確讀取）、序數詞（`1st`、`21st`）、年份（`1905`、`2000`、`2024`）、逐位讀的小數、時間（`3:45`）、分數（`3/4`）、貨幣（`$5.50`）、百分比、負數、`007` 式編號與多點版本號。
- 五個經典蕭伯納縮寫（`the`、`of`、`and`、`to`、`for`）、可選專有名詞標記點、連字號詞亦支援逐片段異讀切換（`read`、`record`、`live` 等）。
- 介面支援 **8 種語言**：English、简体中文、繁體中文、日本語、Français、Español、Deutsch、Italiano。
- 可離線安裝的 PWA：快取名稱由 `tools/build_data.py` 寫入建置號；輸出詞元為可聚焦按鈕（鍵盤可操作），分頁與狀態區具 ARIA 語意。
- Material You 風格介面：淺色／深色主題、毛玻璃、氣泡動效與可分類瀏覽的字母表頁面。

## 本地執行

```bash
python -m http.server 8000
# → http://127.0.0.1:8000/
```

使用網頁應用無需安裝任何依賴。

## 語言自動判定

- **網頁端**：依 IP 地理位置判定（`ipwho.is` / `get.geojs.io` / `api.country.is`，依次降級）。中國大陸 → 简体中文；香港／澳門／台灣 → 繁體中文；日本 → 日本語；法語國家 → Français；德國／奧地利／列支敦士登 → Deutsch；西班牙語或葡萄牙語為官方語言的國家 → Español；義大利／聖馬利諾／梵蒂岡 → Italiano。英語國家、未涵蓋地區與具有**兩個以上**候選官方語言的國家（瑞士、比利時、盧森堡、加拿大、喀麥隆等）回退英語。
- **已安裝應用（電腦／Android）**：優先檢查系統介面語言；不在 8 種語言內時才查詢 IP。
- 手動選擇的語言存於獨立鍵 `shavian-lang-manual`，始終優先；IP 自動判定的語言不會寫入手動選擇。
- 啟動時最多連線 3 個公開 geo-IP 服務；CSP 的 `connect-src` 精確列出這些網域。本應用沒有自有伺服器。

## 測試

```bash
npm test                        # 引擎 + 回歸 + 語言規則 + i18n + G2P 評測
node tests/test.js              # 引擎：拼寫、IPA、英式、反向、往返、縮寫、專名中點
node tests/test_regressions.js  # 稽核回歸：數字、標點、英式、LTS、反向、健壯性
node tests/test_lang.js         # IP 地理與系統語言映射規則
node tests/test_i18n.js         # 8 種語言的 key 與佔位符完全一致
node tools/eval_g2p.js 25       # 對留出 CMUdict 詞的 LTS／重音指標
```

## 資料流程

```bash
python tools/fetch_data.py   # 下載固定版本的 CMUdict（驗證 sha256）
python tools/fetch_aux.py    # 下載固定版本的詞頻表與字型（驗證 sha256）
python tools/build_data.py   # 產生 web/tables.js、web/data.js、web/reverse.js 並寫入 sw.js 建置號
```

產生的檔案已提交，使用者無需 Python。來源、URL、提交與 SHA-256 記錄於 `data/sources.lock.json`；建置具確定性，CI 會檢查重新產生後無差異。`tools/verify_chars.py` 依 Unicode 官方名稱驗證 48 個字元。

## 目錄結構

| 路徑 | 用途 |
| --- | --- |
| `index.html`、`sw.js`、`manifest.webmanifest` | 頁面（含 CSP）、離線快取、PWA 清單 |
| `web/engine.js` | 主流程：分詞、詞典查詢、正向／反向轉換、結構化 segments |
| `web/phonetics.js` | ARPABET／英式音素層 → 蕭伯納字母 + IPA |
| `web/g2p.js`、`web/lts.js` | 字母—讀音比對器與重音指派；規則資料 |
| `web/numbers.js` | 數字讀法（基數、序數、年份、小數、時間、分數） |
| `web/tables.js` | 產生的音素／字母表 |
| `web/data.js`、`web/reverse.js` | 產生的詞典；`reverse.js` 於首次使用反向模式時延遲載入 |
| `web/i18n.js`、`web/lang-detect.js` | 介面翻譯與語言自動判定 |
| `web/app.js`、`web/styles.css` | 瀏覽器介面 |
| `tools/`、`data/`、`tests/` | 抓取與建置腳本、來源資料、Node 測試 |
| `electron-main.js`、`android/` | 桌面與 Android 外殼（同一份靜態網頁） |
| `licenses/`、`THIRD_PARTY_NOTICES.md` | 完整第三方授權文本與署名 |

## 已知限制

- 同音詞的反向拼寫本身有歧義（`sells`/`cells`、`would`/`wood`），解碼器依詞頻取較常見拼法；未帶 namer dot 的專名仍為小寫。
- 英式模式為 CMUdict 美式音素的規則／詞彙集轉換加少量例外表；生僻詞與專名可能不符合英式特有母音。
- LTS 規則與重音啟發式僅供 OOV 詞／人名備援，品質由 `tools/eval_g2p.js` 追蹤。
- 專案高度資料驅動：瀏覽器解析 `web/data.js`（約 2.4 MB）與延遲載入的 `web/reverse.js`（約 2.2 MB），策略見 `docs/design.md`。

## 授權

程式碼：[MIT](LICENSE)。隨附資料：CMUdict（BSD 風格）、FrequencyWords（CC BY-SA 4.0）、Noto Sans Shavian（SIL OFL 1.1）——全文見 `licenses/`，說明見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
