/* LOCKED NOTE #97 (LOCKED #97): fixed for good, see LOCKED-NOTES.md. */
/* The files in shared/ that several engines use hold the same text in every engine. This list of their fingerprints is the same in all five engines:
   whoever changes one of these files changes it in every engine that has it, and this list in all five. node tests/shared-same.test.mjs --show prints the new list. */
import fs from "node:fs"; import { createHash } from "node:crypto";
const SAME = {
  "absences.js": "d04facc1852e6b01",
  "brain-watch.js": "29efbd5d9d96102b",
  "data-quality.js": "94f367516d0b32d1",
  "decided.js": "a21dd1a77e67b883",
  "edge-lab.js": "f8cb416e6b2f54e7",
  "games-used.js": "0af7f812e36b3300",
  "learner-honest.js": "115604bde57808b3",
  "line-watch.js": "696f877ee0e457b7",
  "look.css": "32478d97c03f0c09",
  "look.js": "e0dd49b824183bdc",
  "match-list.js": "4da663fccb807356",
  "match-open.js": "2b9ae95bab0faddd",
  "one-rule.js": "7f70465b1ecba475",
  "phone-room.js": "dc040d4a6b09e1bc",
  "price-receipt.js": "0f6838a72d71788d",
  "price-rule.js": "326c444775dece52",
  "push-all.js": "542b988a6f60b6cb",
  "raid.js": "0892f5dbef2e2fa6",
  "slip-bangbet.js": "41a1cedbda0d4e1f",
  "slip-mix.js": "6ac7c6955c15c49f",
  "slip-book.js": "8a0b4945dc1021d6",
  "switches.js": "8d3fdbebae883d27",
  "table-view.js": "7b47a3bc29ece8cc",
};
const dir = new URL("../shared/", import.meta.url), print = (f) => createHash("sha256").update(fs.readFileSync(new URL(f, dir))).digest("hex").slice(0, 16), here = fs.readdirSync(dir).filter((f) => f in SAME); let bad = 0;
/* the shared files this engine has: one that is gone, or a new one, is told */
const EXPECTED = ["absences.js", "brain-watch.js", "data-quality.js", "decided.js", "games-used.js", "learner-honest.js", "line-watch.js", "look.css", "look.js", "match-list.js", "match-open.js", "one-rule.js", "price-rule.js", "push-all.js", "raid.js", "slip-bangbet.js", "slip-book.js", "slip-mix.js", "switches.js", "table-view.js"];
if (JSON.stringify(here.slice().sort()) !== JSON.stringify(EXPECTED)) { bad++; console.error("FAIL the shared files are not the expected ones: " + EXPECTED.filter((f) => !here.includes(f)).concat(here.filter((f) => !EXPECTED.includes(f)))); }
if (process.argv.includes("--show")) { here.forEach((f) => console.log(`  "${f}": "${print(f)}",`)); process.exit(0); }
for (const f of here) if (print(f) !== SAME[f]) { bad++; console.error(`FAIL shared/${f} is not the text the other engines have: change it in all five, then this list in all five`); }
const page = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"); for (const f of here) if (!page.includes(fs.readFileSync(new URL(f, dir), "utf8").trim())) { bad++; console.error(`FAIL the page does not hold shared/${f} word for word`); }
/* the tools that join, map and check are the same text too */
{ const TOOLS = { "tools/build.mjs": "dadcb899bf01f1d2", "tools/audit.mjs": "8c0fa12e9b56448d", "tests/parts.test.mjs": "7779e68493adac6d", "tools/locked-notes.mjs": "77dc666a3e3543ae" }; for (const [f, p] of Object.entries(TOOLS)) if (createHash("sha256").update(fs.readFileSync(new URL("../" + f, import.meta.url))).digest("hex").slice(0, 16) !== p) { bad++; console.error(`FAIL ${f} is not the text the other engines have: change it in all six, then this line in all six`); } }
console.log(`shared files: ${here.length} checked, ${bad} failed`); process.exit(bad ? 1 : 0);
