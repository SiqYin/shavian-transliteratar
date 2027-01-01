/* Phonetics layer: ARPABET (CMUdict) -> Shavian + IPA, plus ReadLex convention matching.
 * Loaded as a plain script so the app keeps working over file:// (Electron, Android).
 */
(function (root) {
  "use strict";
  var T = (typeof window !== "undefined" && window.SHAVIAN_TABLES) || (typeof SHAVIAN_TABLES !== "undefined" ? SHAVIAN_TABLES : null);
  if (!T) { throw new Error("SHAVIAN_TABLES not loaded"); }
  function dict() { return Object.create(null); }
  var PH2SH_US = T.ph2sh_us;
  var IPA = T.ipa, IPA_LONG = dict(), IPA_RED = T.ipaReduced;
  T.ipaLong.forEach(function (p) { IPA_LONG[p] = true; });
  var SH_BY_NAME = dict();
  T.letters.forEach(function (l) { SH_BY_NAME[l.n] = l.c; });
  var VOWEL = dict();
  T.vowels.forEach(function (v) { VOWEL[v] = true; });
  function isVowel(p) { return !!VOWEL[p]; }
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

  /* --------------------------------------------------- phones -> Shavian */
  var SH = SH_BY_NAME;
  var LINKING = { AA: "Are", AO: "Or", IY: "Ear" };
  var CODA = { AA: "Are", AO: "Or", EH: "Air", IH: "Ear", IY: "Ear" };

  /** Rhotic spelling as tokens {c, s}: one Shavian letter plus its stress. */
  function spellTokens(phones) {
    var out = [], n = phones.length;
    function put(c, s) { out.push({ c: c, s: s }); }
    for (var i = 0; i < n; i++) {
      var p = phones[i].p, s = phones[i].s || 0;
      var next = i + 1 < n ? phones[i + 1] : null;
      var after = i + 2 < n ? phones[i + 2] : null;
      if (p === "Y" && next && next.p === "UW") { put(SH.Yew, next.s || 0); i++; continue; }
      if (s === 2 && p === "IY" && (!next || (!after && (next.p === "Z" || next.p === "D")))) { s = 0; }
      if (p === "UH" && next && next.p === "R") { put(SH.Wool, s); put(SH.Array, 0); i++; continue; }
      if (p === "ER" || p === "AXR") { put(s ? SH.Err : SH.Array, s); continue; }
      if (next && next.p === "R") {
        var linking = !!(after && isVowel(after.p));
        var lig = linking ? LINKING[p] : CODA[p];
        if (p === "AH" && s === 0 && !linking) { lig = "Array"; }
        if (lig) { put(SH[lig], s); i++; continue; }
      }
      if (p === "IY" && next && next.p === "AH" && !next.s) { put(SH.Ian, s); i++; continue; }
      if (p === "AH") { put(s ? SH.Up : SH.Ado, s); continue; }
      if (p === "AA") { put(next ? SH.On : SH.Ah, s); continue; }
      if (p === "IY") { put(s ? SH.Eat : SH.If, s); continue; }
      if (PH2SH_US[p]) { put(PH2SH_US[p], s); }
    }
    return out;
  }

  function phonesToShavian(phones) {
    return spellTokens(phones).map(function (t) { return t.c; }).join("");
  }

  /* Ligatures unfold into their two sounds before spellings are compared. */
  var UNFOLD = dict();
  [["Are", "Ah", "Roar"], ["Or", "Awe", "Roar"], ["Air", "Egg", "Roar"], ["Err", "Ado", "Roar"],
    ["Array", "Ado", "Roar"], ["Ear", "If", "Roar"], ["Ian", "If", "Ado"], ["Yew", "Yea", "Ooze"]
  ].forEach(function (x) { UNFOLD[SH[x[0]]] = [SH[x[1]], SH[x[2]]]; });

  function pairs(list) {
    var m = dict();
    list.forEach(function (x) { m[SH[x[0]] + SH[x[1]]] = true; m[SH[x[1]] + SH[x[0]]] = true; });
    return m;
  }
  var ALWAYS = pairs([["On", "Ah"], ["On", "Awe"], ["Ah", "Awe"], ["On", "Up"], ["On", "Ado"], ["Ado", "Up"]]);
  var UNSTRESSED = pairs([["Ado", "If"], ["If", "Eat"], ["Ado", "Ash"]]);

  /** True when a ReadLex spelling differs from the American tokens only by
   *  spelling convention, so the conventional spelling can be kept. */
  function sameSounds(tokens, spelling) {
    var a = [], b = [];
    tokens.forEach(function (t) {
      (UNFOLD[t.c] || [t.c]).forEach(function (c) { a.push({ c: c, s: t.s }); });
    });
    Array.from(spelling).forEach(function (c) { b.push.apply(b, UNFOLD[c] || [c]); });
    if (a.length !== b.length) { return false; }
    return a.every(function (t, i) {
      var key = t.c + b[i];
      return t.c === b[i] || !!ALWAYS[key] || (t.s === 0 && !!UNSTRESSED[key]);
    });
  }

  function phonesToIPA(phones) { return phonesToIPAUS(phones); }

  var api = {
    phonesToIPA: phonesToIPA,
    phonesToShavian: phonesToShavian,
    spellTokens: spellTokens,
    sameSounds: sameSounds,
    isVowel: isVowel
  };
  if (typeof module === "object" && module !== null && typeof module.exports !== "undefined") { module.exports = api; }
  if (root) { root.SHAVIAN_PHONETICS = api; }
})(typeof globalThis !== "undefined" ? globalThis : this);
