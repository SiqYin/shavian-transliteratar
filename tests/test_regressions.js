#!/usr/bin/env node
/* Regression tests for bugs found in the full audit.
 * Run: node tests/test_regressions.js                                   */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
global.window = global;
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "tables.js"), "utf8"), { filename: "tables.js" });
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "lts.js"), "utf8"), { filename: "lts.js" });
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "numbers.js"), "utf8"), { filename: "numbers.js" });
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "phonetics.js"), "utf8"), { filename: "phonetics.js" });
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "g2p.js"), "utf8"), { filename: "g2p.js" });
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "data.js"), "utf8"), { filename: "data.js" });
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "web", "reverse.js"), "utf8"), { filename: "reverse.js" });
const S = require(path.join(ROOT, "web", "engine.js"));

let pass = 0, fail = 0;
const failures = [];
function eq(actual, expected, label) {
  if (actual === expected) { pass++; }
  else { fail++; failures.push(`${label}\n     expected: ${JSON.stringify(expected)}\n     actual  : ${JSON.stringify(actual)}`); }
}
function ok(cond, label, extra) {
  if (cond) { pass++; } else { fail++; failures.push(label + (extra ? "\n     " + extra : "")); }
}
function section(t) { console.log("\n" + t); }
const fw = (t, o) => S.textToShavian(t, o);
const sh = (t, o) => fw(t, o).shavian;
const back = (t, o) => S.shavianToEnglish(t, o).english;
const spoken = (t) => fw(t, { namerDot: false }).words.map((w) => w.spoken || w.src).join(" ");

section("A. Numbers, ordinals, years, decimals");
eq(spoken("1st"), "first", "1st");
eq(spoken("2nd"), "second", "2nd");
eq(spoken("3rd"), "third", "3rd");
eq(spoken("4th"), "fourth", "4th");
eq(spoken("21st"), "twenty-first", "21st");
eq(spoken("100th"), "one hundredth", "100th");
eq(spoken("12th"), "twelfth", "12th");
eq(spoken("1000th"), "one thousandth", "1000th");
eq(spoken("3.14"), "three point one four", "3.14");
eq(spoken("3.5"), "three point five", "3.5");
eq(spoken("3.14159"), "three point one four one five nine", "3.14159");
eq(spoken("1,000"), "one thousand", "1,000");
eq(spoken("1,000,000"), "one million", "1,000,000");
eq(spoken("1,234,567"), "one million two hundred thirty-four thousand five hundred sixty-seven", "1,234,567");
eq(spoken("1900"), "nineteen hundred", "1900");
eq(spoken("2000"), "two thousand", "2000");
eq(spoken("2005"), "twenty oh five", "2005");
eq(spoken("2024"), "twenty twenty-four", "2024");
eq(spoken("1000"), "one thousand", "1000");
eq(spoken("1905"), "nineteen oh five", "1905");
eq(spoken("0"), "zero", "0");
eq(spoken("007"), "zero zero seven", "007");
eq(spoken("3:45"), "three forty-five", "3:45");
eq(spoken("12:30"), "twelve thirty", "12:30");
eq(spoken("3:00"), "three o'clock", "3:00");
eq(spoken("3:05"), "three oh five", "3:05");
eq(spoken("1/2"), "one half", "1/2");
eq(spoken("3/4"), "three quarters", "3/4");
eq(spoken("2/3"), "two thirds", "2/3");
eq(spoken("1.2.3"), "one point two point three", "1.2.3");
eq(spoken("$5"), "five dollars", "$5");
eq(spoken("$1"), "one dollar", "$1");
eq(spoken("$5.50"), "five dollars and fifty cents", "$5.50");
eq(spoken("5%"), "five percent", "5%");
eq(spoken("-5"), "minus five", "-5");
eq(spoken("12345678901234567890"),
  "twelve quintillion three hundred forty-five quadrillion six hundred seventy-eight trillion nine hundred one billion two hundred thirty-four million five hundred sixty-seven thousand eight hundred ninety",
  "20-digit integer is read exactly (no floating point)");
ok(fw("1,2,3").words[0].raw === true && fw("1,2,3").words[0].spoken === "", "unparsable grouping falls back to raw");

