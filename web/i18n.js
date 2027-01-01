/* Tiny i18n for the Shavian Transliteratar: eight UI locales, English fallback.
 * Browser + Node. Static nodes opt in with data-i18n / data-i18n-ph /
 * data-i18n-title; dynamic strings use I18N.t("key", {x: 1}). */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module !== null && typeof module.exports !== "undefined") {
    module.exports = api;
  }
  if (root) { root.I18N = api; }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var EN = "en";
  var STORAGE_KEY = "shavian-lang-manual";
  var LEGACY_KEY = "shavian-lang";
  var listeners = [];

  // Native endonyms for the selector
  var LANG_NAMES = {
    en: "English",
    "zh-Hans": "简体中文",
    "zh-Hant": "繁體中文",
    ja: "日本語",
    fr: "Français",
    es: "Español",
    de: "Deutsch",
    it: "Italiano"
  };
  var ORDER = ["en", "zh-Hans", "zh-Hant", "ja", "fr", "es", "de", "it"];

  var MESSAGES = {
    en: {
      navConvert: "Convert",
      navChart: "Alphabet",
      theme: "Light / dark theme",
      close: "Close",
      filterAll: "All",
      copyLetter: "Copy letter",
      title: "Shavian Transliteratar",
      tagline: "English \u21c4 Shavian alphabet \u00b7 CMUdict-powered, with General American / RP pronunciations, IPA and bidirectional conversion",
      dirFwd: "English \u2192 Shavian",
      dirRev: "Shavian \u2192 English",
      accent: "Accent",
      modeUs: "General American (rhotic)",
      modeUk: "British RP (non-rhotic)",
      optAbbrev: "Abbreviations (the/to/of/and/for)",
      optNamer: "Namer dot for proper nouns",
      optNameStart: "Treat sentence-initial capitals as names",
      inEn: "English input",
      inSh: "Shavian input",
      outSh: "Shavian",
      outEn: "English",
      sample: "Sample",
      clear: "Clear",
      copy: "Copy result",
      copyFail: "Copy failed",
      copied: "Copied",
      langLabel: "Language",
      dirLabel: "Direction",
      warnOov: "Not in CMUdict \u2014 guessed with letter-to-sound rules: ",
      warnSeg: "No whole-word match \u2014 segmented / respelled: ",
      warnLoad: "Could not load the reverse lexicon.",
      warnLimit: "Over the 2000-word limit \u2014 only the first 2000 words are converted.",
      chartTitle: "Alphabet (Unicode U+10450\u2013U+1047F)",
      gTall: "Tall letters (mostly voiceless consonants)",
      gDeep: "Deep letters (mostly voiced consonants)",
      gShort: "Short letters (vowels, liquids, nasals)",
      gLig: "Ligatures (rhotic vowels and more)",
      stats: "Lexicon: {words} entries \u00b7 {rev} reverse keys",
      footerData: "Data: CMU Pronouncing Dictionary · Font: Noto Sans Shavian (SIL OFL)",
      bDict: "CMUdict",
      bGuess: "rule-based guess",
      bName: "proper noun",
      bNum: "number",
      bAbbrev: "abbreviation",
      bSpell: "initialism — spelled letter by letter",
      bMixed: "Latin original",
      kShavian: "Shavian",
      kIpa: "IPA",
      kSpoken: "Read as",
      kEnglish: "English",
      kHomophones: "Homophones",
      kSplit: "Split as",
      kDefault: "default",
      kVariant: "variant",
      phEn: "Type English here\u2026 (up to 2000 words)",
      phSh: "Type Shavian here\u2026 (up to 2000 words)"
    },

    "zh-Hans": {
      navConvert: "转换",
      navChart: "字母表",
      theme: "切换浅色 / 深色主题",
      close: "关闭",
      filterAll: "全部",
      copyLetter: "复制字母",
      title: "萧伯纳字母转写器",
      tagline: "英语 ⇄ 萧伯纳字母 · 基于 CMUdict，支持美式 / 英式发音、IPA 与双向转写",
      dirFwd: "英语 → 萧伯纳字母",
      dirRev: "萧伯纳字母 → 英语",
      accent: "口音",
      modeUs: "通用美式英语（卷舌）",
      modeUk: "英式公认发音 RP（不卷舌）",
      optAbbrev: "常用词缩写（the/to/of/and/for）",
      optNamer: "专有名词标记点（namer dot）",
      optNameStart: "句首大写词也按专有名词处理",
      inEn: "输入英语",
      inSh: "输入萧伯纳字母",
      outSh: "萧伯纳字母",
      outEn: "英语",
      sample: "示例",
      clear: "清空",
      copy: "复制结果",
      copyFail: "复制失败",
      copied: "已复制",
      langLabel: "界面语言",
      dirLabel: "转换方向",
      warnOov: "以下词不在 CMUdict 中，按字母—读音规则推测：",
      warnSeg: "以下萧伯纳词无法整词匹配，按切分 / 推拼处理：",
      warnLoad: "无法加载反向词典，请检查网络或刷新重试。",
      warnLimit: "已超过 2000 词上限，仅转换前 2000 词。",
      chartTitle: "字母表（Unicode U+10450–U+1047F）",
      gTall: "高字母（多为清辅音）",
      gDeep: "深字母（多为浊辅音）",
      gShort: "短字母（元音、流音、鼻音）",
      gLig: "连字（r 化元音等）",
      stats: "词典规模：{words} 词条 · {rev} 个反向读音键",
      footerData: "数据：CMU 发音词典 · 字体：Noto Sans Shavian（SIL OFL）",
      bDict: "CMUdict 词典",
      bGuess: "规则推测",
      bName: "专有名词",
      bNum: "数字",
      bAbbrev: "缩写",
      bSpell: "首字母缩略词，逐字母拼读",
      bMixed: "拉丁字母原文",
      kShavian: "萧伯纳字母",
      kIpa: "国际音标",
      kSpoken: "读作",
      kEnglish: "英语",
      kHomophones: "同音词",
      kSplit: "切分",
      kDefault: "默认读音",
      kVariant: "异读",
      phEn: "在此输入英语……（最多 2000 词）",
      phSh: "在此输入萧伯纳字母……（最多 2000 词）"
    },

    "zh-Hant": {
      navConvert: "轉換",
      navChart: "字母表",
      theme: "切換淺色 / 深色主題",
      close: "關閉",
      filterAll: "全部",
      copyLetter: "複製字母",
      title: "蕭伯納字母轉寫器",
      tagline: "英語 ⇄ 蕭伯納字母 · 基於 CMUdict，支援美式 / 英式發音、IPA 與雙向轉寫",
      dirFwd: "英語 → 蕭伯納字母",
      dirRev: "蕭伯納字母 → 英語",
      accent: "口音",
      modeUs: "通用美式英語（捲舌）",
      modeUk: "英式公認發音 RP（不捲舌）",
      optAbbrev: "常用詞縮寫（the/to/of/and/for）",
      optNamer: "專有名詞標記點（namer dot）",
      optNameStart: "句首大寫詞也按專有名詞處理",
      inEn: "輸入英語",
      inSh: "輸入蕭伯納字母",
      outSh: "蕭伯納字母",
      outEn: "英語",
      sample: "範例",
      clear: "清空",
      copy: "複製結果",
      copyFail: "複製失敗",
      copied: "已複製",
      langLabel: "介面語言",
      dirLabel: "轉換方向",
      warnOov: "以下詞不在 CMUdict 中，按字母—讀音規則推測：",
      warnSeg: "以下蕭伯納字母詞無法整詞比對，按切分 / 推拼處理：",
      warnLoad: "無法載入反向詞典，請檢查網路或重新整理後再試。",
      warnLimit: "已超過 2000 詞上限，僅轉換前 2000 詞。",
      chartTitle: "字母表（Unicode U+10450–U+1047F）",
      gTall: "高字母（多為清子音）",
      gDeep: "深字母（多為濁子音）",
      gShort: "短字母（母音、流音、鼻音）",
      gLig: "連字（r 化母音等）",
      stats: "詞典規模：{words} 詞條 · {rev} 個反向讀音鍵",
      footerData: "資料：CMU 發音詞典 · 字型：Noto Sans Shavian（SIL OFL）",
      bDict: "CMUdict 詞典",
      bGuess: "規則推測",
      bName: "專有名詞",
      bNum: "數字",
      bAbbrev: "縮寫",
      bSpell: "首字母縮略詞，逐字母拼讀",
      bMixed: "拉丁字母原文",
      kShavian: "蕭伯納字母",
      kIpa: "國際音標",
      kSpoken: "讀作",
      kEnglish: "英語",
      kHomophones: "同音詞",
      kSplit: "切分",
      kDefault: "預設讀音",
      kVariant: "異讀",
      phEn: "在此輸入英語……（最多 2000 詞）",
      phSh: "在此輸入蕭伯納字母……（最多 2000 詞）"
    },

    ja: {
      navConvert: "変換",
      navChart: "文字一覧",
      theme: "ライト／ダークテーマの切り替え",
      close: "閉じる",
      filterAll: "すべて",
      copyLetter: "文字をコピー",
      title: "ショー文字（Shavian）変換ツール",
      tagline: "英語 ⇄ ショー文字・CMUdict ベース。一般米語／容認発音（RP）、IPA 表記、双方向変換に対応",
      dirFwd: "英語 → ショー文字",
      dirRev: "ショー文字 → 英語",
      accent: "発音",
      modeUs: "一般米語（R音性あり）",
      modeUk: "英国容認発音 RP（非R音性）",
      optAbbrev: "1文字の省略形（the/to/of/and/for）",
      optNamer: "固有名詞に中黒を付ける（namer dot）",
      optNameStart: "文頭の大文字語も固有名詞とみなす",
      inEn: "英語の入力",
      inSh: "ショー文字の入力",
      outSh: "ショー文字",
      outEn: "英語",
      sample: "サンプル",
      clear: "クリア",
      copy: "結果をコピー",
      copyFail: "コピー失敗",
      copied: "コピーしました",
      langLabel: "表示言語",
      dirLabel: "変換方向",
      warnOov: "CMUdict にない語（綴りと発音の対応規則で推定）：",
      warnSeg: "単語全体では一致せず、分割・綴り直しをした語：",
      warnLoad: "逆引き辞書を読み込めませんでした。",
      warnLimit: "2000語の上限を超えました。先頭の2000語のみ変換します。",
      chartTitle: "文字一覧（Unicode U+10450–U+1047F）",
      gTall: "高い字（主に無声子音）",
      gDeep: "深い字（主に有声子音）",
      gShort: "短い字（母音・流音・鼻音）",
      gLig: "合字（R音性母音など）",
      stats: "辞書：{words} 項目・逆引きキー {rev} 件",
      footerData: "データ：CMU Pronouncing Dictionary・フォント：Noto Sans Shavian（SIL OFL）",
      bDict: "CMUdict",
      bGuess: "規則による推定",
      bName: "固有名詞",
      bNum: "数字",
      bAbbrev: "略語",
      bSpell: "頭字語（1文字ずつ読む）",
      bMixed: "ラテン文字の原文",
      kShavian: "ショー文字",
      kIpa: "IPA",
      kSpoken: "読み",
      kEnglish: "英語",
      kHomophones: "同音異義語",
      kSplit: "分割",
      kDefault: "標準の発音",
      kVariant: "別発音",
      phEn: "ここに英語を入力…（最大2000語）",
      phSh: "ここにショー文字を入力…（最大2000語）"
    },

    fr: {
      navConvert: "Conversion",
      navChart: "Alphabet",
      theme: "Thème clair / sombre",
      close: "Fermer",
      filterAll: "Tout",
      copyLetter: "Copier la lettre",
      title: "Translittérateur shavien",
      tagline: "Anglais ⇄ alphabet shavien · Basé sur CMUdict, avec prononciations américaine générale et RP, API et conversion bidirectionnelle",
      dirFwd: "Anglais → shavien",
      dirRev: "Shavien → anglais",
      accent: "Accent",
      modeUs: "Américain général (rhotique)",
      modeUk: "Received Pronunciation (non rhotique)",
      optAbbrev: "Abréviations (the/to/of/and/for)",
      optNamer: "Point de nom propre (namer dot)",
      optNameStart: "Considérer les majuscules en début de phrase comme des noms propres",
      inEn: "Texte anglais",
      inSh: "Texte shavien",
      outSh: "Shavien",
      outEn: "Anglais",
      sample: "Exemple",
      clear: "Effacer",
      copy: "Copier le résultat",
      copyFail: "Échec de la copie",
      copied: "Copié",
      langLabel: "Langue",
      dirLabel: "Sens de conversion",
      warnOov: "Absents de CMUdict — déduits par les règles lettre/son : ",
      warnSeg: "Sans correspondance directe — segmentés / réorthographiés : ",
      warnLoad: "Impossible de charger le lexique inverse.",
      warnLimit: "Limite de 2 000 mots dépassée — seuls les 2 000 premiers mots sont convertis.",
      chartTitle: "Alphabet (Unicode U+10450–U+1047F)",
      gTall: "Lettres hautes (surtout consonnes sourdes)",
      gDeep: "Lettres profondes (surtout consonnes sonores)",
      gShort: "Lettres courtes (voyelles, liquides, nasales)",
      gLig: "Ligatures (voyelles rhotiques, etc.)",
      stats: "Dictionnaire : {words} entrées · {rev} clés inverses",
      footerData: "Données : CMU Pronouncing Dictionary · Police : Noto Sans Shavian (SIL OFL)",
      bDict: "CMUdict",
      bGuess: "déduction par règles",
      bName: "nom propre",
      bNum: "nombre",
      bAbbrev: "abréviation",
      bSpell: "sigle, épelé lettre par lettre",
      bMixed: "original latin",
      kShavian: "Shavien",
      kIpa: "API",
      kSpoken: "Prononcé",
      kEnglish: "Anglais",
      kHomophones: "Homophones",
      kSplit: "Découpage",
      kDefault: "prononciation par défaut",
      kVariant: "variante",
      phEn: "Saisissez l'anglais ici… (2 000 mots max)",
      phSh: "Saisissez le shavien ici… (2 000 mots max)"
    },

    es: {
      navConvert: "Convertir",
      navChart: "Alfabeto",
      theme: "Tema claro / oscuro",
      close: "Cerrar",
      filterAll: "Todas",
      copyLetter: "Copiar letra",
      title: "Transliterador shaviano",
      tagline: "Inglés ⇄ alfabeto shaviano · Basado en CMUdict, con pronunciación americana general y RP, AFI y conversión bidireccional",
      dirFwd: "Inglés → shaviano",
      dirRev: "Shaviano → inglés",
      accent: "Acento",
      modeUs: "Inglés americano general (rótico)",
      modeUk: "Pronunciación RP británica (no rótica)",
      optAbbrev: "Abreviaturas (the/to/of/and/for)",
      optNamer: "Punto de nombre propio (namer dot)",
      optNameStart: "Tratar las mayúsculas al inicio de frase como nombres propios",
      inEn: "Entrada en inglés",
      inSh: "Entrada en shaviano",
      outSh: "Shaviano",
      outEn: "Inglés",
      sample: "Ejemplo",
      clear: "Borrar",
      copy: "Copiar resultado",
      copyFail: "Error al copiar",
      copied: "Copiado",
      langLabel: "Idioma",
      dirLabel: "Dirección",
      warnOov: "No están en CMUdict — estimados por reglas letra-sonido: ",
      warnSeg: "Sin coincidencia de palabra completa — segmentados / reescritos: ",
      warnLoad: "No se pudo cargar el léxico inverso.",
      warnLimit: "Se superó el límite de 2000 palabras — solo se convierten las primeras 2000.",
      chartTitle: "Alfabeto (Unicode U+10450–U+1047F)",
      gTall: "Letras altas (sobre todo consonantes sordas)",
      gDeep: "Letras profundas (sobre todo consonantes sonoras)",
      gShort: "Letras cortas (vocales, líquidas, nasales)",
      gLig: "Ligaduras (vocales róticas, etc.)",
      stats: "Léxico: {words} entradas · {rev} claves inversas",
      footerData: "Datos: CMU Pronouncing Dictionary · Tipografía: Noto Sans Shavian (SIL OFL)",
      bDict: "CMUdict",
      bGuess: "estimado por reglas",
      bName: "nombre propio",
      bNum: "número",
      bAbbrev: "abreviatura",
      bSpell: "sigla, deletreada letra por letra",
      bMixed: "original latino",
      kShavian: "Shaviano",
      kIpa: "AFI",
      kSpoken: "Leído como",
      kEnglish: "Inglés",
      kHomophones: "Homófonos",
      kSplit: "Segmentación",
      kDefault: "pronunciación predeterminada",
      kVariant: "variante",
      phEn: "Escribe inglés aquí… (máx. 2000 palabras)",
      phSh: "Escribe shaviano aquí… (máx. 2000 palabras)"
    },

    de: {
      navConvert: "Umwandeln",
      navChart: "Alphabet",
      theme: "Helles / dunkles Design",
      close: "Schließen",
      filterAll: "Alle",
      copyLetter: "Buchstaben kopieren",
      title: "Shaw-Transliterator",
      tagline: "Englisch ⇄ Shaw-Alphabet · Auf CMUdict-Basis, mit allgemeinamerikanischer und RP-Aussprache, IPA und Umwandlung in beide Richtungen",
      dirFwd: "Englisch → Shaw-Schrift",
      dirRev: "Shaw-Schrift → Englisch",
      accent: "Akzent",
      modeUs: "Allgemeines Amerikanisch (rhotisch)",
      modeUk: "Received Pronunciation (nicht-rhotisch)",
      optAbbrev: "Abkürzungen (the/to/of/and/for)",
      optNamer: "Namenspunkt für Eigennamen (Namer Dot)",
      optNameStart: "Großgeschriebene Wörter am Satzanfang als Eigennamen behandeln",
      inEn: "Englische Eingabe",
      inSh: "Eingabe in Shaw-Schrift",
      outSh: "Shaw-Schrift",
      outEn: "Englisch",
      sample: "Beispiel",
      clear: "Leeren",
      copy: "Ergebnis kopieren",
      copyFail: "Kopieren fehlgeschlagen",
      copied: "Kopiert",
      langLabel: "Sprache",
      dirLabel: "Richtung",
      warnOov: "Nicht in CMUdict – über Buchstaben-Laut-Regeln erschlossen: ",
      warnSeg: "Kein Ganzworttreffer – segmentiert / neu buchstabiert: ",
      warnLoad: "Rückwärtslexikon konnte nicht geladen werden.",
      warnLimit: "Limit von 2000 Wörtern überschritten – nur die ersten 2000 werden umgewandelt.",
      chartTitle: "Alphabet (Unicode U+10450–U+1047F)",
      gTall: "Hohe Buchstaben (meist stimmlose Konsonanten)",
      gDeep: "Tiefe Buchstaben (meist stimmhafte Konsonanten)",
      gShort: "Kurze Buchstaben (Vokale, Liquiden, Nasale)",
      gLig: "Ligaturen (r-gefärbte Vokale u. a.)",
      stats: "Lexikon: {words} Einträge · {rev} Rückwärtsschlüssel",
      footerData: "Daten: CMU Pronouncing Dictionary · Schriftart: Noto Sans Shavian (SIL OFL)",
      bDict: "CMUdict",
      bGuess: "regelbasierte Schätzung",
      bName: "Eigenname",
      bNum: "Zahl",
      bAbbrev: "Abkürzung",
      bSpell: "Initialwort, Buchstabe für Buchstabe",
      bMixed: "lateinisches Original",
      kShavian: "Shaw-Schrift",
      kIpa: "IPA",
      kSpoken: "Gelesen als",
      kEnglish: "Englisch",
      kHomophones: "Homophone",
      kSplit: "Zerlegt als",
      kDefault: "Standardaussprache",
      kVariant: "Variante",
      phEn: "Hier Englisch eingeben … (max. 2000 Wörter)",
      phSh: "Hier in Shaw-Schrift eingeben … (max. 2000 Wörter)"
    },

    it: {
      navConvert: "Converti",
      navChart: "Alfabeto",
      theme: "Tema chiaro / scuro",
      close: "Chiudi",
      filterAll: "Tutte",
      copyLetter: "Copia lettera",
      title: "Traslitteratore shaviano",
      tagline: "Inglese ⇄ alfabeto shaviano · Basato su CMUdict, con pronunce americana generale e RP, AFI e conversione bidirezionale",
      dirFwd: "Inglese → shaviano",
      dirRev: "Shaviano → inglese",
      accent: "Accento",
      modeUs: "Inglese americano generale (rotico)",
      modeUk: "Received Pronunciation britannica (non rotica)",
      optAbbrev: "Abbreviazioni (the/to/of/and/for)",
      optNamer: "Punto dei nomi propri (namer dot)",
      optNameStart: "Tratta le maiuscole a inizio frase come nomi propri",
      inEn: "Testo in inglese",
      inSh: "Testo in shaviano",
      outSh: "Shaviano",
      outEn: "Inglese",
      sample: "Esempio",
      clear: "Cancella",
      copy: "Copia il risultato",
      copyFail: "Copia non riuscita",
      copied: "Copiato",
      langLabel: "Lingua",
      dirLabel: "Direzione",
      warnOov: "Non presenti in CMUdict — ricostruiti con regole grafema-fonema: ",
      warnSeg: "Nessuna corrispondenza per la parola intera — segmentati / riscritti: ",
      warnLoad: "Impossibile caricare il lessico inverso.",
      warnLimit: "Superato il limite di 2000 parole — vengono convertite solo le prime 2000.",
      chartTitle: "Alfabeto (Unicode U+10450–U+1047F)",
      gTall: "Lettere alte (soprattutto consonanti sorde)",
      gDeep: "Lettere profonde (soprattutto consonanti sonore)",
      gShort: "Lettere corte (vocali, liquide, nasali)",
      gLig: "Legature (vocali rotiche ecc.)",
      stats: "Lessico: {words} voci · {rev} chiavi inverse",
      footerData: "Dati: CMU Pronouncing Dictionary · Font: Noto Sans Shavian (SIL OFL)",
      bDict: "CMUdict",
      bGuess: "ricostruito da regole",
      bName: "nome proprio",
      bNum: "numero",
      bAbbrev: "abbreviazione",
      bSpell: "sigla, lettera per lettera",
      bMixed: "originale latino",
      kShavian: "Shaviano",
      kIpa: "AFI",
      kSpoken: "Letto come",
      kEnglish: "Inglese",
      kHomophones: "Omofoni",
      kSplit: "Suddivisione",
      kDefault: "pronuncia predefinita",
      kVariant: "variante",
      phEn: "Scrivi qui l'inglese… (max 2000 parole)",
      phSh: "Scrivi qui lo shaviano… (max 2000 parole)"
    }
  };

  var current = EN;

  function t(key, vars) {
    var table = MESSAGES[current] || MESSAGES.en;
    var s = table[key] !== undefined ? table[key]
      : (MESSAGES.en[key] !== undefined ? MESSAGES.en[key] : key);
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, function (_, k) {
        return vars[k] !== undefined ? vars[k] : "";
      });
    }
    return s;
  }

  function apply(root) {
    (root || document).querySelectorAll("[data-i18n]").forEach(function (node) {
      node.textContent = t(node.getAttribute("data-i18n"));
    });
    (root || document).querySelectorAll("[data-i18n-ph]").forEach(function (node) {
      node.setAttribute("placeholder", t(node.getAttribute("data-i18n-ph")));
    });
    (root || document).querySelectorAll("[data-i18n-title]").forEach(function (node) {
      node.setAttribute("title", t(node.getAttribute("data-i18n-title")));
    });
    (root || document).querySelectorAll("[data-i18n-aria]").forEach(function (node) {
      node.setAttribute("aria-label", t(node.getAttribute("data-i18n-aria")));
    });
  }

  function setLang(lang, opts) {
    if (MESSAGES[lang]) { current = lang; }
    if (!opts || opts.persist !== false) {
      try { localStorage.setItem(STORAGE_KEY, current); } catch (e) { /* private mode */ }
    }
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("lang",
        current === "zh-Hans" ? "zh-Hans" :
        current === "zh-Hant" ? "zh-Hant" : current);
      apply(document);
      if (document.title) { document.title = t("title"); }
    }
    if (!opts || !opts.silent) {
      listeners.slice().forEach(function (fn) { try { fn(current); } catch (e) {} });
    }
  }

  function getLang() { return current; }

  function onChange(fn) { listeners.push(fn); }

  /** Apply an automatically detected language without treating it as a manual choice. */
  function setLangAuto(lang) {
    if (!MESSAGES[lang]) { return; }
    setLang(lang, { persist: false });
  }

  function savedLang() {
    try {
      var v = localStorage.getItem(STORAGE_KEY);
      if (MESSAGES[v]) { return v; }
      // migrate the legacy single key on first run of the new version
      var old = localStorage.getItem(LEGACY_KEY);
      if (MESSAGES[old]) {
        localStorage.setItem(STORAGE_KEY, old);
        localStorage.removeItem(LEGACY_KEY);
        return old;
      }
      return null;
    } catch (e) { return null; }
  }

  function manualLang() { return savedLang(); }

  return {
    t: t,
    apply: apply,
    setLang: setLang,
    setLangAuto: setLangAuto,
    getLang: getLang,
    onChange: onChange,
    savedLang: savedLang,
    manualLang: manualLang,
    languages: ORDER.slice(),
    langName: function (l) { return LANG_NAMES[l] || l; },
    STORAGE_KEY: STORAGE_KEY,
    _messages: MESSAGES
  };
});
