/* Phonetics layer: ARPABET (US/CMUdict) or UK phoneme tokens -> Shavian + IPA.
 * Loaded as a plain script so the app keeps working over file:// (Electron, Android).
 */
(function (root) {
  "use strict";
  var T = (typeof window !== "undefined" && window.SHAVIAN_TABLES) || (typeof SHAVIAN_TABLES !== "undefined" ? SHAVIAN_TABLES : null);
  if (!T) { throw new Error("SHAVIAN_TABLES not loaded"); }
  function dict() { return Object.create(null); }
  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  var PH2SH_US = T.ph2sh_us;
  var IPA = T.ipa, IPA_LONG = dict(), IPA_RED = T.ipaReduced;
  T.ipaLong.forEach(function (p) { IPA_LONG[p] = true; });
  var SH_BY_NAME = dict();
  T.letters.forEach(function (l) { SH_BY_NAME[l.n] = l.c; });
  var VOWEL = dict();
  T.vowels.forEach(function (v) { VOWEL[v] = true; });
  function isVowel(p) { return !!VOWEL[p]; }
  var FOLD_MAP = {
    "\u00e6": "ae", "\u0153": "oe", "\u00df": "ss", "\u00f8": "o",
    "\u0142": "l", "\u0111": "d", "\u00f0": "d", "\u00fe": "th",
    "\u0131": "i", "\u0127": "h"
  };
  // Minimal copy of the engine's word folding (lowercase + strip diacritics)
  // so the UK lexical sets can be looked up with accented words too.
  function foldWord(s) {
    s = String(s).toLowerCase().replace(/[\u2018\u2019\u02bc]/g, "'");
    if (/[\u00c0-\u024f\u1e00-\u1eff]/.test(s)) {
      s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    }
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      out += hasOwn(FOLD_MAP, c) ? FOLD_MAP[c] : c;
    }
    return out;
  }

  /* ------------------------------------------------------------ IPA output
   * Stress marks sit at syllable onsets, so a post-vocalic consonant run has
   * to be split the way English actually syllabifies: C1 . C2V unless the tail
   * is a legal onset cluster (str-, spr-, skr-, spl-, s+liquid, ...).
   * The output is a broad phonemic transcription (no allophones, no syllabic
   * diacritics; CMUdict itself spells syllabic consonants with AH0).
   */
  var P_LIQUIDS = dict(); ["L", "R", "W", "Y"].forEach(function (x) { P_LIQUIDS[x] = 1; });
  var P_GLIDES = dict(); ["Y", "W"].forEach(function (x) { P_GLIDES[x] = 1; });
  var P_SONORANT = dict(); ["M", "N", "NG", "L", "R"].forEach(function (x) { P_SONORANT[x] = 1; });
  var P_OBSTR = dict();
  ["P", "T", "K", "B", "D", "G", "F", "V", "TH", "DH", "SH", "ZH", "HH", "CH", "JH"]
    .forEach(function (x) { P_OBSTR[x] = 1; });
  var P_ONSET3 = dict(); ["STR", "SPR", "SKR", "SKW", "SPL", "SKL"].forEach(function (x) { P_ONSET3[x] = 1; });

  function onset2(first, second) {
    if (first === "S") { return !P_SONORANT[second]; }
    if (P_OBSTR[first] && P_LIQUIDS[second]) { return true; }
    return false;
  }

  function onsetSplit(pend) {
    // index at which the next syllable starts (pend = array of consonant codes)
    var n = pend.length;
    if (n <= 1) { return 0; }
    if (n >= 3 && P_ONSET3[pend.slice(n - 3).join("")]) { return n - 3; }
    var last = pend[n - 1], prev = pend[n - 2];
    if (P_GLIDES[last]) {
      if (!P_SONORANT[prev] && !P_LIQUIDS[prev]) { return n - 2; }
      return n - 1;
    }
    if (onset2(prev, last)) { return n - 2; }
    return n - 1;
  }

  function ipaOf(ph, st) {
    var base;
    if (st === 0 && IPA_RED[ph]) { base = IPA_RED[ph]; }
    else if (st > 0 && IPA_LONG[ph]) { base = IPA[ph] + "\u02d0"; }
    else { base = IPA[ph]; }
    return base || "";
  }

  /** Generic IPA renderer over tokens {code, ipa, s, vowel}. */
  function renderTokensIPA(tokens) {
    var out = "", pend = [];
    function flush(mark) {
      if (!mark) {
        for (var i = 0; i < pend.length; i++) { out += pend[i].ipa; }
        return;
      }
      var cut = onsetSplit(pend.map(function (x) { return x.code; }));
      for (var j = 0; j < cut; j++) { out += pend[j].ipa; }
      out += mark;
      for (var k2 = cut; k2 < pend.length; k2++) { out += pend[k2].ipa; }
    }
    for (var t = 0; t < tokens.length; t++) {
      var tk = tokens[t];
      if (tk.vowel) {
        flush(tk.s === 1 ? "\u02c8" : (tk.s === 2 ? "\u02cc" : ""));
        pend = [];
        out += tk.ipa;
      } else {
        pend.push(tk);
      }
    }
    flush("");
    return out;
  }


  /** Fast US IPA renderer (the generic token renderer allocates too much for
      the common path); produces exactly the same string. */
  function phonesToIPAUS(phones) {
    var out = "", pend = [], i, k;
    function flush(mark) {
      if (!mark) {
        for (k = 0; k < pend.length; k++) { out += pend[k].t; }
        return;
      }
      var cut = onsetSplit(pend.map(function (x) { return x.p; }));
      for (k = 0; k < cut; k++) { out += pend[k].t; }
      out += mark;
      for (k = cut; k < pend.length; k++) { out += pend[k].t; }
    }
    for (i = 0; i < phones.length; i++) {
      var ph = phones[i].p, st = phones[i].s || 0;
      if (isVowel(ph)) {
        flush(st === 1 ? "\u02c8" : (st === 2 ? "\u02cc" : ""));
        pend = [];
        out += ipaOf(ph, st);
      } else {
        pend.push({ p: ph, t: ipaOf(ph, st) });
      }
    }
    flush("");
    return out;
  }

  /* ---------------------------------------------------------- UK / RP layer
   * A US (CMUdict) phone string is converted into a sequence of UK phoneme
   * tokens; each token knows both its Shavian letter and its IPA rendering, so
   * the Shavian line and the IPA line of the UK mode can never disagree.
   */
  var UK_DEFS = (function () {
    function d(name, ipa, vowel) { return { sh: SH_BY_NAME[name] || "", ipa: ipa, vowel: !!vowel }; }
    var m = dict();
    var cons = {
      P: ["Peep", "p"], B: ["Bib", "b"], T: ["Tot", "t"], D: ["Dead", "d"],
      K: ["Kick", "k"], G: ["Gag", "\u0261"], F: ["Fee", "f"], V: ["Vow", "v"],
      TH: ["Thigh", "\u03b8"], DH: ["They", "\u00f0"], S: ["So", "s"], Z: ["Zoo", "z"],
      SH: ["Sure", "\u0283"], ZH: ["Measure", "\u0292"], CH: ["Church", "t\u0283"],
      JH: ["Judge", "d\u0292"], Y: ["Yea", "j"], W: ["Woe", "w"], NG: ["Hung", "\u014b"],
      HH: ["Ha-ha", "h"], L: ["Loll", "l"], R: ["Roar", "\u0279"], M: ["Mime", "m"], N: ["Nun", "n"]
    };
    Object.keys(cons).forEach(function (k) { m[k] = d(cons[k][0], cons[k][1], false); });
    var vowels = {
      KIT: ["If", "\u026a"], DRESS: ["Egg", "e"], TRAP: ["Ash", "\u00e6"],
      BATH: ["Ah", "\u0251\u02d0"], LOT: ["On", "\u0252"], THOUGHT: ["Awe", "\u0254\u02d0"],
      STRUT: ["Up", "\u028c"], FOOT: ["Wool", "\u028a"], GOOSE: ["Ooze", "u\u02d0"],
      FLEECE: ["Eat", "i\u02d0"], FACE: ["Age", "e\u026a"], PRICE: ["Ice", "a\u026a"],
      CHOICE: ["Oil", "\u0254\u026a"], GOAT: ["Oak", "\u0259\u028a"], MOUTH: ["Out", "a\u028a"],
      COMMA: ["Ado", "\u0259"], NURSE: ["Err", "\u025c\u02d0"],
      NEAR: ["Ear", "\u026a\u0259"], SQUARE: ["Air", "e\u0259"],
      START: ["Are", "\u0251\u02d0"], NORTH: ["Or", "\u0254\u02d0"],
      YEW: ["Yew", "ju\u02d0"]
    };
    Object.keys(vowels).forEach(function (k) { m[k] = d(vowels[k][0], vowels[k][1], true); });
    return m;
  })();

  function ukTok(code, s) {
    var def = UK_DEFS[code];
    return { code: code, sh: def.sh, ipa: def.ipa, s: s || 0, vowel: def.vowel };
  }

  function setOf(words) {
    var m = dict();
    words.split(/\s+/).forEach(function (w) { if (w) { m[w] = true; } });
    return m;
  }

  // Lexical sets that CMUdict's American phonemes cannot distinguish by rule.
  var UK_BATH = setOf(
    "ask asks asking asked bath baths can't dance dances danced dancing chance chances advance advances advanced " +
    "answer answers answered plant plants planted planting grant grants granted branch branches demand demands command commands " +
    "class classes classroom glass glasses grass pass passes passed passing past fast faster fastest last lasts lasting " +
    "task tasks mask masks basket baskets master masters castle castles laugh laughs laughing laughter path paths half halves calf " +
    "after craft crafts draft drafts staff aunt aunts sample samples example examples rather father palm calm calmness " +
    "bra spa pa ma grandpa tomato vase clerk sergeant"
  );
  var UK_CLOTH = setOf(
    "dog dogs gone off office offices officer often soft softer softly lost cost costs costing cross crosses crossed crossing " +
    "boss bosses cloth long longer longest song songs strong stronger wrong wrongly along belong belongs coffee cough coughs broth " +
    "moth moths frost loss losses toss moss gloss hog hogs log logs fog frog frogs blog blogs wash washes washed washing " +
    "frosty coughs trough"
  );
  // IH + R + vowel words that are NEAR /ɪə/ (period, serious, hero, zero ...);
  // all other IH R + vowel words (spirit, mirror, lyric) stay KIT + r.
  var UK_NEAR_R = setOf(
    "period periods periodic serious seriously seriousness experience experiences experienced interior exterior superior inferior " +
    "cereal cereals material materials mysterious hero heroes heroic heroin zero zeros stereo theory theories theoretical " +
    "nuclear query queries weary weariness appearance clearance clearance coherence bacteria cafeteria serum serum serial series " +
    "query piers beer beers fear fears near nearer nearest dear dearer clear clearer year years ear ears tear tears gear gears"
  );
  // CMUdict writes the -urry/-orrow set with NURSE (ER) even though RP has /ʌr/.
  var UK_PHONE_OVERRIDES = {
    hurry: "HH AH1 R IY0", hurries: "HH AH1 R IY0 Z", hurried: "HH AH1 R IY0 D", hurrying: "HH AH1 R IY0 IH0 NG",
    curry: "K AH1 R IY0", curries: "K AH1 R IY0 Z",
    flurry: "F L AH1 R IY0",
    worry: "W AH1 R IY0", worries: "W AH1 R IY0 Z", worried: "W AH1 R IY0 D", worrying: "W AH1 R IY0 IH0 NG",
    courage: "K AH1 R IH0 JH", courageous: "K AH0 R EY1 JH AH0 S",
    encourage: "IH0 N K AH1 R IH0 JH", encouraged: "IH0 N K AH1 R IH0 JH D", encouraging: "IH0 N K AH1 R IH0 JH IH0 NG",
    current: "K AH1 R AH0 N T", currents: "K AH1 R AH0 N T S", currency: "K AH1 R AH0 N S IY0",
    flourish: "F L AH1 R IH0 SH", nourish: "N AH1 R IH0 SH"
  };
  var UK_OVERRIDE_CACHE = null;
  function ukOverride(word) {
    if (!hasOwn(UK_PHONE_OVERRIDES, word)) { return null; }
    if (!UK_OVERRIDE_CACHE) { UK_OVERRIDE_CACHE = dict(); }
    if (!UK_OVERRIDE_CACHE[word]) { UK_OVERRIDE_CACHE[word] = parsePhoneString(UK_PHONE_OVERRIDES[word]); }
    return UK_OVERRIDE_CACHE[word];
  }

  function parsePhoneString(str) {
    var parts = str.trim().split(/\s+/), out = [];
    for (var i = 0; i < parts.length; i++) {
      var m = /^([A-Z]+)([012])?$/.exec(parts[i]);
      if (m) { out.push({ p: m[1], s: m[2] ? parseInt(m[2], 10) : 0 }); }
    }
    return out;
  }

  function ukVowelToken(p, s, word) {
    switch (p) {
      case "AA": return ukTok(hasOwn(UK_BATH, word) ? "BATH" : "LOT", s);
      case "AE": return ukTok(hasOwn(UK_BATH, word) ? "BATH" : "TRAP", s);
      case "EH": return ukTok("DRESS", s);
      case "IH": return ukTok("KIT", s);
      case "IY": {
        var ft = ukTok("FLEECE", s);
        if (s === 0) { ft.ipa = "i"; }   // happy vowel is short /i/ in RP
        return ft;
      }
      case "AO": return ukTok(hasOwn(UK_CLOTH, word) ? "LOT" : "THOUGHT", s);
      case "UH": return ukTok("FOOT", s);
      case "UW": return ukTok("GOOSE", s);
      case "AH": return s === 0 ? ukTok("COMMA", 0) : ukTok("STRUT", s);
      case "AX": return ukTok("COMMA", 0);
      case "EY": return ukTok("FACE", s);
      case "AY": return ukTok("PRICE", s);
      case "OY": return ukTok("CHOICE", s);
      case "OW": return ukTok("GOAT", s);
      case "AW": return ukTok("MOUTH", s);
      default: return null;
    }
  }

  function ukTokens(phones, wordRaw) {
    var word = foldWord(wordRaw || "");
    phones = ukOverride(word) || phones;
    var out = [], n = phones.length, i = 0;
    while (i < n) {
      var p = phones[i].p, s = phones[i].s || 0;
      var pn = i + 1 < n ? phones[i + 1] : null;
      var pn2 = i + 2 < n ? phones[i + 2] : null;
      // Y + UW -> Yew ligature
      if (p === "Y" && pn && pn.p === "UW") {
        out.push(ukTok("YEW", pn.s || s)); i += 2; continue;
      }
      // NURSE / lettER
      if (p === "ER" || p === "AXR") {
        out.push(ukTok((s === 0 || p === "AXR") ? "COMMA" : "NURSE", s)); i += 1; continue;
      }
      if (isVowel(p)) {
        if (pn && pn.p === "R") {
          var nextVowel = !!(pn2 && isVowel(pn2.p));
          var t1 = null, linkR = false, extra = null;
          switch (p) {
            case "AA":
              if (nextVowel) { t1 = ukTok("LOT", s); linkR = true; }
              else { t1 = ukTok("START", s); }
              break;
            case "AE":
              if (nextVowel) { t1 = ukTok("TRAP", s); linkR = true; }
              else { t1 = ukTok("SQUARE", s); }
              break;
            case "EH":
              if (nextVowel) { t1 = ukTok("DRESS", s); linkR = true; }
              else { t1 = ukTok("SQUARE", s); }
              break;
            case "IH":
              if (nextVowel) {
                if (hasOwn(UK_NEAR_R, word)) { t1 = ukTok("NEAR", s); linkR = true; }
                else { t1 = ukTok("KIT", s); linkR = true; }
              } else { t1 = ukTok("NEAR", s); }
              break;
            case "IY":
              if (nextVowel) { t1 = ukTok("FLEECE", s); linkR = true; }
              else { t1 = ukTok("NEAR", s); }
              break;
            case "AO":
              if (nextVowel) { t1 = ukTok("THOUGHT", s); linkR = true; }
              else { t1 = hasOwn(UK_CLOTH, word) ? ukTok("LOT", s) : ukTok("NORTH", s); }
              break;
            case "UH":
              if (nextVowel) { t1 = ukTok("FOOT", s); linkR = true; }
              else { t1 = ukTok("FOOT", s); extra = ukTok("COMMA", 0); }
              break;
            default:
              t1 = ukVowelToken(p, s, word);
              linkR = nextVowel;
          }
          if (t1) {
            out.push(t1);
            if (extra) { out.push(extra); }
            if (linkR) { out.push(ukTok("R", 0)); }
            i += 2; continue;
          }
        }
        var vt = ukVowelToken(p, s, word);
        if (vt) { out.push(vt); i += 1; continue; }
      }
      // consonants
      if (p === "R") {
        // post-vocalic r is dropped unless it links to a following vowel
        var prevVowel = i > 0 && isVowel(phones[i - 1].p);
        if (prevVowel && !(pn && isVowel(pn.p))) { i += 1; continue; }
        out.push(ukTok("R", 0)); i += 1; continue;
      }
      if (hasOwn(UK_DEFS, p)) { out.push(ukTok(p, 0)); i += 1; continue; }
      i += 1;
    }
    return out;
  }

  function renderTokensShavian(tokens) {
    var out = "";
    for (var i = 0; i < tokens.length; i++) { out += tokens[i].sh; }
    return out;
  }

  /* --------------------------------------------------- phones -> Shavian/US */
  function phonesToShavianUS(phones) {
    var map = PH2SH_US;
    var out = "", i;
    for (i = 0; i < phones.length; i++) {
      var p = phones[i].p, s = phones[i].s || 0;
      var next = i + 1 < phones.length ? phones[i + 1] : null;
      if (p === "Y" && next && next.p === "UW") { out += SH_BY_NAME.Yew; i++; continue; }
      if (p === "AH" && s === 0) { out += map.AX; continue; }
      var c = map[p];
      if (c) { out += c; }
    }
    return out;
  }

  function phonesToShavian(phones, mode, word) {
    if (mode === "uk") { return renderTokensShavian(ukTokens(phones, word || "")); }
    return phonesToShavianUS(phones);
  }

  function phonesToIPA(phones, mode, word) {
    if (mode === "uk") { return renderTokensIPA(ukTokens(phones, word || "")); }
    return phonesToIPAUS(phones);
  }


  var api = {
    phonesToIPA: phonesToIPA,
    phonesToShavian: phonesToShavian,
    ukTokens: ukTokens,
    isVowel: isVowel
  };
  if (typeof module === "object" && module !== null && typeof module.exports !== "undefined") { module.exports = api; }
  if (root) { root.SHAVIAN_PHONETICS = api; }
})(typeof globalThis !== "undefined" ? globalThis : this);