section("A8 / K1. Token segments stay aligned even with raw numbers");
{
  const r = fw("3:45 hello world", {});
  eq(r.words.length, 3, "three word entries");
  ok(r.segments.map((s) => s.text).join("") === r.shavian, "segments concatenate to output");
  const wordSegs = r.segments.filter((s) => s.word);
  eq(wordSegs.length, 3, "three word segments");
  eq(wordSegs[0].word.spoken, "three forty-five", "3:45 spoken");
  eq(wordSegs[1].word.src, "hello", "second segment maps to hello");
  const r2 = fw("1,2 hello", {});
  ok(r2.segments.map((s) => s.text).join("") === r2.shavian, "raw number segments still concatenate");
  eq(r2.segments.filter((s) => s.word).length, 2, "raw number still owns a word entry");
  ok(r2.words[0].raw === true, "raw number marked raw");
}

section("B. Diacritics, punctuation and tokenisation");
eq(sh("café"), sh("cafe"), "café folds to cafe");
eq(sh("naïve"), sh("naive"), "naïve folds to naive");
eq(back(sh("(hello)")), "(Hello)", "leading and trailing parentheses survive reverse");
eq(back(sh('He said, "(hello) world"—then left.')), 'He said, "(hello) world"—then left.', "internal punctuation, quotes and em dash survive full round trip");
eq(back(sh("well-known")), "Well-known", "hyphenated word round trip");
ok(sh("2024").indexOf("-") >= 0, "2024 keeps its hyphen in Shavian");
ok(/^Twenty twenty-(?:for|four)$/.test(back(sh("2024"))), "2024 round trip keeps both words and hyphen", back(sh("2024")));
eq(back(sh("hello—world")), "Hello—world", "em dash inside Shavian token survives");
eq(back('𐑣𐑧𐑤𐑴', { recase: false }), "hello", "recase:false keeps lowercase");
eq(back(sh("I'm here")), "I'm here", "I'm round trip");
ok(sh("He said I'm here").indexOf("·𐑲") < 0, "I'm mid-sentence gets no namer dot", sh("He said I'm here"));

section("C. UK / RP mode");
const uk = (w) => S.textToShavian(w, { mode: "uk", namerDot: false }).shavian;
const ukipa = (w) => S.phonesToIPA(S.lookup(w).phones, "uk", w);
eq(uk("book"), "𐑚𐑫𐑒", "book UK uses Wool");
eq(uk("good"), "𐑜𐑫𐑛", "good UK uses Wool");
eq(uk("hot"), "𐑣𐑪𐑑", "hot UK uses On");
eq(uk("dog"), "𐑛𐑪𐑜", "dog UK uses On (CLOTH)");
eq(uk("sorry"), "𐑕𐑪𐑮𐑰", "sorry UK = LOT + r");
eq(uk("very"), "𐑝𐑧𐑮𐑰", "very UK = DRESS + r");
eq(uk("hurry"), "𐑣𐑳𐑮𐑰", "hurry UK = STRUT + r");
eq(uk("car"), "𐑒𐑸", "car UK = Are");
eq(uk("here"), "𐑣𐑽", "here UK = Ear");
eq(uk("water"), "𐑢𐑷𐑑𐑩", "water UK");
eq(uk("thought"), "𐑔𐑷𐑑", "thought UK");
eq(uk("bird"), "𐑚𐑻𐑛", "bird UK = Err");
eq(uk("father"), "𐑓𐑭𐑞𐑩", "father UK BATH");
eq(uk("bath"), "𐑚𐑭𐑔", "bath UK BATH");
eq(ukipa("book"), "ˈbʊk", "book UK IPA");
eq(ukipa("car"), "ˈkɑː", "car UK IPA (non-rhotic)");
eq(ukipa("water"), "ˈwɔːtə", "water UK IPA");
eq(ukipa("very"), "ˈveɹi", "very UK IPA");
eq(ukipa("sorry"), "ˈsɒɹi", "sorry UK IPA");
eq(ukipa("period"), "ˈpɪəɹiəd", "period UK IPA");

section("F. Abbreviations, initialisms, namer dot");
{
  const r = fw("constructor", { abbrev: true });
  ok(r.shavian.indexOf("function") < 0, "constructor is not replaced by Object.prototype.constructor", r.shavian);
  eq(r.words[0].status, "dict", "constructor is a dictionary word");
  const us = fw("US", { namerDot: false });
  eq(us.words[0].status, "spell", "US is spelled as letters");
  eq(us.unknown.length, 0, "US not flagged unknown");
  eq(us.shavian, S.phonesToShavian(S.spellOut("US"), "us"), "US spells U + S");
  const it = fw("IT", { namerDot: false });
  eq(it.words[0].status, "spell", "IT is spelled as letters");
  const dotted = fw("U.S. policy", { namerDot: false });
  eq(dotted.words[0].status, "spell", "U.S. is spelled as letters");
  ok(dotted.words[0].shavian.indexOf(".") > 0, "U.S. keeps dots", dotted.words[0].shavian);
  const atm = fw("send it via ATM", {});
  eq(atm.words.find((w) => w.src === "ATM").status, "spell", "ATM is spelled");
  eq(fw("rp", {}).words[0].status, "guess", "lowercase rp stays an LTS guess");
  eq(fw("NASA", {}).words[0].status, "dict", "NASA is read as a word");
  ok(sh("I met John").indexOf("·") >= 0, "mid-sentence name gets namer dot");
  ok(sh("John lives here", { nameAtStart: true }).indexOf("·") >= 0, "nameAtStart marks John");
  ok(sh("The dog barks", { nameAtStart: true }).indexOf("·") < 0, "nameAtStart spares The");
}

