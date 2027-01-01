/* Shavian engine — pure logic, no DOM. Runs in the browser and in Node.
 *
 *  English text  ->  ReadLex / CMUdict  ->  Shavian (ReadLex or General
 *                     American standard)  +  IPA
 *  Shavian text  ->  phonemes  ->  best English spelling (frequency-weighted
 *                     segmentation)  +  IPA
 *
 * Tables come from tools/build_data.py (Unicode U+10450..U+1047F, CMUdict).
 * LTS rules live in web/lts.js (SHAVIAN_LTS).
 */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module !== null && typeof module.exports !== "undefined") {
    module.exports = api;
  }
  if (root) { root.SHAVIAN = api; }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  var T = (typeof window !== "undefined" && window.SHAVIAN_TABLES) || (typeof SHAVIAN_TABLES !== "undefined" ? SHAVIAN_TABLES : null);
  var D = (typeof window !== "undefined" && window.SHAVIAN_DATA) || (typeof SHAVIAN_DATA !== "undefined" ? SHAVIAN_DATA : null);
  if (!T || !D) { throw new Error("SHAVIAN_TABLES / SHAVIAN_DATA not loaded"); }

  function dict() { return Object.create(null); }
  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  /* ------------------------------------------------------------------ data */
  var PH_CHARS = D.phChars;
  var PH_BY_CHAR = dict();
  for (var i = 0; i < T.phones.length; i++) { PH_BY_CHAR[PH_CHARS[i]] = T.phones[i]; }
  var CHAR_BY_PH = dict();
  for (var k = 0; k < T.phones.length; k++) { CHAR_BY_PH[T.phones[k]] = PH_CHARS[k]; }


  var SH_TO_PH = dict();      // Shavian char -> [[phone,...], ...]
  var SH_SET = dict();
  for (var ch in T.sh2ph) { SH_TO_PH[ch] = T.sh2ph[ch]; SH_SET[ch] = true; }
  T.letters.forEach(function (l) {
    if (!SH_SET[l.c]) { SH_SET[l.c] = true; }
    if (!SH_TO_PH[l.c]) { SH_TO_PH[l.c] = [[l.arp]]; }
  });

  var NAMER_DOT = T.namerDot;
  var ABBREV_MAP = new Map();
  var ABBREV_WORDS = new Map();
  Object.keys(T.abbrev).forEach(function (w) {
    ABBREV_MAP.set(w, T.abbrev[w]);
    ABBREV_WORDS.set(T.abbrev[w], w);
  });

  /* --------------------------------------------------------------- folding */
  var FOLD_MAP = {
    "\u00e6": "ae", "\u0153": "oe", "\u00df": "ss", "\u00f8": "o",
    "\u0142": "l", "\u0111": "d", "\u00f0": "d", "\u00fe": "th",
    "\u0131": "i", "\u0127": "h"
  };
  /** Lowercase + strip diacritics + unify apostrophes, for dictionary lookup. */
  function foldWord(s) {
    s = String(s);
    if (/^[a-z]+$/.test(s)) { return s; }        // fast path: plain ASCII word
    s = s.toLowerCase().replace(/[\u2018\u2019\u02bc]/g, "'");
    if (!/[\u00c0-\u024f\u1e00-\u1eff]/.test(s)) { return s; }
    s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      out += hasOwn(FOLD_MAP, c) ? FOLD_MAP[c] : c;
    }
    return out;
  }

  /* --------------------------------------------------------------- lexicon */
  var lexMap = null, varMap = null;

  function parseLines(text) {
    var out = [], i = 0, n = text.length;
    while (i < n) {
      var j = text.indexOf("\n", i);
      if (j < 0) { j = n; }
      out.push(text.slice(i, j));
      i = j + 1;
    }
    return out;
  }

  function countLines(text) {
    if (!text) { return 0; }
    var n = 1;
    for (var i = 0; i < text.length; i++) { if (text.charCodeAt(i) === 10) { n++; } }
    return n;
  }

  function lexicon() {
    if (lexMap) { return lexMap; }
    lexMap = new Map();
    var lines = parseLines(D.words);
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i], sp = s.indexOf(" ");
      if (sp > 0) { lexMap.set(s.slice(0, sp), s.slice(sp + 1)); }
    }
    return lexMap;
  }

  function variants() {
    if (varMap) { return varMap; }
    varMap = new Map();
    if (!D.variants) { return varMap; }
    var lines = parseLines(D.variants);
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i], sp = s.indexOf(" ");
      if (sp <= 0) { continue; }
      var w = s.slice(0, sp);
      var arr = varMap.get(w);
      if (!arr) { arr = []; varMap.set(w, arr); }
      arr.push(s.slice(sp + 1));
    }
    return varMap;
  }

  function reverseText() {
    if (typeof D.reverse === "string") { return D.reverse; }
    if (typeof window !== "undefined" && typeof window.SHAVIAN_REVERSE === "string") { return window.SHAVIAN_REVERSE; }
    if (typeof SHAVIAN_REVERSE !== "undefined" && typeof SHAVIAN_REVERSE === "string") { return SHAVIAN_REVERSE; }
    return null;
  }

  function reverseKeyCount() {
    if (D.counts && typeof D.counts.rev === "number") { return D.counts.rev; }
    var txt = reverseText();
    return txt ? countLines(txt) : 0;
  }

  // Reverse lexicon: trie over phone-key characters. Each terminal node holds
  // the candidate list for that key (sorted by frequency bucket at build time).
  var revTrie = null, revTrieText = null;
  function reverseTrie() {
    var txt = reverseText();
    if (txt === null) { throw new Error("reverse lexicon not loaded"); }
    if (revTrie && revTrieText === txt) { return revTrie; }
    var root = { ch: new Map(), end: null };
    var lines = parseLines(txt);
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i], sp = s.indexOf(" ");
      if (sp <= 0) { continue; }
      var key = s.slice(0, sp);
      var rawCands = s.slice(sp + 1).split(",");
      var arr = new Array(rawCands.length);
      for (var c = 0; c < rawCands.length; c++) {
        var t = rawCands[c];
        var b = t.charCodeAt(t.length - 1);
        var bw = b < 58 ? b - 48 : b - 55;       // base36 digit
        arr[c] = { word: t.slice(0, t.length - 1), bucket: bw };
      }
      var node = root;
      for (var ki = 0; ki < key.length; ki++) {
        var ch = key[ki];
        var nx = node.ch.get(ch);
        if (!nx) { nx = { ch: new Map(), end: null }; node.ch.set(ch, nx); }
        node = nx;
      }
      node.end = arr;
    }
    revTrie = root;
    revTrieText = txt;
    return root;
  }

  /* ------------------------------------------------------- common/rank maps */
  // D.common is the 3000-word frequency list, most frequent first; the rank
  // tells a sentence-starting "The" (rank 2) from a sentence-starting "John"
  // (rank 583) when nameAtStart is enabled.
  var NAME_RANK_CUTOFF = 500;
  var rankMap = null;
  function wordRank(w) {
    if (!rankMap) {
      rankMap = new Map();
      if (D.common) {
        var a = D.common.split(" ");
        for (var i = 0; i < a.length; i++) {
          if (a[i] && !rankMap.has(a[i])) { rankMap.set(a[i], i); }
        }
      }
    }
    var r = rankMap.get(w);
    return r === undefined ? -1 : r;
  }
  function nameLikely(w) {
    var r = wordRank(w);
    return r < 0 || r > NAME_RANK_CUTOFF;
  }

  /* ------------------------------------------------- phone (de)serialisation */
  function decodeEnc(enc) {
    var out = [], stress = 0;
    for (var i = 0; i < enc.length; i++) {
      var c = enc[i];
      if (c === "+") { stress = 1; continue; }
      if (c === "/") { stress = 2; continue; }
      var p = PH_BY_CHAR[c];
      if (!p) { continue; }
      out.push({ p: p, s: stress });
      stress = 0;
    }
    return out;
  }

  function encodePhones(phones) {
    var out = "";
    for (var i = 0; i < phones.length; i++) {
      if (phones[i].s === 1) { out += "+"; }
      else if (phones[i].s === 2) { out += "/"; }
      out += CHAR_BY_PH[phones[i].p] || "";
    }
    return out;
  }

  var P = (typeof window !== "undefined" && window.SHAVIAN_PHONETICS) || window.SHAVIAN_PHONETICS;
  var G2P = window.SHAVIAN_G2P;
  var NUM = window.SHAVIAN_NUMBERS;
  if (!P || !G2P || !NUM) { throw new Error("phonetics / g2p / numbers not loaded"); }
  G2P.configure(foldWord, P.isVowel);
  var phonesToShavian = P.phonesToShavian;
  var phonesToIPA = P.phonesToIPA;
  var lts = G2P.lts;
  var intToWordsStr = NUM.intToWordsStr;
  var intToWords = NUM.intToWords;
  var ordinalWord = NUM.ordinalWord;
  var numberTokenToWords = NUM.numberTokenToWords;
  var numToWordsSafe = NUM.numToWordsSafe;

  /* ------------------------------------------------------------- lookup */
  var decodedCache = new Map();
  function lookup(wordRaw) {
    var word = foldWord(wordRaw);
    var cached = decodedCache.get(word);
    if (cached !== undefined) { return cached; }
    var lex = lexicon();
    var enc = lex.get(word);
    if (enc === undefined) {
      var noAp = word.replace(/'/g, "");
      if (lex.has(noAp)) { enc = lex.get(noAp); word = noAp; }
    }
    if (enc === undefined) {
      var noHy = word.replace(/-/g, "");
      if (lex.has(noHy)) { enc = lex.get(noHy); word = noHy; }
    }
    if (enc === undefined) { decodedCache.set(word, null); return null; }
    var res = { phones: decodeEnc(enc), variants: [] };
    var vm = variants();
    var extra = vm.get(word);
    if (extra) {
      for (var i = 0; i < extra.length; i++) {
        var dec = decodeEnc(extra[i]);
        if (encodePhones(dec) !== encodePhones(res.phones)) { res.variants.push(dec); }
      }
    }
    if (decodedCache.size > 6000) { decodedCache.clear(); }
    decodedCache.set(word, res);
    return res;
  }

  /* --------------------------------------------------------------- readlex */
  var rlMap = null, rlReverse = null;

  function fromCode(code) {
    var out = "";
    for (var i = 0; i < code.length; i++) { out += String.fromCodePoint(0x10450 + code.charCodeAt(i) - 48); }
    return out;
  }

  /* ReadLex marks word signs and reinserted r with capitals in its IPA. */
  var RL_IPA = {
    "\u00d0": "\u00f0\u0259", T: "tu\u02d0", N: "\u00e6nd", V: "\u0252v", F: "f\u0254\u02d0\u0279",
    R: "\u0279", "\u00c6": "\u00e6", "\u2c6d": "\u0251", "\u018f": "\u0259", I: "\u026a", r: "\u0279"
  };
  function rlIPA(s) {
    return s.replace(/[\u00d0TNVFR\u00c6\u2c6d\u018fIr]/g, function (c) { return RL_IPA[c]; });
  }

  function readlex() {
    if (rlMap) { return rlMap; }
    var text = (typeof window !== "undefined" && window.SHAVIAN_READLEX) ||
      (typeof globalThis !== "undefined" && globalThis.SHAVIAN_READLEX) || "";
    rlMap = new Map();
    var lines = parseLines(text);
    for (var i = 0; i < lines.length; i++) {
      var tab = lines[i].indexOf("\t");
      if (tab > 0) { rlMap.set(lines[i].slice(0, tab), lines[i].slice(tab + 1)); }
    }
    return rlMap;
  }

  function readlexEntry(word) {
    var raw = readlex().get(word);
    if (raw === undefined) { return null; }
    var cols = raw.split("\t"), options = [];
    for (var i = 1; i + 1 < cols.length; i += 2) {
      options.push({ shavian: fromCode(cols[i]), ipa: rlIPA(cols[i + 1]) });
    }
    return {
      rp: parseInt(cols[0].charAt(0), 36),
      us: parseInt(cols[0].charAt(1), 36),
      options: options
    };
  }

  /* Conventional spellings that do not follow the dictionary pronunciation. */
  var FIXED_SPELLINGS = new Set(["an", "mr", "mrs"]);

  function normaliseStandard(mode) { return mode === "ga" || mode === "us" ? "ga" : "readlex"; }

  /** General American spelling of one pronunciation. */
  function americanOption(phones, entry) {
    var tokens = P.spellTokens(phones);
    var shavian = tokens.map(function (t) { return t.c; }).join("");
    var known = entry ? entry.options : [];
    var hit = known.filter(function (o) { return o.shavian === shavian; })[0] ||
      known.filter(function (o) { return P.sameSounds(tokens, o.shavian); })[0];
    return { shavian: hit ? hit.shavian : shavian, ipa: phonesToIPA(phones), phones: phones };
  }

  /** All spellings of a word under a standard, the preferred one first. */
  function spellings(word, standard) {
    var entry = readlexEntry(word);
    if (entry && (standard === "readlex" || FIXED_SPELLINGS.has(word))) { return entry.options; }
    var found = lookup(word);
    if (!found) { return entry ? entry.options : null; }
    var seen = dict(), out = [];
    [found.phones].concat(found.variants).forEach(function (phones) {
      var o = americanOption(phones, entry);
      if (!seen[o.shavian]) { seen[o.shavian] = true; out.push(o); }
    });
    return out;
  }

  function chooseSpelling(word, standard, index) {
    var options = spellings(word, standard);
    if (!options) { return null; }
    var chosen = options[index] ? index : 0;
    return { shavian: options[chosen].shavian, ipa: options[chosen].ipa, options: options, chosen: chosen };
  }

  /* ------------------------------------------------------- number words */
  // number naming lives in web/numbers.js; currency/percent wrappers below
  /* ------------------------------------------- letter names (RP, BBC, CEO) */
  var LETTER_NAMES = {
    a: [{ p: "EY", s: 1 }],
    b: [{ p: "B", s: 0 }, { p: "IY", s: 1 }],
    c: [{ p: "S", s: 0 }, { p: "IY", s: 1 }],
    d: [{ p: "D", s: 0 }, { p: "IY", s: 1 }],
    e: [{ p: "IY", s: 1 }],
    f: [{ p: "EH", s: 1 }, { p: "F", s: 0 }],
    g: [{ p: "JH", s: 0 }, { p: "IY", s: 1 }],
    h: [{ p: "EY", s: 1 }, { p: "CH", s: 0 }],
    i: [{ p: "AY", s: 1 }],
    j: [{ p: "JH", s: 0 }, { p: "EY", s: 1 }],
    k: [{ p: "K", s: 0 }, { p: "EY", s: 1 }],
    l: [{ p: "EH", s: 1 }, { p: "L", s: 0 }],
    m: [{ p: "EH", s: 1 }, { p: "M", s: 0 }],
    n: [{ p: "EH", s: 1 }, { p: "N", s: 0 }],
    o: [{ p: "OW", s: 1 }],
    p: [{ p: "P", s: 0 }, { p: "IY", s: 1 }],
    q: [{ p: "K", s: 0 }, { p: "Y", s: 0 }, { p: "UW", s: 1 }],
    r: [{ p: "AA", s: 1 }, { p: "R", s: 0 }],
    s: [{ p: "EH", s: 1 }, { p: "S", s: 0 }],
    t: [{ p: "T", s: 0 }, { p: "IY", s: 1 }],
    u: [{ p: "Y", s: 0 }, { p: "UW", s: 1 }],
    v: [{ p: "V", s: 0 }, { p: "IY", s: 1 }],
    w: [{ p: "D", s: 0 }, { p: "AH", s: 1 }, { p: "B", s: 0 },
        { p: "AH", s: 0 }, { p: "L", s: 0 }, { p: "Y", s: 0 }, { p: "UW", s: 0 }],
    x: [{ p: "EH", s: 1 }, { p: "K", s: 0 }, { p: "S", s: 0 }],
    y: [{ p: "W", s: 0 }, { p: "AY", s: 1 }],
    z: [{ p: "Z", s: 0 }, { p: "IY", s: 1 }]
  };

  function letterName(letter, mode) {
    if (mode === "readlex" && letter === "z") {
      return [{ p: "Z", s: 0 }, { p: "EH", s: 1 }, { p: "D", s: 0 }];
    }
    return LETTER_NAMES[letter] || null;
  }

  // All-caps tokens that are read as words rather than spelled out.
  var ACRONYM_WORDS = new Set(["NASA", "NATO", "AIDS", "LASER", "RADAR", "SCUBA", "COVID", "ASCII", "JSON", "GIF", "SWAT", "FIFA", "UEFA"]);

  /** True when `piece` should be pronounced letter by letter. */
  function isInitialism(piece) {
    if (!/^[A-Z]+$/.test(piece)) { return false; }
    if (piece.length < 2 || piece.length > 4) { return false; }
    return !ACRONYM_WORDS.has(piece);
  }

  function spellOut(piece, mode) {
    var letters = piece.toLowerCase().split(""), out = [], n = letters.length;
    for (var i = 0; i < n; i++) {
      var name = letterName(letters[i], mode);
      if (!name) { return null; }
      // stress pattern of a string of letter names: secondary ... primary,
      // matching CMUdict entries like bbc = B IY2 B IY0 S IY1
      var level = n === 1 ? 1 : (i === n - 1 ? 1 : (i === 0 ? 2 : 0));
      var stressed = false;
      for (var j = 0; j < name.length; j++) {
        var s = name[j].s;
        var ns;
        if (s > 0 && !stressed) { ns = level; stressed = true; }
        else { ns = 0; }
        out.push({ p: name[j].p, s: ns });
      }
    }
    return out;
  }

  /* ------------------------------------------------------- tokenisation */
  var TOKEN_SRC = [
    "((?:[A-Za-z]\\.){2,})",                                                        // 1 dotted initialism U.S.
    "(['\\u2019](?:em|cause|til|tis|twas|twere|n['\\u2019]?))",                     // 2 leading-apostrophe contraction
    "([A-Za-z" + "\\u00C0-\\u024F\\u0250-\\u02AF\\u0300-\\u036F" + "]+(?:['\\u2019-][A-Za-z\\u00C0-\\u024F\\u0250-\\u02AF\\u0300-\\u036F]+)*)", // 3 word
    "(\\d+(?:[.,:\\/]\\d+)*)(st|nd|rd|th)?",                                        // 4 number, 5 ordinal suffix
    "(\\s+)",                                                                        // 6 whitespace
    "([^\\s])"                                                                       // 7 single char
  ].join("|");
  var TOKEN_RE = new RegExp(TOKEN_SRC, "g");

  var PRONOUN_I_RE = /^i(?:'m|'ll|'ve|'d)?$/;
  var SENTENCE_END_RE = /[.!?;:\u2014\u2013]/;

  var CURRENCIES = {
    "$": { one: "dollar", many: "dollars", cent: "cent", cents: "cents" },
    "\u00a3": { one: "pound", many: "pounds", cent: "penny", cents: "pence" },
    "\u20ac": { one: "euro", many: "euros", cent: "cent", cents: "cents" },
    "\u00a5": { one: "yen", many: "yen", cent: "yen", cents: "yen" }
  };

  function isOneValue(intDigits) {
    var t = String(intDigits).replace(/^0+/, "");
    return t === "1";
  }

  function convertSpokenToShavian(spoken, mode, abbrev) {
    var parts = spoken.split(/(\s+|-)/);
    var built = "", ipaParts = [];
    for (var i = 0; i < parts.length; i++) {
      var pt = parts[i];
      if (!pt) { continue; }
      if (!/^[A-Za-z']+$/.test(pt)) { built += pt; continue; }
      var word = pt.toLowerCase();
      var pick = chooseSpelling(word, mode, 0);
      var guess = pick ? null : (lts(word) || []);
      built += abbrev && ABBREV_MAP.has(word) ? ABBREV_MAP.get(word)
        : (pick ? pick.shavian : phonesToShavian(guess));
      ipaParts.push(pick ? pick.ipa : phonesToIPA(guess));
    }
    return { shavian: built, ipa: ipaParts.join(" ") };
  }

  function buildDottedInitialism(token, mode) {
    var out = "", ipaParts = [];
    for (var i = 0; i < token.length; i++) {
      var ch = token.charAt(i);
      if (ch === ".") { out += "."; continue; }
      var ph = spellOut(ch.toUpperCase(), mode);
      if (!ph) { out += ch; continue; }
      out += phonesToShavian(ph);
      ipaParts.push(phonesToIPA(ph));
    }
    return { shavian: out, ipa: ipaParts.join(".") };
  }

  function buildWordToken(token, mode, opts, variantPick, state) {
    var useAbbrev = opts.abbrev !== false;
    var namerDot = opts.namerDot !== false;
    var normToken = foldWord(token);
    var ch0 = token.charAt(0);
    var isUpper = /[A-Za-z\u00c0-\u024f]/.test(ch0) &&
      ch0 === ch0.toUpperCase() && ch0 !== ch0.toLowerCase();

    if (useAbbrev && ABBREV_MAP.has(normToken)) {
      var ab = ABBREV_MAP.get(normToken);
      return {
        text: ab,
        word: { src: token, shavian: ab, abbrev: true, ipa: "", status: "abbrev", pieces: [] }
      };
    }

    var rawPieces = token.split("-");
    var pieces = [], builtParts = [], ipaParts = [], anyGuess = false, anySpell = false;
    for (var pi = 0; pi < rawPieces.length; pi++) {
      var piece = rawPieces[pi];
      var folded = foldWord(piece);
      var picked = null, status = "dict";
      if (isInitialism(piece)) {
        var spPhones = spellOut(piece, mode);
        if (spPhones) {
          picked = { shavian: phonesToShavian(spPhones), ipa: phonesToIPA(spPhones), options: [], chosen: 0 };
          status = "spell";
        }
      }
      if (!picked) {
        var pick = variantPick instanceof Map ? (variantPick.get(folded) || 0)
          : (variantPick && hasOwn(variantPick, folded) ? variantPick[folded] : 0);
        picked = chooseSpelling(folded, mode, pick);
        if (picked && !useAbbrev && ABBREV_MAP.has(folded)) {
          var full = lookup(folded);
          if (full) {
            picked = { shavian: phonesToShavian(full.phones), ipa: picked.ipa, options: [], chosen: 0 };
          }
        }
      }
      if (!picked) {
        var g = lts(folded) || [];
        picked = { shavian: phonesToShavian(g), ipa: phonesToIPA(g), options: [], chosen: 0 };
        status = "guess";
        anyGuess = true;
        if (folded && state.unknown.indexOf(folded) < 0) { state.unknown.push(folded); }
      }
      if (status === "spell") { anySpell = true; }
      pieces.push({
        src: piece, word: folded, folded: folded, shavian: picked.shavian, ipa: picked.ipa,
        status: status, options: picked.options, chosen: picked.chosen
      });
      builtParts.push(picked.shavian);
      ipaParts.push(picked.ipa);
    }
    var built = builtParts.join("-");
    var last = pieces[pieces.length - 1] || { word: normToken, chosen: 0 };
    var statusAll = anyGuess ? "guess" : (anySpell ? "spell" : "dict");

    var propWord = false;
    if (isUpper && namerDot) {
      var allCaps = /^[A-Z]{2,}/.test(token);
      if (!state.firstRealWord) {
        propWord = !PRONOUN_I_RE.test(normToken);
      } else {
        propWord = allCaps || (!!opts.nameAtStart && nameLikely(normToken));
      }
    }
    var item = {
      src: token, word: last.word, shavian: built, ipa: ipaParts.join("-"),
      status: statusAll, proper: propWord, pieces: pieces,
      chosen: last.chosen
    };
    var text = (propWord ? NAMER_DOT : "") + built;
    return { text: text, word: item };
  }

  /* ------------------------------------------------- English -> Shavian */
  function textToShavian(text, opts) {
    opts = opts || {};
    var mode = normaliseStandard(opts.mode);
    var out = "", words = [], segments = [], unknown = [];
    var state = { unknown: unknown, firstRealWord: true };
    var variantPick = opts.variants || {};
    var pendingCurrency = null, pendingMinus = false, skipPctAt = -1;
    var m;
    TOKEN_RE.lastIndex = 0;
    while ((m = TOKEN_RE.exec(text)) !== null) {
      var tok = m[0], idx = m.index;

      if (m[6] !== undefined) {                         // whitespace
        if (tok.indexOf("\n") >= 0) { state.firstRealWord = true; }
        out += tok;
        segments.push({ text: tok });
        continue;
      }

      if (m[1] !== undefined) {                         // dotted initialism e.g. U.S.
        var dotted = buildDottedInitialism(tok, mode);
        var dProp = false;
        var dn = foldWord(tok);
        if (!state.firstRealWord) { dProp = !PRONOUN_I_RE.test(dn); }
        else { dProp = false; }
        var dText = (dProp ? NAMER_DOT : "") + dotted.shavian;
        var dItem = { src: tok, word: tok, shavian: dotted.shavian, ipa: dotted.ipa, status: "spell", proper: dProp, pieces: [] };
        out += dText; words.push(dItem); segments.push({ text: dText, word: dItem });
        state.firstRealWord = false;
        pendingCurrency = null; pendingMinus = false;
        continue;
      }

      if (m[3] !== undefined || m[2] !== undefined) {    // word / contraction
        pendingCurrency = null; pendingMinus = false;
        var builtWord = buildWordToken(tok, mode, opts, variantPick, state);
        out += builtWord.text;
        words.push(builtWord.word);
        segments.push({ text: builtWord.text, word: builtWord.word });
        state.firstRealWord = false;
        continue;
      }

      if (m[4] !== undefined) {                         // number
        var numRaw = m[4] + (m[5] || "");
        var spoken = numberTokenToWords(numRaw);
        var currency = pendingCurrency; pendingCurrency = null;
        var neg = pendingMinus; pendingMinus = false;
        var afterIdx = idx + numRaw.length;
        var hasPct = text.charAt(afterIdx) === "%";
        if (spoken === null) {
          var rawOut = (currency || "") + (neg ? "-" : "") + numRaw;
          var rawItem = { src: rawOut, word: null, shavian: rawOut, ipa: "", status: "num", spoken: "", pieces: [], raw: true };
          out += rawOut; words.push(rawItem); segments.push({ text: rawOut, word: rawItem });
          state.firstRealWord = false;
          continue;
        }
        if (currency) {
          var cur = CURRENCIES[currency];
          var mDec2 = /^(\d+)\.(\d{2})$/.exec(numRaw);
          if (cur.cents && mDec2) {
            spoken = intToWordsStr(mDec2[1]) + " " + (isOneValue(mDec2[1]) ? cur.one : cur.many) +
              " and " + intToWordsStr(mDec2[2]) + " " + (mDec2[2] === "01" ? cur.cent : cur.cents);
          } else {
            var intDigits = numRaw.split(/[.,]/)[0];
            spoken = spoken + " " + (isOneValue(intDigits) && !/[.,]/.test(numRaw) ? cur.one : cur.many);
          }
        }
        if (hasPct) { spoken += " percent"; skipPctAt = afterIdx; }
        if (neg) { spoken = "minus " + spoken; }
        var conv = convertSpokenToShavian(spoken, mode, opts.abbrev !== false);
        var srcNum = (currency || "") + (neg ? "-" : "") + numRaw + (hasPct ? "%" : "");
        var numItem = { src: srcNum, word: null, spoken: spoken, shavian: conv.shavian, ipa: conv.ipa, status: "num", pieces: [] };
        out += conv.shavian; words.push(numItem); segments.push({ text: conv.shavian, word: numItem });
        state.firstRealWord = false;
        continue;
      }

      // single punctuation / symbol
      var ch = tok;
      if (ch === "$" || ch === "\u00a3" || ch === "\u20ac" || ch === "\u00a5") {
        if (/^\d/.test(text.charAt(idx + 1))) { pendingCurrency = ch; continue; }
      }
      if (ch === "-" && /^[$ \u00a3\u20ac\u00a5]?\d/.test(text.slice(idx + 1)) &&
          (idx === 0 || !/[A-Za-z0-9]/.test(text.charAt(idx - 1)))) {
        pendingMinus = true; continue;
      }
      if (ch === "%" && idx === skipPctAt) { skipPctAt = -1; continue; }
      pendingCurrency = null; pendingMinus = false;
      out += ch;
      segments.push({ text: ch });
      if (SENTENCE_END_RE.test(ch)) { state.firstRealWord = true; }
    }
    var ipaSentence = words.filter(function (w) { return w.ipa; })
      .map(function (w) { return "/" + w.ipa + "/"; }).join(" ");
    return { shavian: out, words: words, ipa: ipaSentence, unknown: unknown, segments: segments };
  }

  /* -------------------------------------------------- Shavian -> English */
  // Pre-compute the phone-key options of each Shavian character.
  var SH_KEY_OPTS = dict();
  (function () {
    for (var ch in SH_TO_PH) {
      var opts = SH_TO_PH[ch], list = [];
      for (var i = 0; i < opts.length; i++) {
        var seq = opts[i], key = "", phones = [], ok = true;
        for (var j = 0; j < seq.length; j++) {
          var kc = CHAR_BY_PH[seq[j]];
          if (kc === undefined) { ok = false; break; }
          key += kc; phones.push(seq[j]);
        }
        if (ok) { list.push({ key: key, phones: phones }); }
      }
      SH_KEY_OPTS[ch] = list;
    }
  })();


  function keyOf(phones) {
    var s = "";
    for (var i = 0; i < phones.length; i++) { s += CHAR_BY_PH[phones[i].p] || ""; }
    return s;
  }

  /** Backwards-compatible: all phone readings of a Shavian string (capped). */
  function shavianToPhoneSets(sw) {
    var chars = Array.from(sw);
    var out = [];
    function rec(i, acc) {
      if (out.length > 24) { return; }
      if (i >= chars.length) { out.push(acc.slice()); return; }
      var opts = SH_TO_PH[chars[i]];
      if (!opts) { rec(i + 1, acc); return; }
      for (var k2 = 0; k2 < opts.length; k2++) {
        var seq = opts[k2], add = [];
        for (var j = 0; j < seq.length; j++) { add.push({ p: seq[j], s: 0 }); }
        rec(i + 1, acc.concat(add));
      }
    }
    rec(0, []);
    return out;
  }

  // Collect all dictionary edges starting at character position i.
  function charEdges(chars, i, trie) {
    var edges = [];
    var n = chars.length;
    function dfs(pos, node, key, collectedPhones) {
      if (pos > i && node.end) {
        edges.push({ j: pos, cands: node.end, key: key, phones: collectedPhones });
      }
      if (pos >= n) { return; }
      var opts = SH_KEY_OPTS[chars[pos]];
      if (!opts) { return; }
      for (var o = 0; o < opts.length; o++) {
        var opt = opts[o], nd = node, ok = true;
        for (var ki = 0; ki < opt.key.length; ki++) {
          nd = nd.ch.get(opt.key[ki]);
          if (!nd) { ok = false; break; }
        }
        if (ok) { dfs(pos + 1, nd, key + opt.key, collectedPhones.concat(opt.phones)); }
      }
    }
    dfs(i, trie, "", []);
    return edges;
  }

  function respell(phones) {
    var rules = T.respell, i = 0, out = "";
    while (i < phones.length) {
      var hit = null;
      for (var r = 0; r < rules.length; r++) {
        var seq = rules[r][0];
        if (i + seq.length <= phones.length) {
          var ok = true;
          for (var j = 0; j < seq.length; j++) { if (phones[i + j].p !== seq[j]) { ok = false; break; } }
          if (ok) { hit = rules[r]; break; }
        }
      }
      if (hit) { out += hit[1]; i += hit[0].length; }
      else { out += ipaToLetterGuess(phones[i].p); i += 1; }
    }
    return out;
  }

  function ipaToLetterGuess(p) {
    switch (p) {
      case "AA": return "ah"; case "AE": return "a"; case "AH": return "uh";
      case "AO": return "aw"; case "AW": return "ow"; case "AY": return "i";
      case "B": return "b"; case "CH": return "ch"; case "D": return "d";
      case "DH": return "th"; case "EH": return "e"; case "ER": return "er";
      case "EY": return "ay"; case "F": return "f"; case "G": return "g";
      case "HH": return "h"; case "IH": return "i"; case "IY": return "ee";
      case "JH": return "j"; case "K": return "k"; case "L": return "l";
      case "M": return "m"; case "N": return "n"; case "NG": return "ng";
      case "OW": return "ow"; case "OY": return "oi"; case "P": return "p";
      case "R": return "r"; case "S": return "s"; case "SH": return "sh";
      case "T": return "t"; case "TH": return "th"; case "UH": return "oo";
      case "UW": return "oo"; case "V": return "v"; case "W": return "w";
      case "Y": return "y"; case "Z": return "z"; case "ZH": return "zh";
      case "AX": return "a"; case "AXR": return "er"; default: return "?";
    }
  }

  function finalizeWord(res, opts) {
    // res.text lower-case from lexicon/segments
    if (opts && opts.recase === false) { return res; }
    var txt = res.text;
    // standalone "i" and "i'" contractions
    txt = txt.replace(/\bi(?='(?:m|s|ve|ll|d|re)\b)/g, "I").replace(/\bi\b/g, "I");
    res.text = txt;
    return res;
  }

  function capitalizeFirst(txt) {
    for (var i = 0; i < txt.length; i++) {
      var c = txt.charAt(i);
      if (/[a-z]/.test(c)) {
        return txt.slice(0, i) + c.toUpperCase() + txt.slice(i + 1);
      }
      if (!/[\s"'(\[\-]/.test(c)) { return txt; }
    }
    return txt;
  }

  /* Shavian -> words, from every ReadLex spelling. */
  function readlexReverse() {
    if (rlReverse) { return rlReverse; }
    rlReverse = new Map();
    readlex().forEach(function (raw, word) {
      var cols = raw.split("\t");
      for (var i = 1; i + 1 < cols.length; i += 2) {
        var key = fromCode(cols[i]), list = rlReverse.get(key);
        if (!list) { list = []; rlReverse.set(key, list); }
        list.push({
          word: word, order: (i - 1) / 2,
          rp: parseInt(cols[0].charAt(0), 36), us: parseInt(cols[0].charAt(1), 36)
        });
      }
    });
    return rlReverse;
  }

  function wholeWord(res, cands, freqKey, edge) {
    var seen = dict();
    var ranked = cands.slice().sort(function (a, b) {
      var fa = freqKey === "rp" ? a.rp + a.us : a.us, fb = freqKey === "rp" ? b.rp + b.us : b.us;
      return (a.order - b.order) || (fb - fa) || (a.word.length - b.word.length) ||
        (a.word < b.word ? -1 : 1);
    }).filter(function (c) {
      if (seen[c.word]) { return false; }
      seen[c.word] = true;
      return true;
    });
    res.cands = ranked.slice(0, 4).map(function (c) { return { word: c.word, bucket: c[freqKey] }; });
    res.homophones = res.cands.slice(1).map(function (c) { return c.word; });
    res.alts = res.homophones;
    res.text = res.cands[0].word;
    if (edge) {
      res.phones = edge.phones.map(function (p) { return { p: p, s: 0 }; });
      res.ipa = phonesToIPA(res.phones);
    } else {
      var known = spellings(res.text, freqKey === "rp" ? "readlex" : "ga") || [];
      var match = known.filter(function (o) { return o.shavian === res.src; })[0] || known[0];
      res.ipa = match ? match.ipa : "";
    }
    res.segments = [{ text: res.text, kind: "word" }];
    return res;
  }

  function decodeWord(sw, trie, opts) {
    var chars = Array.from(sw);
    var n = chars.length;
    var res = { src: sw, shavian: sw, status: "dict", complete: true, cands: [], homophones: [], segments: [], segmented: false };

    // A lone abbreviation letter stands for its whole word.
    if (ABBREV_WORDS.has(sw)) {
      res.text = ABBREV_WORDS.get(sw);
      res.ipa = "";
      res.segments = [{ text: res.text, kind: "word" }];
      return res;
    }

    var standard = normaliseStandard(opts && opts.mode);
    var direct = readlexReverse().get(sw);
    if (direct && standard === "readlex") { return wholeWord(res, direct, "rp", null); }

    // 1. whole-word match: any complete reading. charEdges enumerates readings
    //    in the character table's option order (the accent's primary mapping
    //    A small bonus for the primary (first) reading keeps the writer's
    //    accent mapping ahead of secondary readings on near-ties, while a much
    //    more frequent secondary reading (UK "bath" = AE, not AA "Ba'ath")
    //    can still win on frequency.
    var wholeEdges = charEdges(chars, 0, trie).filter(function (e) { return e.j === n; });
    var hit = null, hitScore = -1;
    for (var we = 0; we < wholeEdges.length; we++) {
      var wc = wholeEdges[we].cands[0];
      var wsc = wc.bucket + (we === 0 ? 2 : 0);
      if (wsc > hitScore) {
        hitScore = wsc;
        hit = { edge: wholeEdges[we], cands: wholeEdges[we].cands };
      }
    }
    if (direct) {
      return wholeWord(res, direct.concat(hit ? hit.cands.map(function (c) {
        return { word: c.word, us: c.bucket, order: 0 };
      }) : []), "us", null);
    }
    if (hit) {
      return wholeWord(res, hit.cands.map(function (c) { return { word: c.word, us: c.bucket, order: 0 }; }), "us", hit.edge);
    }

    // 2. Viterbi over character positions (dictionary edges + unknown skips)
    var NEG = -Infinity;
    var best = new Float64Array(n + 1).fill(NEG);
    var back = new Array(n + 1);
    best[0] = 0;
    for (var i = 0; i < n; i++) {
      if (best[i] === NEG) { continue; }
      var edges = charEdges(chars, i, trie);
      for (var q = 0; q < edges.length; q++) {
        var ed = edges[q];
        var c0 = ed.cands[0];
        var sc = best[i] + c0.bucket * 0.85 - 3;
        if (sc > best[ed.j]) {
          best[ed.j] = sc;
          back[ed.j] = { from: i, key: ed.key, cands: ed.cands };
        }
      }
      // unknown character: skip it and respell its first reading
      var optsCh = SH_KEY_OPTS[chars[i]];
      var ph = optsCh && optsCh.length ? optsCh[0].phones.map(function (p) { return { p: p, s: 0 }; }) : [];
      var scU = best[i] - 8 * Math.max(1, ph.length);
      if (scU > best[i + 1]) {
        best[i + 1] = scU;
        back[i + 1] = { from: i, unknown: true, phones: ph };
      }
    }
    if (best[n] === NEG) {
      // should not happen (every Shavian letter has at least one reading), but
      // degrade gracefully
      res.status = "guess"; res.complete = false; res.segmented = true;
      res.text = respell([]);
      res.segments = [{ text: res.text, kind: "guess" }];
      return res;
    }
    var path = [], pos = n;
    while (pos > 0) {
      var bk = back[pos];
      if (!bk) { break; }
      path.unshift(bk);
      pos = bk.from;
    }
    var segs = [], phonesAll = [], anyUnknown = false;
    for (var s = 0; s < path.length; s++) {
      var step = path[s];
      if (step.unknown) {
        anyUnknown = true;
        for (var pu = 0; pu < step.phones.length; pu++) { phonesAll.push({ p: step.phones[pu].p, s: 0 }); }
        segs.push({ text: respell(step.phones), kind: "guess" });
      } else {
        for (var pk = 0; pk < step.key.length; pk++) { phonesAll.push({ p: PH_BY_CHAR[step.key[pk]], s: 0 }); }
        segs.push({ text: step.cands[0].word, kind: "word", bucket: step.cands[0].bucket });
      }
    }
    res.segments = segs;
    res.text = segs.map(function (x) { return x.text; }).join(" ");
    res.complete = !anyUnknown;
    res.status = anyUnknown ? "guess" : "dict";
    res.segmented = segs.length > 1;
    res.phones = phonesAll;
    res.ipa = phonesToIPA(phonesAll);
    return res;
  }

  function shavianToEnglish(text, opts) {
    opts = opts || {};
    var recase = opts.recase !== false;
    var trie = reverseTrie();
    var out = "", outWords = [], segments = [];
    var anyGuess = false;
    var sentenceStart = true, capitalizeNext = false;
    var i = 0, n = text.length;

    while (i < n) {
      var c = text.charAt(i);
      if (/\s/.test(c)) {
        var ws = c;
        i++;
        while (i < n && /\s/.test(text.charAt(i))) { ws += text.charAt(i); i++; }
        out += ws;
        segments.push({ text: ws });
        continue;
      }
      if (c === "\u00b7") {                        // namer dot (not part of output)
        var nextCp = i + 1 < n ? String.fromCodePoint(text.codePointAt(i + 1)) : "";
        if (/[\u{10450}-\u{1047F}]/u.test(nextCp)) {
          capitalizeNext = true;
          i++;
          continue;
        }
        // dot followed by a non-Shavian character: keep it verbatim
        out += c; segments.push({ text: c }); i++; continue;
      }
      // grab a maximal run of Shavian characters
      var cp = String.fromCodePoint(text.codePointAt(i));
      if (/[\u{10450}-\u{1047F}]/u.test(cp)) {
        var run = "";
        while (i < n) {
          var cc = String.fromCodePoint(text.codePointAt(i));
          if (!/[\u{10450}-\u{1047F}]/u.test(cc)) { break; }
          run += cc; i += cc.length;
        }
        var res = decodeWord(run, trie, opts);
        finalizeWord(res, opts);
        if (recase && (capitalizeNext || sentenceStart)) {
          res.text = capitalizeFirst(res.text);
        }
        capitalizeNext = false;
        out += res.text;
        outWords.push(res);
        segments.push({ text: res.text, word: res });
        if (!res.complete) { anyGuess = true; }
        sentenceStart = false;
        continue;
      }
      // Latin letters / digits: keep verbatim (do not destroy user text)
      if (/[A-Za-z0-9]/.test(c)) {
        var lrun = "";
        while (i < n && /[A-Za-z0-9]/.test(text.charAt(i))) { lrun += text.charAt(i); i++; }
        capitalizeNext = false;
        out += lrun;
        var mixed = { src: lrun, text: lrun, status: "mixed", complete: true, cands: [], homophones: [], segments: [] };
        outWords.push(mixed);
        segments.push({ text: lrun, word: mixed });
        sentenceStart = false;
        continue;
      }
      // other punctuation / symbols: preserve
      capitalizeNext = false;
      out += c;
      segments.push({ text: c });
      if (/[.!?]/.test(c)) { sentenceStart = true; }
      i++;
    }
    return { english: out, words: outWords, anyGuess: anyGuess, segments: segments };
  }

  /* --------------------------------------------------------------- lookup API */
  function describeWord(word, mode) {
    var standard = normaliseStandard(mode);
    var options = spellings(foldWord(word), standard);
    return options ? { word: word, standard: standard, options: options } : null;
  }

  return {
    T: T, D: D,
    foldWord: foldWord,
    decodeEnc: decodeEnc, encodePhones: encodePhones,
    phonesToIPA: phonesToIPA, phonesToShavian: phonesToShavian,
    spellings: spellings, readlexEntry: readlexEntry,
    shavianToPhoneSets: shavianToPhoneSets, keyOf: keyOf,
    lookup: lookup, describeWord: describeWord, lts: lts,
    textToShavian: textToShavian, shavianToEnglish: shavianToEnglish,
    respell: respell, intToWords: intToWords, ordinalWord: ordinalWord,
    numberTokenToWords: numberTokenToWords, numToWordsSafe: numToWordsSafe,
    spellOut: spellOut, isInitialism: isInitialism,
    stats: function () {
      return { words: lexicon().size, rev: reverseKeyCount() };
    }
  };
});
