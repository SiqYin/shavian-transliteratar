/* Letter-to-sound matcher + stress assignment (rules in web/lts.js). */
(function (root) {
  "use strict";
  var LTS_DATA = (typeof window !== "undefined" && window.SHAVIAN_LTS) || (typeof SHAVIAN_LTS !== "undefined" ? SHAVIAN_LTS : null) || { rules: [] };
  var foldFn = function (x) { return String(x).toLowerCase(); };
  var isVowelFn = function () { return false; };

  function configure(foldWord, isVowel) {
    foldFn = foldWord;
    isVowelFn = isVowel;
  }
  function isVowel(p) { return isVowelFn(p); }

  /* ------------------------------------------------ letter -> sound rules */
  var LTS_COMPILED = null;
  function ltsCompiled() {
    if (LTS_COMPILED) { return LTS_COMPILED; }
    LTS_COMPILED = LTS_DATA.rules.map(function (r, idx) {
      return {
        l: r[0] ? new RegExp("(?:" + r[0] + ")$") : null,
        t: r[1],
        r: r[2] ? new RegExp("^(?:" + r[2] + ")") : null,
        p: r[3],
        len: r[1].length,
        idx: idx
      };
    });
    return LTS_COMPILED;
  }

  var LTS_CONS_DEFAULT = {
    b: "B", c: "K", d: "D", f: "F", g: "G", h: "HH", j: "JH", k: "K",
    l: "L", m: "M", n: "N", p: "P", q: "K", r: "R", s: "S", t: "T",
    v: "V", w: "W", y: "Y", z: "Z"
  };

  var LTS_FINAL_STRESS = /(?:ee|eer|ese|ette|esque|ique|oon|ade|ier|aire|eur)$/;
  var LTS_PENULT = /(?:ic|ics|ion|ions|ious|ial|ian|ia|ium|eo|eum)$/;
  var LTS_ANTEPENULT = /(?:ity|ety|ical|ify|ology|omy|ony|ular)$/;
  var LTS_NAME_PENULT = /(?:ella|ello|etta|etto|ina|ino|ita|ito|illa|illo|essa|esse|elle|anne|enne|ova|ev)$/;
  var LTS_PREFIX_CV = new Set(["ab", "abs", "ac", "ad", "af", "ag", "al", "an", "ap", "ar", "as", "at",
    "be", "de", "re", "con", "com", "pre", "pro", "per", "sur", "sub", "for", "fore", "with", "up"]);
  var LTS_PREFIX_ANY = new Set(["ab", "abs", "ac", "ad", "af", "ag", "al", "an", "ap", "ar", "as", "at",
    "ex", "en", "em", "in", "im", "un", "dis", "mis", "ob", "oc", "of", "op", "trans", "inter", "under", "over", "out"]);

  /** Assign stress + reduce unstressed lax vowels on an unmarked phone list. */
  function applyStress(phones, word) {
    var vidx = [];
    for (var i = 0; i < phones.length; i++) {
      if (isVowel(phones[i].p)) { vidx.push(i); }
    }
    var nv = vidx.length;
    if (!nv) { return phones; }
    var primary = 0;
    if (nv === 1) {
      primary = 0;
    } else if (LTS_FINAL_STRESS.test(word)) {
      primary = nv - 1;
    } else if (LTS_NAME_PENULT.test(word)) {
      primary = nv - 2;
    } else if (LTS_ANTEPENULT.test(word) && nv >= 3) {
      primary = nv - 3;
    } else if (LTS_PENULT.test(word) && nv >= 2) {
      primary = nv - 2;
    } else {
      // default: first syllable, unless a recognisable unstressed prefix is
      // followed by a consonant + vowel onset (about, begin, decide, report)
      primary = 0;
      if (nv >= 2) {
        var prefixOk = false;
        for (var cut = Math.min(5, word.length - 3); cut >= 2; cut--) {
          var pre = word.slice(0, cut);
          var rest = word.slice(cut);
          if (LTS_PREFIX_CV.has(pre) && /^[bcdfghjklmnpqrstvwxz][aeiouy]/.test(rest)) { prefixOk = true; break; }
          if (cut <= 4 && LTS_PREFIX_ANY.has(pre) && /^[aeiouy]/.test(rest)) { prefixOk = true; break; }
        }
        if (prefixOk) { primary = 1; }
      }
    }
    var secondary = -1;
    if (primary > 0 && nv >= 3) { secondary = 0; }
    if (/(?:ize|ise|ify)$/.test(word) && nv >= 2 && primary !== nv - 1) {
      secondary = nv - 1;
    }
    for (var v = 0; v < nv; v++) {
      var ph = phones[vidx[v]];
      if (v === primary) { ph.s = 1; }
      else if (v === secondary) { ph.s = 2; }
      else { ph.s = 0; }
    }
    // reduce unstressed lax vowels to schwa (keep ER0, IH0, and tense vowels)
    for (var v2 = 0; v2 < nv; v2++) {
      var p2 = phones[vidx[v2]];
      if (p2.s === 0 && (p2.p === "AE" || p2.p === "EH" || p2.p === "AA" || p2.p === "AO" || p2.p === "UH")) {
        p2.p = "AH";
      }
    }
    return phones;
  }

  /** Raw letter-to-sound (also exported for evaluation). Never returns null for
      non-empty letter input; returns null when the input has no letters. */
  function lts(word) {
    var w = foldFn(word).replace(/[^a-z']/g, "");
    if (!w) { return null; }
    var rules = ltsCompiled();
    var phones = [], i = 0, guard = 0;
    while (i < w.length && guard++ < 400) {
      var left = w.slice(0, i), right = w.slice(i);
      var best = null;
      for (var r = 0; r < rules.length; r++) {
        var rule = rules[r];
        if (best && rule.len <= best.len) { continue; }
        if (right.lastIndexOf(rule.t, 0) !== 0) { continue; }
        if (rule.l && !rule.l.test(left)) { continue; }
        if (rule.r && !rule.r.test(right.slice(rule.len))) { continue; }
        best = rule;
      }
      if (best) {
        for (var q = 0; q < best.p.length; q++) {
          var ps = best.p[q];
          var m = /^([A-Z]+)([012])?$/.exec(ps);
          if (m) { phones.push({ p: m[1], s: m[2] ? parseInt(m[2], 10) : 0 }); }
        }
        i += best.len;
      } else {
        var ch = w[i];
        if (ch === "'") { i += 1; continue; }
        if (LTS_CONS_DEFAULT[ch]) { phones.push({ p: LTS_CONS_DEFAULT[ch], s: 0 }); }
        else if ("aeiou".indexOf(ch) >= 0) { phones.push({ p: "AH", s: 0 }); }
        i += 1;
      }
    }
    if (!phones.length) { return null; }
    return applyStress(phones, w);
  }


  var api = { configure: configure, lts: lts, applyStress: applyStress };
  if (typeof module === "object" && module !== null && typeof module.exports !== "undefined") { module.exports = api; }
  if (root) { root.SHAVIAN_G2P = api; }
})(typeof globalThis !== "undefined" ? globalThis : this);
