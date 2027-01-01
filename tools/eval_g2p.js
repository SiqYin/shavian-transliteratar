#!/usr/bin/env node
/* LTS / stress evaluation against held-out CMUdict words.
 *
 * Run: node tools/eval_g2p.js [sampleEvery]
 *
 * Every Nth dictionary word (deterministic, default 25) is fed to lts() as if
 * it were an out-of-dictionary word and compared with the dictionary's primary
 * pronunciation (stressless phones and primary-stress vowel position).
 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
global.window = global;
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "tables.js"), "utf8"));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "lts.js"), "utf8"));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "numbers.js"), "utf8"));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "phonetics.js"), "utf8"));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "g2p.js"), "utf8"));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "data.js"), "utf8"));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "readlex.js"), "utf8"));
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "reverse.js"), "utf8"));
const S = require(path.join(ROOT, "web", "engine.js"));

const every = parseInt(process.argv[2] || "25", 10);
const lines = fs.readFileSync(path.join(ROOT, "data", "cmudict.dict"), "utf8").split(/\r?\n/);
const seen = new Set();
const cases = [];
lines.forEach((line, idx) => {
  if (idx % every !== 0) { return; }
  if (!line || line.startsWith(";;;")) { return; }
  const parts = line.trim().split(/\s+/);
  let w = parts[0];
  if (/\(\d+\)$/.test(w)) { return; }
  w = w.toLowerCase();
  if (!/^[a-z]{3,13}$/.test(w) || seen.has(w)) { return; }
  seen.add(w);
  const phones = [];
  let ok = true;
  for (let i = 1; i < parts.length; i++) {
    const m = /^([A-Z]+)([012])?$/.exec(parts[i]);
    if (!m) { ok = false; break; }
    phones.push({ p: m[1], s: parseInt(m[2] || "0", 10) });
  }
  if (!ok || !phones.length) { return; }
  cases.push({ word: w, phones });
});

function stressless(phones) { return phones.map((p) => p.p).join(" "); }
function primaryIndex(phones) {
  for (let i = 0; i < phones.length; i++) { if (phones[i].s === 1) { return i; } }
  return -1;
}
function lev(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[m][n];
}

let exact = 0, stressOk = 0, stressTotal = 0, zeroStress = 0, vowelCount = 0, distSum = 0;
const bad = [];
for (const c of cases) {
  const got = S.lts(c.word);
  const want = stressless(c.phones);
  const gotStr = stressless(got);
  const d = lev(gotStr.split(" "), want.split(" "));
  distSum += d;
  if (gotStr === want) {
    exact++;
    stressTotal++;
    if (primaryIndex(got) === primaryIndex(c.phones)) stressOk++;
    else if (bad.length < 400) bad.push(`S ${c.word}: got ${got.map(p => p.p + p.s).join(" ")} want ${c.phones.map(p => p.p + p.s).join(" ")}`);
  } else if (bad.length < 60) {
    bad.push(`P ${c.word}: got ${gotStr} want ${want}`);
  }
  if (!got.some((p) => p.s > 0)) zeroStress++;
  vowelCount++;
}
console.log(`cases: ${cases.length}`);
console.log(`exact phone match: ${exact}/${cases.length} = ${(100 * exact / cases.length).toFixed(1)}%`);
console.log(`avg phoneme edit distance: ${(distSum / cases.length).toFixed(2)}`);
console.log(`primary stress correct (exact-phone subset): ${stressOk}/${stressTotal} = ${(100 * stressOk / Math.max(1, stressTotal)).toFixed(1)}%`);
console.log(`words with no stressed vowel: ${zeroStress}/${vowelCount}`);
if (process.argv.includes("--show")) {
  console.log("--- stress errors ---");
  console.log(bad.filter((x) => x.startsWith("S ")).slice(0, 25).join("\n"));
  console.log("--- phone errors ---");
  console.log(bad.filter((x) => x.startsWith("P ")).slice(0, 25).join("\n"));
}
