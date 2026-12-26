#!/usr/bin/env node
/**
 * Hard-rules guard for The Longbottom Chronicles (Neville-shelf-8090).
 * Run with: node scripts/check-rules.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const checks = [];

function pass(msg) { checks.push(`PASS: ${msg}`); }
function fail(msg) { errors.push(`FAIL: ${msg}`); }

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function exists(rel) {
  const full = path.join(ROOT, rel);
  return fs.existsSync(full) && fs.statSync(full).size > 0;
}

// 1. Clean version-free root filenames
const rootFiles = fs.readdirSync(ROOT).filter(f => !f.startsWith(".") && fs.statSync(path.join(ROOT, f)).isFile());
const versionedFiles = rootFiles.filter(f => /(?:^|[-_.])v\d+(?:[-_.]|$)|(?:copy|final|backup|old|draft)/i.test(f));
if (versionedFiles.length === 0) {
  pass(`Root filenames clean & version-free (${rootFiles.length} files)`);
} else {
  fail(`Versioned or messy root filenames found: ${versionedFiles.join(", ")}`);
}

// 2. PII, secrets, webhooks, and forbidden canon wording scan across source files
const scanFiles = [
  "index.html",
  "books.json",
  "css/main.css",
  "data/characters.json",
  "data/spells.json",
  "js/audio.js",
  "js/shelf.js",
  "js/quests.js",
  "js/passport.js",
  "js/collab.js",
  "js/spells.js",
  "js/duel.js",
  "js/readalong-enhance.js",
  "sw.js",
];

const emailRe = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const webhookRe = /https?:\/\/[^\s"'<>]*(?:webhook|discord\.com\/api\/webhooks|hooks\.slack|zapier|make\.com)[^\s"'<>]*/gi;
const apiKeyRe = /(?:AIza[0-9A-Za-z_-]{35}|sk-[0-9A-Za-z]{20,}|ghp_[0-9A-Za-z]{36}|AKIA[0-9A-Z]{16})/g;
const phoneRe = /(?<!\d)(?:\+?1[-.\s])?\(?\d{3}\)?[-.\s]\d{3}[-.\s]\d{4}(?!\d)/g;
const forbiddenCanonRe = /(?:Enchanted Series Archive|figurine)/gi;

let piiHits = [];
let forbiddenHits = [];
for (const rel of scanFiles) {
  const txt = read(rel);
  for (const [label, re] of [["email", emailRe], ["webhook", webhookRe], ["api_key", apiKeyRe], ["phone", phoneRe]]) {
    const m = txt.match(re);
    if (m) piiHits.push(`${rel} (${label}: ${m.slice(0, 3).join(", ")})`);
  }
  const fm = txt.match(forbiddenCanonRe);
  if (fm) forbiddenHits.push(`${rel} (${fm.join(", ")})`);
}

if (piiHits.length === 0) pass("Zero personal emails, phone numbers, API keys, or webhooks");
else fail(`PII/secret matches found: ${piiHits.join("; ")}`);

if (forbiddenHits.length === 0) pass("Zero forbidden wording ('Enchanted Series Archive' / 'figurine')");
else fail(`Forbidden wording found: ${forbiddenHits.join("; ")}`);

// 3. Canon locks check
const chars = JSON.parse(read("data/characters.json"));
const indexHtml = read("index.html");
const booksJson = read("books.json");
if (
  /sole.*lead/i.test(chars.neville?.role || "") &&
  /trolley-heist mastermind/i.test(chars.ken_bramble?.role || "") &&
  /hedge-measuring rival/i.test(chars.walter_finch?.role || "") &&
  /silent/i.test(chars.vex?.role || "") &&
  /strictly separate from Poorva/i.test(indexHtml) &&
  !/deadpan cosmic|icy Walter/i.test(booksJson)
) {
  pass("Canon locks verified (Neville sole lead, Ken trolley-heist mastermind, Walter hedge-measuring rival, Vex silent & separate from Poorva)");
} else {
  fail("One or more canon lock descriptions missing or altered");
}

// 4. 36 shelf hitboxes + touch-safe hover guards
const bookHotspots = (indexHtml.match(/class="book-hotspot"/g) || []).length;
const eggHotspots = (indexHtml.match(/class="egg-hotspot"/g) || []).length;
const relicHotspots = (indexHtml.match(/class="relic-hotspot"/g) || []).length;
const totalHotspots = bookHotspots + eggHotspots + relicHotspots;

if (bookHotspots === 8 && eggHotspots === 22 && relicHotspots === 6 && totalHotspots === 36) {
  pass("All 36 shelf hitboxes present (8 books + 22 characters + 6 relics)");
} else {
  fail(`Hotspot mismatch: book=${bookHotspots}, egg=${eggHotspots}, relic=${relicHotspots} (total=${totalHotspots})`);
}