section("D. LTS rules and stress");
{
  const ltsStr = (w) => S.lts(w).map((p) => p.p + (p.s || "")).join(" ");
  eq(ltsStr("knight"), "N AY1 T", "knight");
  eq(ltsStr("thought"), "TH AO1 T", "thought");
  eq(ltsStr("tough").replace(/ /g, " "), "T AH1 F", "tough");
  eq(ltsStr("through"), "TH R UW1", "through");
  eq(ltsStr("enough"), "AH N AH1 F", "enough");
  eq(ltsStr("nation"), "N EY1 SH AH N", "nation");
  eq(ltsStr("table"), "T EY1 B AH L", "table");
  const z = S.lts("Zorblax");
  ok(z.some((p) => p.s > 0), "OOV word gets a stressed vowel");
  const ph = S.lts("Blorptastic");
  ok(ph.some((p) => p.s === 1), "long OOV word gets primary stress");
}

section("E. Reverse engine");
{
  eq(back("𐑒𐑨𐑑"), "Cat", "single word sentence-cased");
  eq(back("·𐑡𐑭𐑯 𐑤𐑦𐑝𐑟"), "John lives", "namer dot drives capitalisation");
  eq(fw("and", { abbrev: true }).shavian, "𐑯", "abbrev and -> Nun");
  eq(back("𐑞 𐑝 𐑯 𐑑 𐑓"), "The of and to for", "abbreviations decode to whole words");
  eq(back("𐑲 𐑥𐑧𐑑 𐑡𐑭𐑯"), "I met john", "I is upper-cased; undotted name stays lower-case");
  eq(back("𐑲 𐑥𐑧𐑑 ·𐑡𐑭𐑯"), "I met John", "namer dot restores name capitalisation");
  eq(back("𐑣𐑧𐑤𐑴, 𐑢𐑻𐑤𐑛!"), "Hello, world!", "sentence casing + punctuation");
  eq(back("(𐑣𐑧𐑤𐑴)"), "(Hello)", "leading punctuation kept");
  eq(back("𐑢𐑧𐑤-𐑯𐑴𐑯"), "Well-known", "hyphen split into two decodings and reassembled");
  const mixed = S.shavianToEnglish("𐑒𐑨𐑑cat");
  eq(mixed.english, "Catcat", "mixed Shavian + Latin keeps both parts");
  const r = S.shavianToEnglish("𐑣𐑧𐑤𐑴 𐑢𐑻𐑤𐑛");
  ok(r.segments.map((s) => s.text).join("") === r.english, "reverse segments concatenate");
  ok(r.words.length === 2 && r.words.every((w) => w.segments && w.segments.length >= 1), "reverse words expose segments");
  const seg = S.shavianToEnglish("𐑩𐑯𐑲𐑑").english;
  ok(typeof seg === "string" && seg.length > 0, "unknown Shavian still decodes", seg);
}

section("G. Robustness");
{
  for (const w of ["constructor", "toString", "valueOf", "hasOwnProperty", "__proto__", "prototype"]) {
    const r = fw(w, { abbrev: true });
    ok(r.shavian.indexOf("function") < 0 && r.shavian.indexOf("[native") < 0, "no prototype leak for " + w, r.shavian);
  }
  const long = "word ".repeat(2100);
  eq(fw(long).words.length, 2100, "engine is unbounded; UI applies its own cap");
  const punct = fw("...!!!", {});
  eq(punct.shavian, "...!!!", "punctuation-only text preserved");
  eq(punct.words.length, 0, "punctuation-only text has no words");
}

console.log("\n" + "-".repeat(60));
if (fail) {
  console.log(`FAILED  ${fail} of ${pass + fail}`);
  failures.forEach((f) => console.log("  x " + f));
  process.exit(1);
} else {
  console.log(`ALL PASS  ${pass} checks`);
}
