#!/usr/bin/env node
/* Copies shared/bb-evidence-engine.js (between the BB-EVIDENCE-V1 markers) into index.html's inline copy, byte for byte.
   tests/bb-learner-repair.test.mjs fails if the two ever differ. Usage: node tools/sync-inline-engine.js [--check] */
"use strict";
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), B = "/* === BB-EVIDENCE-V1 BEGIN === */", EN = "/* === BB-EVIDENCE-V1 END === */";
const C1 = "/* === BB-COMPACT-V1 BEGIN === */", C2 = "/* === BB-COMPACT-V1 END === */";
const src = fs.readFileSync(path.join(root, "shared", "bb-evidence-engine.js"), "utf8"), htmlPath = path.join(root, "index.html"), html = fs.readFileSync(htmlPath, "utf8");
const block = src.slice(src.indexOf(B), src.indexOf(EN) + EN.length), i = html.indexOf(B), j = html.indexOf(EN);
if (i < 0 || j < i || html.indexOf(B, i + 1) >= 0) throw new Error("index.html must hold exactly one inline engine block");
const cs = fs.readFileSync(path.join(root, "shared", "bb-compact.js"), "utf8").trimEnd(), ci = html.indexOf(C1), cj = html.indexOf(C2);
if (ci < 0 || cj < ci || html.slice(ci, cj + C2.length) !== cs) { console.log("inline compact copy OUT OF SYNC"); process.exit(1); }
const same = html.slice(i, j + EN.length) === block;
if (process.argv.includes("--check")) { console.log(same ? "inline engine in sync" : "inline engine OUT OF SYNC"); process.exit(same ? 0 : 1); }
if (!same) fs.writeFileSync(htmlPath, html.slice(0, i) + block + html.slice(j + EN.length));
console.log(same ? "inline engine already in sync" : "inline engine synced");
