#!/usr/bin/env node
/* Parse every executable inline script in index.html. This catches malformed
   object boundaries and other syntax defects that registry assertions may miss. */
"use strict";
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const re = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
let match, checked = 0, skipped = 0;
const failures = [];
while ((match = re.exec(html)) !== null) {
  const attrs = match[1].toLowerCase();
  const source = match[2];
  if (!source.trim()) { skipped++; continue; }
  if (/type\s*=\s*["']application\/(?:ld\+)?json["']/.test(attrs)) { skipped++; continue; }
  checked++;
  try {
    new vm.Script(source, { filename: `index.html:inline-script-${checked}` });
  } catch (err) {
    failures.push({ script: checked, offset: match.index, message: String(err && err.message || err) });
  }
}
console.log(`inline script syntax: ${checked} checked, ${skipped} non-executable/empty skipped, ${failures.length} failed`);
if (failures.length) {
  failures.forEach(f => console.error(`FAIL script ${f.script} at HTML offset ${f.offset}: ${f.message}`));
  process.exit(1);
}
console.log("ALL INLINE SCRIPTS PARSE");
