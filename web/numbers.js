/* Number naming: cardinals, ordinals, years, decimals, times, fractions and
 * common currency/percent forms. Pure functions, no dependencies. */
(function (root) {
  "use strict";
  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  /* ---------------------------------------------------------- number words */
  var ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen",
    "eighteen", "nineteen"];
  var TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  var ORD = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" };
  var SCALES = ["", "thousand", "million", "billion", "trillion", "quadrillion", "quintillion",
    "sextillion", "septillion", "octillion", "nonillion", "decillion"];

  function threeDigitsToWords(n) {
    var parts = [];
    if (n >= 100) {
      parts.push(ONES[Math.floor(n / 100)] + " hundred");
      n %= 100;
    }
    if (n >= 20) {
      parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? "-" + ONES[n % 10] : ""));
    } else if (n > 0) {
      parts.push(ONES[n]);
    }
    return parts.join(" ");
  }

  /** Non-negative integer given as a decimal digit string -> words. */
  function intToWordsStr(s) {
    s = String(s).replace(/^0+(?=\d)/, "");
    if (s === "0") { return "zero"; }
    if (s.length > SCALES.length * 3) { return digitWords(s); }
    var groups = [];
    for (var end = s.length; end > 0; end -= 3) {
      groups.unshift(s.slice(Math.max(0, end - 3), end));
    }
    var parts = [];
    for (var gi = 0; gi < groups.length; gi++) {
      var g = parseInt(groups[gi], 10);
      if (!g) { continue; }
      var scale = SCALES[groups.length - 1 - gi];
      parts.push(threeDigitsToWords(g) + (scale ? " " + scale : ""));
    }
    return parts.join(" ");
  }

  function digitWords(s) {
    var out = [];
    for (var i = 0; i < s.length; i++) { out.push(ONES[s.charCodeAt(i) - 48]); }
    return out.join(" ");
  }

  function intToWords(n) {
    if (typeof n === "number") {
      if (!isFinite(n)) { return String(n); }
      return intToWordsStr(Math.trunc(n).toFixed(0));
    }
    return intToWordsStr(String(n));
  }

  function ordinalizeWords(words) {
    var parts = words.split(" ");
    var last = parts[parts.length - 1];
    var hy = last.split("-");
    var tail = hy[hy.length - 1];
    if (hasOwn(ORD, tail)) { tail = ORD[tail]; }
    else if (/y$/.test(tail)) { tail = tail.slice(0, -1) + "ieth"; }
    else { tail = tail + "th"; }
    hy[hy.length - 1] = tail;
    parts[parts.length - 1] = hy.join("-");
    return parts.join(" ");
  }

  function ordinalWord(n) {
    return ordinalizeWords(intToWords(n));
  }


  function ordinalPlural(word) {
    if (word === "half") { return "halves"; }
    if (word === "quarter") { return "quarters"; }
    return word + "s";
  }

  function fractionToWords(numStr, denStr) {
    var num = parseInt(numStr, 10), den = parseInt(denStr, 10);
    if (!den || den > 100000) { return null; }
    var denBase;
    if (den === 2) { denBase = "half"; }
    else if (den === 4) { denBase = "quarter"; }
    else { denBase = ordinalizeWords(intToWordsStr(denStr)); }
    var numWords = num === 1 ? "one" : intToWordsStr(numStr.replace(/^0+(?=\d)/, ""));
    return numWords + " " + (num === 1 ? denBase : ordinalPlural(denBase));
  }

  function timeToWords(match) {
    var h = parseInt(match[1], 10), mi = parseInt(match[2], 10);
    if (h > 23 || mi > 59) { return null; }
    var out = intToWordsStr(match[1].replace(/^0+(?=\d)/, ""));
    if (mi === 0) { out += " o'clock"; }
    else if (mi < 10) { out += " oh " + ONES[mi]; }
    else { out += " " + intToWordsStr(match[2]); }
    if (match[3] !== undefined) {
      var ss = parseInt(match[3], 10);
      if (ss > 59) { return null; }
      out += " and " + intToWordsStr(match[3]) + (ss === 1 ? " second" : " seconds");
    }
    return out;
  }

  function yearToWords(s) {
    var n = parseInt(s, 10);
    if (n % 1000 === 0) { return intToWordsStr(s); }            // 2000 -> two thousand
    if (n % 100 === 0) { return intToWordsStr(s.slice(0, 2)) + " hundred"; } // 1900 -> nineteen hundred
    var hi = intToWordsStr(s.slice(0, 2));
    var lo = parseInt(s.slice(2), 10);
    if (lo === 0) { return hi + " hundred"; }
    if (lo < 10) { return hi + " oh " + ONES[lo]; }             // 1905 -> nineteen oh five
    return hi + " " + intToWordsStr(s.slice(2));                 // 2024 -> twenty twenty-four
  }

  /** Turn a numeric token (digits, separators, ordinal suffix) into spoken
      words. Returns null when the token is not a recognised numeric form. */
  function numberTokenToWords(raw) {
    var tok = String(raw);
    var m;
    if ((m = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?$/.exec(tok))) { return timeToWords(m); }
    if ((m = /^(\d+)\/(\d+)$/.exec(tok))) { return fractionToWords(m[1], m[2]); }
    if ((m = /^(\d+(?:\.\d+){2,})$/.exec(tok))) {
      var groups = tok.split(".");
      var gOut = [];
      for (var gi = 0; gi < groups.length; gi++) {
        gOut.push(readDigitGroup(groups[gi]));
      }
      return gOut.join(" point ");
    }
    if ((m = /^(\d+)(st|nd|rd|th)$/.exec(tok))) {
      return ordinalizeWords(intToWordsStr(m[1]));
    }
    if ((m = /^(\d{1,3}(?:,\d{3})+)(?:\.(\d+))?$/.exec(tok))) {
      var intPart = m[1].replace(/,/g, "");
      var words = intToWordsStr(intPart);
      if (m[2] !== undefined) { words += " point " + digitWords(m[2]); }
      return words;
    }
    if ((m = /^(\d+)\.(\d+)$/.exec(tok))) {
      return intToWordsStr(m[1]) + " point " + digitWords(m[2]);
    }
    if ((m = /^(\d+)$/.exec(tok))) {
      if (tok.length > 1 && tok.charAt(0) === "0") { return digitWords(tok); }
      if (tok.length === 4 && (tok.charAt(0) === "1" || tok.charAt(0) === "2")) {
        return yearToWords(tok);
      }
      return intToWordsStr(tok);
    }
    return null;
  }

  function readDigitGroup(s) {
    if (s.length > 1 && s.charAt(0) === "0") { return digitWords(s); }
    return intToWordsStr(s);
  }

  // legacy helper kept for callers/tests
  function numToWordsSafe(tok) {
    return numberTokenToWords(tok);
  }


  var api = {
    intToWordsStr: intToWordsStr,
    intToWords: intToWords,
    ordinalWord: ordinalWord,
    numberTokenToWords: numberTokenToWords,
    numToWordsSafe: numToWordsSafe
  };
  if (typeof module === "object" && module !== null && typeof module.exports !== "undefined") { module.exports = api; }
  if (root) { root.SHAVIAN_NUMBERS = api; }
})(typeof globalThis !== "undefined" ? globalThis : this);
