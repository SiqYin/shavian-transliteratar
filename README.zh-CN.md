<!-- lang-switch:start -->
<div align="center">
    <p><a href="README.md">English</a> · <b>简体中文</b> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.fr.md">Français</a> · <a href="README.es.md">Español</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a></p>
</div>
<!-- lang-switch:end -->

<div align="center">
    <h1>𐑖𐑱𐑝𐑾𐑯 萧伯纳字母转写器</h1>
    <p><b>英语文本 ⇄ 萧伯纳字母，完全在浏览器中运行。</b></p>
    <p>无后端、终端用户无需构建、无需账号。</p>
</div>

---

## 网页应用

**→ [https://siqyin.github.io/shavian-transliteratar/](https://siqyin.github.io/shavian-transliteratar/)**

同一页面可作为离线应用（PWA）安装到电脑和安卓设备。

## 下载

前往 [Releases](https://github.com/SiqYin/shavian-transliteratar/releases) 获取 **Windows 安装包 / 便携版** 与 **安卓 APK**，均为内置完整 CMUdict 词典的离线应用。

## 功能

- 基于 [CMUdict](https://github.com/cmusphinx/cmudict)（版本固定在 `data/sources.lock.json`）的 英语 → 萧伯纳字母 转写，支持**通用美式英语**与**英式英语（不卷舌）**两种模式。英式模式通过独立的英式音位层转换 CMUdict 的美式音素（LOT/CLOTH/BATH 词汇集、连接 r、NEAR/SQUARE/NORTH/START 连字、`-urry` 例外），例外表与规则见 `docs/design.md`。
- 两种模式都输出带重音标记的**宽式 IPA**；IPA 与萧伯纳字母由同一串音位 token 生成，二者始终一致。
- 萧伯纳字母 → 英语：基于词频加权的反向词典 **Viterbi 解码**（整词读音 / 词典候选 / 未知段重拼），保留标点、连字符与混合文本。
- 反向输出恢复句首大写、`I` 的大写，以及 **namer dot** 所标记的专名大写；带点的首字母缩写（如 `U.S.`）逐字母拼读。
- 词典外单词使用数据驱动的**字母—读音规则**（`web/lts.js`），自动指派重音并弱化非重读元音。规则准确率可用 `tools/eval_g2p.js` 对留出的 CMUdict 词评测（该人名较多的样本上逐音素完全一致约 30%；它是启发式兜底，不是发音词典）。
- 词典外的**首字母缩略词**（2–4 个全大写字母，如 `RP`、`ATM`、未知股票代码，以及带点形式）按字母名称拼读；`NASA`、`NATO`、`AIDS` 等固定缩写词表仍按词读。
- 数字：任意长度基数词（字符串精确读取）、序数词（`1st`、`21st`）、年份（`1905`、`2000`、`2024`）、逐位读的小数、时间（`3:45`）、分数（`3/4`）、货币（`$5.50`）、百分数、负数、`007` 式编号与多点版本号。
- 五个经典萧伯纳缩写（`the`、`of`、`and`、`to`、`for`）、可选专有名词标记点、连字符词也支持逐片段异读切换（`read`、`record`、`live` 等）。
- 界面支持 **8 种语言**：英语、简体中文、繁體中文、日本語、Français、Español、Deutsch、Italiano。
- 可离线安装的 PWA：缓存名由 `tools/build_data.py` 写入构建号；输出词元为可聚焦按钮（支持键盘浏览），标签页与状态区具备 ARIA 语义。
- Material You 风格界面：浅色 / 深色主题、毛玻璃、气泡动效与可分类浏览的字母表页面。

## 本地运行

```bash
python -m http.server 8000
# → http://127.0.0.1:8000/
```

使用网页应用无需安装任何依赖。

## 语言自动检测

- **网页端**：按 IP 地理位置判定（`ipwho.is` / `get.geojs.io` / `api.country.is`，依次降级）。中国大陆 → 简体中文；中国香港 / 澳门 / 台湾 → 繁體中文；日本 → 日本語；法语国家 → Français；德国 / 奥地利 / 列支敦士登 → Deutsch；西班牙语或葡萄牙语为官方语言的国家 → Español；意大利 / 圣马力诺 / 梵蒂冈 → Italiano。英语国家、未覆盖地区和具有**两个及以上**候选官方语言的国家（瑞士、比利时、卢森堡、加拿大、喀麦隆等）回退英语。
- **已安装应用（电脑 / 安卓）**：优先检测系统界面语言；系统语言不在 8 种之内时才查询 IP。
- 用户手动选择的语言保存在独立键 `shavian-lang-manual` 中，始终优先。IP 自动判定的语言不会被写入手动选择，因此以后访问仍可随所在地变化。
- 网页启动时最多请求 3 个公开 geo-IP 服务；CSP 的 `connect-src` 精确列出了这 3 个域名。本应用没有自己的服务器。

## 测试

```bash
npm test                        # 引擎 + 回归 + 语言规则 + i18n + G2P 评测
node tests/test.js              # 引擎：拼写、IPA、英式、反向、回转、缩写词、专名中点
node tests/test_regressions.js  # 审计回归：数字、标点、英式、LTS、反向、健壮性
node tests/test_lang.js         # IP 地理与系统语言映射规则
node tests/test_i18n.js         # 8 种语言的 key 与占位符完全一致
node tools/eval_g2p.js 25       # 对留出 CMUdict 词的 LTS/重音指标
```

## 数据流水线

```bash
python tools/fetch_data.py   # 下载固定版本的 CMUdict（校验 sha256）
python tools/fetch_aux.py    # 下载固定版本的词频表与萧伯纳字体（校验 sha256）
python tools/build_data.py   # 生成 web/tables.js、web/data.js、web/reverse.js 并写入 sw.js 构建号
```

生成的文件已提交，使用者无需安装 Python。来源、URL、提交号与 SHA-256 都记录在 `data/sources.lock.json`；`tools/build_data.py` 是确定性的，CI 会校验重新生成后没有任何差异。`tools/verify_chars.py` 按 Unicode 官方名称校验 48 个萧伯纳字符。

## 目录结构

| 路径 | 用途 |
| --- | --- |
| `index.html`、`sw.js`、`manifest.webmanifest` | 页面（含 CSP）、离线缓存、PWA 清单 |
| `web/engine.js` | 主流程：分词、词典查询、正向/反向转换、结构化 segments |
| `web/phonetics.js` | ARPABET / 英式音位层 → 萧伯纳字母 + IPA |
| `web/g2p.js`、`web/lts.js` | 字母—读音匹配器与重音指派；规则数据 |
| `web/numbers.js` | 数字读法（基数、序数、年份、小数、时间、分数） |
| `web/tables.js` | 生成的音素/字母表 |
| `web/data.js`、`web/reverse.js` | 生成的词典；`reverse.js` 在首次使用反向模式时懒加载 |
| `web/i18n.js`、`web/lang-detect.js` | 界面翻译与语言自动检测 |
| `web/app.js`、`web/styles.css` | 浏览器界面 |
| `tools/` | 固定版本抓取、数据构建、G2P 评测、图标生成、安卓构建脚本 |
| `data/` | 源词典、词频表、字体、`sources.lock.json` |
| `tests/` | Node 测试套件 |
| `electron-main.js`、`android/` | 桌面端与安卓壳（同一份静态网页） |
| `licenses/`、`THIRD_PARTY_NOTICES.md` | 完整第三方许可文本与署名 |

## 已知限制

- 同音词的反向拼写本身有歧义（`sells`/`cells`、`would`/`wood`），解码器按词频取更常见的拼法。namer dot 与句首位置会被恢复，但没有 namer dot 的专名仍输出小写。
- 英式模式是对 CMUdict 美式音素的规则/词汇集转换加少量例外表；生僻词与专名可能不符合英式特有元音（`BATH`、`CLOTH`、连接 r）。
- LTS 规则与重音启发式仅供 OOV 词/人名兜底，质量由 `tools/eval_g2p.js` 跟踪。
- 项目高度数据驱动：浏览器需解析 `web/data.js`（约 2.4 MB）与懒加载的 `web/reverse.js`（约 2.2 MB），加载策略见 `docs/design.md`。

## 许可证

代码：[MIT](LICENSE)。随附数据：CMUdict（BSD 风格）、FrequencyWords（CC BY-SA 4.0）、Noto Sans Shavian（SIL OFL 1.1）——全文见 `licenses/`，说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