const css = read("css/main.css");
if (css.includes("@media (hover: hover)") && css.includes("@media (hover: none)") && css.includes("../assets/shelf-bg.jpg")) {
  pass("Touch-safe hover guards and relative shelf artwork path verified in css/main.css");
} else {
  fail("Missing touch-safe hover guards or shelf-bg.jpg path in css/main.css");
}

// 5. Artwork + Audio inventory (1 shelf JPEG + 22 character MP3s + 172 Neville + 175 Voldemort spoken incantations)
if (exists("assets/shelf-bg.jpg") && exists("manifest.webmanifest") && exists("sw.js")) {
  pass("assets/shelf-bg.jpg, manifest.webmanifest, and sw.js exist and are non-empty");
} else {
  fail("Missing shelf-bg.jpg, manifest.webmanifest, or sw.js");
}

const charIds = Object.keys(chars);
const missingCharAudio = charIds.filter(id => !exists(chars[id].audio));
if (charIds.length === 22 && missingCharAudio.length === 0) {
  pass("All 22 character MP3 clips present on disk and linked in data/characters.json");
} else {
  fail(`Character audio issue: count=${charIds.length}, missing=${missingCharAudio.join(", ")}`);
}

const spells = JSON.parse(read("data/spells.json"));
const nevilleSpells = spells.filter(s => s.n);
const voldemortSpells = spells.filter(s => s.v);
const unforgivables = spells.filter(s => s.u);
const unforgivableWithNeville = unforgivables.filter(s => Boolean(s.n));
const missingSpellAudio = [];
for (const s of spells) {
  if (s.n && !exists(s.n)) missingSpellAudio.push(s.n);
  if (s.v && !exists(s.v)) missingSpellAudio.push(s.v);
}

if (
  spells.length === 175 &&
  nevilleSpells.length === 172 &&
  voldemortSpells.length === 175 &&
  unforgivables.length === 3 &&
  unforgivableWithNeville.length === 0 &&
  missingSpellAudio.length === 0
) {
  pass("All 172 Neville + 175 Voldemort spoken incantation MP3s verified on disk (3 Unforgivables strictly Voldemort-only)");
} else {
  fail(
    `Spell audio issue: total=${spells.length}, neville=${nevilleSpells.length}, voldemort=${voldemortSpells.length}, ` +
    `unforgivables=${unforgivables.length}, unforgivableWithNeville=${unforgivableWithNeville.length}, missing=${missingSpellAudio.length}`
  );
}

// 6. Poorva's 2 featured items link straight to Google Drive with zero base64 duplicates
const collabJs = read("js/collab.js");
const hasDoogFiles = collabJs.includes('id: "featured_doog_files"') && collabJs.includes("https://drive.google.com/file/d/1gsl5GgTlxRD8ugpmdo3E5CCcFftL1vEV");
const hasWhispers = collabJs.includes('id: "featured_whispers_wattle"') && collabJs.includes("https://drive.google.com/file/d/1daKCYwpWn_J8E-Yr4xgbSfT7mCmbQ9Fh");
const hasBase64InCollab = /data:[^;]+;base64,/i.test(collabJs);
if (hasDoogFiles && hasWhispers && !hasBase64InCollab) {
  pass("Poorva's 2 featured items link directly to Google Drive with zero embedded base64");
} else {
  fail("Poorva's featured items check failed in js/collab.js");
}

// 7. No leftover huge base64 blobs in index.html or book-01..08-readalong.html
const leftoverB64 = (indexHtml.match(/data:(?:audio|image\/jpeg);base64,/gi) || []).length;
const bloatedBooks = [];
for (let n = 1; n <= 8; n++) {
  const rel = `book-0${n}-readalong.html`;
  if (!exists(rel) || fs.statSync(path.join(ROOT, rel)).size > 250_000) bloatedBooks.push(rel);
}
if (leftoverB64 === 0 && bloatedBooks.length === 0) {
  pass(`index.html (${fs.statSync(path.join(ROOT, "index.html")).size.toLocaleString()} bytes) and all 8 read-along HTML files cleanly modularized`);
} else {
  fail(`Leftover base64 blobs: index=${leftoverB64}, bloatedBooks=${bloatedBooks.join(", ")}`);
}

for (const c of checks) console.log(c);
if (errors.length) {
  console.error("\nRule verification FAILED:");
  for (const e of errors) console.error(e);
  process.exit(1);
}
console.log("\nAll hard rules PASSED!");
