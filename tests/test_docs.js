#!/usr/bin/env node
/* Documentation consistency: the 8 localized READMEs must link to each other
 * and document the same commands/files. Run: node tests/test_docs.js */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const READMES = ["README.md", "README.zh-CN.md", "README.zh-TW.md", "README.ja.md", "README.fr.md", "README.es.md", "README.de.md", "README.it.md"];
let fail = 0;
for (const name of READMES) {
  const file = path.join(ROOT, name);
  if (!fs.existsSync(file)) { console.log("  x missing", name); fail++; continue; }
  const text = fs.readFileSync(file, "utf8");
  const problems = [];
  for (const r of READMES) { if (r !== name && !text.includes(r)) problems.push("no link to " + r); }
  for (const needle of ["npm test", "tools/build_data.py", "THIRD_PARTY_NOTICES.md", "licenses/", "docs/design.md", "web/lts.js", "web/reverse.js"]) {
    if (!text.includes(needle)) problems.push("missing " + needle);
  }
  if (/0\.7b/.test(text)) problems.push("stale CMUdict 0.7b claim");
  if (text.length < 1500) problems.push("too short");
  if (problems.length) { fail++; console.log("  x " + name + ": " + problems.join("; ")); }
}
console.log("readmes checked:", READMES.length);
if (fail) { console.log("FAILED"); process.exit(1); }
console.log("ALL PASS");
