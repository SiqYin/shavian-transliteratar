#!/usr/bin/env node
/* i18n completeness: every locale must define exactly the English keys with
 * non-empty strings and identical {placeholder} sets. Run: node tests/test_i18n.js */
"use strict";
const path = require("path");
const I18N = require(path.join(__dirname, "..", "web", "i18n.js"));
const M = I18N._messages;
const enKeys = Object.keys(M.en).sort();
const ph = (s) => (String(s).match(/\{[a-zA-Z_]+\}/g) || []).sort().join(",");
let fail = 0;
for (const lang of I18N.languages) {
  const table = M[lang];
  if (!table) { console.log("  x missing locale table:", lang); fail++; continue; }
  const keys = Object.keys(table).sort();
  const missing = enKeys.filter((k) => !(k in table));
  const extra = keys.filter((k) => !(k in M.en));
  const empty = keys.filter((k) => !String(table[k]).trim());
  const phBad = keys.filter((k) => (k in M.en) && ph(table[k]) !== ph(M.en[k]));
  if (missing.length || extra.length || empty.length || phBad.length) {
    fail++;
    console.log("  x " + lang, { missing, extra, empty, phBad });
  }
}
console.log("locales checked:", I18N.languages.length, "keys per locale:", enKeys.length);
if (fail) { console.log("FAILED"); process.exit(1); }
console.log("ALL PASS");
