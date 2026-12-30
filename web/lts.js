/* Letter-to-sound rules for out-of-dictionary words.
 *
 * Rule format: [leftRegex, text, rightRegex, phones]
 *   - `text` must match the word starting at the current position.
 *   - `leftRegex` is tested against the already-consumed prefix (anchored at its end).
 *     Use "^" for word start.
 *   - `rightRegex` is tested against the unconsumed suffix (anchored at its start).
 *     Use "$" for word end.
 *   - `phones` is an ARPABET phone list without stress digits; stress and vowel
 *     reduction are assigned by the engine after rule matching.
 *
 * The matcher chooses the LONGEST matching `text` at each position (ties: the
 * earlier rule in this file wins), so single-letter rules can never shadow
 * digraphs, and rule order only matters between rules with the same length.
 *
 * This file is hand-maintained data; tools/eval_g2p.js checks it against
 * held-out CMUdict words so regressions are visible.
 */
(function (root) {
  "use strict";

  var V = "[aeiouy]";          // vowel letters (y counts as a vowel letter)
  var C = "[bcdfghjklmnpqrstvwxz]";
  var CON = "[bcdfghjklmnpqrstvwxz]";

  var RULES = [
    // ---------------------------------------------------- initial clusters
    ["^", "kn", "", ["N"]],
    ["^", "wr", "", ["R"]],
    ["^", "gn", "", ["N"]],
    ["^", "pn", "", ["N"]],
    ["^", "ps", "", ["S"]],
    ["^", "rh", "", ["R"]],
    ["^", "wh", "", ["W"]],
    ["^", "gh", "", ["G"]],
    ["^", "x", "", ["Z"]],

    // ---------------------------------------------- suffix / fossilised chunks
    ["^", "sch", "", ["S", "K"]],
    ["", "ation", "", ["EY", "SH", "AH", "N"]],
    ["", "ition", "", ["IH", "SH", "AH", "N"]],
    ["", "ution", "", ["UW", "SH", "AH", "N"]],
    ["", "otion", "", ["OW", "SH", "AH", "N"]],
    ["", "tion", "", ["SH", "AH", "N"]],
    [V, "sion", "", ["ZH", "AH", "N"]],
    ["", "sion", "", ["SH", "AH", "N"]],
    ["", "cious", "", ["SH", "AH", "S"]],
    ["", "tious", "", ["SH", "AH", "S"]],
    ["", "cial", "(?:ly)?$", ["SH", "AH", "L"]],
    ["", "tial", "(?:ly)?$", ["SH", "AH", "L"]],
    ["", "cian", "s?$", ["SH", "AH", "N"]],
    ["", "tian", "s?$", ["SH", "AH", "N"]],
    ["", "ture", "s?$", ["CH", "ER"]],
    ["", "sure", "s?$", ["ZH", "ER"]],
    ["", "ology", "", ["AA", "L", "AH", "JH", "IY"]],
    ["", "ograph", "", ["AA", "G", "R", "AE", "F"]],
    ["", "ought", "", ["AO", "T"]],
    ["", "augh", "", ["AO"]],
    ["", "eigh", "", ["EY"]],
    ["", "igh", "", ["AY"]],
    ["^(?:t|r|en|dr|sl)$", "ough", "$", ["AH", "F"]],
    ["^thr$", "ough", "$", ["UW"]],
    ["^(?:c|tr)$", "ough", "$", ["AO", "F"]],
    ["", "ough", "", ["OW"]],
    ["", "dge", "", ["JH"]],
    ["", "tch", "", ["CH"]],
    ["n", "tu", "[aeiou]", ["CH", "UW"]],
    ["", "tu", "al", ["CH", "UW"]],
    ["", "a", "t(?:ive|ives|ing|ed|es)$", ["EY"]],
    ["", "ck", "", ["K"]],

    // ---------------------------------------------------------- r-coloured
    ["", "air", "", ["EH", "R"]],
    ["^", "ear", "", ["IH", "R"]],
    ["l", "ear", "", ["ER"]],
    ["", "ear", "[nltdh]", ["ER"]],
    ["", "ear", "", ["IH", "R"]],
    ["", "our", "", ["AO", "R"]],
    ["", "oor", "", ["AO", "R"]],
    ["", "ure", "", ["Y", "UH", "R"]],
    ["", "ire", "$", ["AY", "ER"]],
    ["", "ore", "$", ["AO", "R"]],
    ["", "are", "$", ["EH", "R"]],
    ["", "ere", "$", ["IH", "R"]],
    ["", "arr", "", ["AE", "R"]],
    ["", "ar", V, ["EH", "R"]],
    ["", "ar", "", ["AA", "R"]],
    ["", "er", V, ["EH", "R"]],
    ["", "er", "", ["ER"]],
    ["", "ir", "", ["ER"]],
    ["", "ur", "", ["ER"]],
    ["", "yr", "", ["ER"]],
    ["", "or", "", ["AO", "R"]],

    // ----------------------------------------------------- silent consonant
    [V, "gh", "", []],
    ["", "gh", "", ["G"]],
    ["", "mb", "$", ["M"]],
    ["", "mn", "$", ["M"]],
    ["", "gn", V, ["G", "N"]],
    ["", "gn", "", ["N"]],
    ["", "ign", "$", ["AY", "N"]],
    ["", "ould", "", ["UH", "D"]],
    ["", "alk", "", ["AO", "K"]],
    ["", "olk", "", ["OW", "K"]],
    ["", "alm", "", ["AA", "M"]],
    ["", "alf", "", ["AE", "F"]],

    // ------------------------------------------------------------- digraphs
    ["", "ph", "", ["F"]],
    ["", "sh", "", ["SH"]],
    ["", "zh", "", ["ZH"]],
    ["", "th", "", ["TH"]],
    ["", "ch", "", ["CH"]],
    ["", "wh", "", ["W"]],
    ["", "qu", "", ["K", "W"]],
    ["", "ng", "[ei]", ["N", "JH"]],
    ["", "ng", "", ["NG"]],
    ["", "nk", "", ["NG", "K"]],

    // ------------------------------------------------------------- doubles
    ["", "ll", "", ["L"]],
    ["", "ss", "", ["S"]],
    ["", "ff", "", ["F"]],
    ["", "tt", "", ["T"]],
    ["", "pp", "", ["P"]],
    ["", "dd", "", ["D"]],
    ["", "nn", "", ["N"]],
    ["", "mm", "", ["M"]],
    ["", "rr", "", ["R"]],
    ["", "bb", "", ["B"]],
    ["", "gg", "", ["G"]],
    ["", "zz", "", ["Z"]],
    ["", "cc", "[eiy]", ["K", "S"]],
    ["", "cc", "", ["K"]],

    // ------------------------------------------------------- vowel digraphs
    ["", "eau", "", ["OW"]],
    ["", "ee", "", ["IY"]],
    ["", "ea", "", ["IY"]],
    ["c", "ei", "", ["IY"]],
    ["", "ei", "", ["EY"]],
    ["", "ey", "$", ["IY"]],
    ["", "ey", "", ["EY"]],
    ["", "ai", "", ["EY"]],
    ["", "ay", "", ["EY"]],
    ["", "oa", "", ["OW"]],
    ["", "oe", "", ["OW"]],
    ["", "oi", "", ["OY"]],
    ["", "oy", "", ["OY"]],
    ["", "ou", "", ["AW"]],
    ["", "ow", "$", ["OW"]],
    ["", "ow", "", ["OW"]],
    ["", "au", "", ["AO"]],
    ["", "aw", "", ["AO"]],
    ["", "ue", "", ["UW"]],
    ["", "ui", "", ["UW"]],
    ["", "ew", "", ["UW"]],
    ["", "eu", "", ["Y", "UW"]],
    ["g", "ue", "$", []],
    ["q", "ue", "$", []],
    ["", "oo", "", ["UW"]],
    ["", "ae", "", ["EY"]],
    ["", "ie", "$", ["AY"]],
    ["", "ie", "", ["IY"]],

    // ------------------------------------------------------ vowel + silent e
    ["", "a", C + "le$", ["EY"]],
    ["", "i", C + "le$", ["AY"]],
    ["", "o", C + "le$", ["OW"]],
    ["", "u", C + "le$", ["UW"]],
    ["", "a", "ve$", ["AE"]],
    ["", "i", "[bcdfgklmnprstvwz]e$", ["AY"]],
    ["", "a", "[bcdfgklmnprstvwz]e$", ["EY"]],
    ["", "o", "[bcdfgklmnprstvwz]e$", ["OW"]],
    ["", "u", "[bcdfgklmnprstvwz]e$", ["UW"]],
    ["", "e", C + "e$", ["IY"]],

    // --------------------------------------------------------- -le, -ed, -es
    [CON, "le", "$", ["AH", "L"]],
    ["", "es", "$", ["IH", "Z"]],
    ["", "ed", "$", ["IH", "D"]],
    ["t", "ed", "$", ["IH", "D"]],
    ["d", "ed", "$", ["IH", "D"]],
    ["", "ed", "$", ["T"]],
    ["", "ed", "$", ["D"]],
    ["s", "s", "$", ["S"]],
    ["x", "es", "$", ["IH", "Z"]],
    ["s", "es", "$", ["IH", "Z"]],
    ["h", "es", "$", ["IH", "Z"]],

    // -------------------------------------------------------- common suffixes
    ["", "ational", "$", ["EY", "SH", "AH", "N", "AH", "L"]],
    ["", "ationally", "$", ["EY", "SH", "AH", "N", "AH", "L", "IY"]],
    ["", "ology", "(?:s|ical)?$", ["AA", "L", "AH", "JH", "IY"]],
    ["", "ious", "(?:ly|ness)?$", ["IY", "AH", "S"]],
    ["", "eous", "(?:ly|ness)?$", ["IY", "AH", "S"]],
    ["", "uous", "(?:ly|ness)?$", ["UW", "AH", "S"]],
    ["", "ous", "(?:ly|ness)?$", ["AH", "S"]],
    ["", "ian", "s?$", ["IY", "AH", "N"]],
    ["", "ium", "s?$", ["IY", "AH", "M"]],
    ["", "ion", "s?$", ["IY", "AH", "N"]],
    ["", "ity", "s?$", ["IH", "T", "IY"]],
    ["", "ety", "s?$", ["AH", "T", "IY"]],
    ["", "ify", "(?:s|ied|ies|ying)?$", ["IH", "F", "AY"]],
    ["", "ogy", "s?$", ["AH", "JH", "IY"]],
    ["", "omy", "s?$", ["AH", "M", "IY"]],
    ["", "ony", "s?$", ["AH", "N", "IY"]],
    ["", "ary", "s?$", ["EH", "R", "IY"]],
    ["", "ery", "s?$", ["ER", "IY"]],
    ["", "ory", "s?$", ["AO", "R", "IY"]],
    ["", "ally", "$", ["AH", "L", "IY"]],
    ["", "ily", "$", ["AH", "L", "IY"]],
    ["", "ly", "$", ["L", "IY"]],
    ["", "ing", "s?$", ["IH", "NG"]],
    ["", "ness", "es?$", ["N", "AH", "S"]],
    ["", "ment", "s?$", ["M", "AH", "N", "T"]],
    ["", "ful", "(?:ly|ness)?$", ["F", "AH", "L"]],
    ["", "less", "(?:ly|ness)?$", ["L", "AH", "S"]],
    ["[a-z]{3,}", "able", "(?:s|ly|ness)?$", ["AH", "B", "AH", "L"]],
    ["[a-z]{3,}", "ible", "(?:s|ly|ness)?$", ["AH", "B", "AH", "L"]],
    ["", "ance", "s?$", ["AH", "N", "S"]],
    ["", "ence", "s?$", ["AH", "N", "S"]],
    ["", "ant", "s?$", ["AH", "N", "T"]],
    ["", "ent", "s?$", ["AH", "N", "T"]],
    ["", "ism", "s?$", ["IH", "Z", "AH", "M"]],
    ["", "ist", "s?$", ["IH", "S", "T"]],
    ["", "ize", "(?:s|d|r)?$", ["AY", "Z"]],
    ["", "ise", "(?:s|d|r)?$", ["AY", "Z"]],
    ["", "ive", "(?:s|ly|ness)?$", ["IH", "V"]],
    ["", "ate", "(?:s|d)?$", ["EY", "T"]],
    ["", "ure", "s?$", ["Y", "UH", "R"]],

    // -------------------------------------------------- single consonants
    ["", "c", "[eiy]", ["S"]],
    ["", "c", "", ["K"]],
    ["", "g", "[eiy]", ["JH"]],
    ["", "g", "", ["G"]],
    ["", "x", V, ["G", "Z"]],
    ["", "x", "", ["K", "S"]],
    [V, "s", V, ["Z"]],
    ["[aeiouybdvgjlmnrwz]", "s", "$", ["Z"]],
    ["", "s", "", ["S"]],
    ["", "b", "", ["B"]],
    ["", "d", "", ["D"]],
    ["", "f", "", ["F"]],
    ["", "h", "", ["HH"]],
    ["", "j", "", ["JH"]],
    ["", "k", "", ["K"]],
    ["", "l", "", ["L"]],
    ["", "m", "", ["M"]],
    ["", "n", "k", ["NG"]],
    ["", "n", "g", ["NG"]],
    ["", "n", "", ["N"]],
    ["", "p", "", ["P"]],
    ["", "q", "", ["K"]],
    ["", "r", "", ["R"]],
    ["", "t", "", ["T"]],
    ["", "v", "", ["V"]],
    ["", "w", "", ["W"]],
    ["", "z", "", ["Z"]],
    ["^", "y", V, ["Y"]],
    [V, "y", V, ["Y"]],
    ["", "y", "", ["IH"]],

    // ------------------------------------------------------- single vowels
    ["", "a", "$", ["AH"]],
    ["", "e", "$", []],
    ["", "i", "$", ["IY"]],
    ["", "o", "$", ["OW"]],
    ["", "u", "$", ["UW"]],
    ["", "y", "$", ["IY"]],
    ["", "a", "", ["AE"]],
    ["", "e", "", ["EH"]],
    ["", "i", "", ["IH"]],
    ["", "o", "", ["AA"]],
    ["", "u", "", ["AH"]]
  ];

  var api = { rules: RULES };
  if (typeof module === "object" && module !== null && typeof module.exports !== "undefined") { module.exports = api; }
  if (root) { root.SHAVIAN_LTS = api; }
})(typeof globalThis !== "undefined" ? globalThis : this);
