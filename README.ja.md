<!-- lang-switch:start -->
<div align="center">
    <p><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.zh-TW.md">繁體中文</a> · <b>日本語</b> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a></p>
</div>
<!-- lang-switch:end -->

<div align="center">
    <h1>𐑖𐑱𐑝𐑾𐑯 ショー文字（Shavian）変換ツール</h1>
    <p><b>英語テキスト ⇄ ショー文字、すべてブラウザ内で動作。</b></p>
    <p>バックエンド不要、利用者にビルド不要、アカウント不要。</p>
</div>

---

## ウェブアプリ

**→ [https://siqyin.github.io/shavian-transliteratar/](https://siqyin.github.io/shavian-transliteratar/)**

同じページがオフラインアプリ（PWA）としてデスクトップ／Android にインストールできます。Windows インストーラー／ポータブル版と Android APK は [Releases](https://github.com/SiqYin/shavian-transliteratar/releases) から。

## 機能

- [CMUdict](https://github.com/cmusphinx/cmudict)（`data/sources.lock.json` で固定）による英語 → ショー文字変換。**一般米語（General American）** と**イギリス英語（非R音性）**の 2 モード。
  英国モードは CMUdict の米国音素を英国音素レイヤー（LOT/CLOTH/BATH 語彙セット、linking r、NEAR/SQUARE/NORTH/START 合字、`-urry` 例外）で変換し、例外は `docs/design.md` に記載。
- 両モードでストレス記号付きの**広い IPA** を出力。IPA とショー文字は同じ音素トークン列から生成されるため常に一致します。
- ショー文字 → 英語：頻度重み付き逆引き辞書に対する **Viterbi デコーダ**（単語全体の読み、辞書候補、未知区間の綴り直し）。句読点・ハイフン・混在テキストを保持。
- 逆変換では文頭大文字化、`I`、**namer dot** が示す固有名詞の大文字化を復元。ドット付き略語（`U.S.`）は 1 文字ずつ読みます。
- 辞書外の語にはデータ駆動の**文字→音素規則**（`web/lts.js`）と自動ストレス割り当て・母音弱化を使用。`tools/eval_g2p.js` で CMUdict の留保語に対する精度を計測（固有名詞の多いサンプルで音素完全一致 ≈30%。ヒューリスティックな代替であり発音辞典ではありません）。
- 辞書外の**頭字語**（2〜4 文字の全大文字 `RP`、`ATM`、未知のティッカー、ドット付き形式）は文字名で綴ります。`NASA`・`NATO`・`AIDS` などは語として読みます。
- 数字：任意桁の基数（文字列で正確に処理）、序数（`1st`、`21st`）、年（`1905`、`2000`、`2024`）、1 桁ずつ読む小数、時刻（`3:45`）、分数（`3/4`）、通貨（`$5.50`）、パーセント、負数、`007` 形式、ドット区切りバージョン。
- 5 つの伝統的ショー略号（`the`/`of`/`and`/`to`/`for`）、任意の namer dot、ハイフン語も含めた片ごとの発音バリエーション（`read`、`record`、`live` など）。
- UI は **8 言語**：English、简体中文、繁體中文、日本語、Français、Español、Deutsch、Italiano。
- オフライン対応 PWA（キャッシュ名は `tools/build_data.py` がビルド ID を書き込み）、キーボード操作可能な語トークン、ARIA タブ／ステータス領域。
- Material You 風の UI：ライト／ダークテーマ、すりガラス効果、バブルアニメーション、分類別の文字一覧ページ。

## ローカル実行

```bash
python -m http.server 8000   # → http://127.0.0.1:8000/
```

ウェブアプリの利用にインストールは不要です。

## 言語の自動判定

- **ウェブ**：geo-IP（`ipwho.is` / `get.geojs.io` / `api.country.is` を順にフォールバック）。中国大陸 → 简体中文、香港／マカオ／台湾 → 繁體中文、日本 → 日本語、フランス語圏 → Français、ドイツ／オーストリア／リヒテンシュタイン → Deutsch、スペイン語またはポルトガル語が公用語の国 → Español、イタリア／サンマリノ／バチカン → Italiano。英語圏、未割当地域、候補言語が 2 つ以上ある国（スイス、ベルギー、ルクセンブルク、カナダ、カメルーン等）は英語。
- **インストール済みアプリ**：システム UI 言語を先に確認し、8 言語以外のときだけ geo-IP を使用。
- 手動選択は専用キー `shavian-lang-manual` に保存され常に優先。geo-IP の結果は手動選択として保存されません。
- 起動時に最大 3 つの公開 geo-IP サービスへ接続します（CSP の `connect-src` に列挙）。自前サーバーはありません。

## テスト

```bash
npm test                        # エンジン + 回帰 + 言語規則 + i18n + G2P 評価
node tests/test.js
node tests/test_regressions.js
node tests/test_lang.js
node tests/test_i18n.js
node tools/eval_g2p.js 25
```

## データ生成

```bash
python tools/fetch_data.py   # 固定版 CMUdict を取得（sha256 検証）
python tools/fetch_aux.py    # 固定版の頻度リストとフォントを取得（sha256 検証）
python tools/build_data.py   # web/tables.js・data.js・reverse.js を生成し sw.js にビルド ID を刻印
```

生成物はコミット済み。出典・URL・コミット・SHA-256 は `data/sources.lock.json` にあり、CI が再生成で差分が出ないことを検証します。

## ディレクトリ構成

| パス | 用途 |
| --- | --- |
| `index.html`, `sw.js`, `manifest.webmanifest` | ページ（CSP 付き）、オフラインキャッシュ、PWA マニフェスト |
| `web/engine.js` | パイプライン：トークン化、辞書、正逆変換、構造化 segments |
| `web/phonetics.js` | ARPABET／英国音素レイヤー → ショー文字 + IPA |
| `web/g2p.js`, `web/lts.js` | 文字→音素マッチャとストレス割り当て／規則データ |
| `web/numbers.js` | 数詞（基数、序数、年、小数、時刻、分数） |
| `web/tables.js` | 生成された音素・文字表 |
| `web/data.js`, `web/reverse.js` | 生成辞書。`reverse.js` は逆変換初回のみ遅延読込 |
| `web/i18n.js`, `web/lang-detect.js`, `web/app.js`, `web/styles.css` | UI |
| `tools/`, `data/`, `tests/` | 取得・生成・評価・テスト |
| `electron-main.js`, `android/` | デスクトップ／Android シェル |
| `licenses/`, `THIRD_PARTY_NOTICES.md` | 第三者ライセンス全文と帰属表示 |

## 既知の制限

- 同音異綴り（`sells`/`cells`、`would`/`wood`）は頻度順で選ばれます。namer dot のない固有名詞は小文字のままです。
- 英国モードは語彙セット規則＋例外表による近似で、稀な語や固有名詞では英国特有の母音が外れることがあります。
- LTS とストレスは辞書外語のヒューリスティックであり、`tools/eval_g2p.js` で品質を追跡します。
- データ駆動型で、`web/data.js`（約 2.4 MB）と遅延読込の `web/reverse.js`（約 2.2 MB）をブラウザが解析します（`docs/design.md` 参照）。

## ライセンス

コード：[MIT](LICENSE)。同梱データ：CMUdict（BSD 系）、FrequencyWords（CC BY-SA 4.0）、Noto Sans Shavian（SIL OFL 1.1）。全文は `licenses/`、詳細は [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
