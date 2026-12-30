/* Every script of the page can be read by a browser. One bracket too few stops a whole script, and only the slow browser tests saw it. Run: node tests/scripts-parse.test.mjs */
import fs from "node:fs"; import vm from "node:vm";
const faults = (html) => { const out = []; let n = 0; for (const m of html.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>([\s\S]*?)<\/script>/g)) { if (/type="(?!text\/javascript")/.test(m[1])) continue; n++; try { new vm.Script(m[2], { filename: "index.html", lineOffset: html.slice(0, m.index).split("\n").length - 1 }); } catch (e) { out.push(String(e.stack).split("\n")[0] + " " + e.message); } } return { n, out }; };
let pass = 0, fail = 0; const ok = (name, c, x) => { if (c) pass++; else { fail++; console.log("FAIL " + name + (x ? " | " + JSON.stringify(x).slice(0, 600) : "")); } };
ok("a script with a bracket too few is found", faults("<p>\n<script>f(function() { if (a) { b(); });</script><script src=\"x\"></script>").out.length === 1);
const r = faults(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8")); ok("the page has its scripts", r.n > 10, r.n); ok("every script of the page can be read", !r.out.length, r.out);
console.log(`scripts of the page: ${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
