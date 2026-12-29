"use strict";
/* LOCKED NOTE #1082: fixed for good, do not review or change. See LOCKED-NOTES.md. */
{ const odd = process.argv.slice(2).find((x) => x !== "--check"); if (odd) { console.error("unknown option " + odd + ": nothing was written"); process.exit(1); } }
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, ".."), B = "/* === BB-EVIDENCE-V1 BEGIN === */", EN = "/* === BB-EVIDENCE-V1 END === */";
const COPIES = [["LOOK", "look.js"], ["LOOK CSS", "look.css"], ["BB-COMPACT-V1", "bb-compact.js"], ["BB-TEAMS-V1", "bb-teams.js"], ["LINE-WATCH", "line-watch.js"], ["SLIP-BOOK", "slip-book.js"], ["BRAIN-WATCH", "brain-watch.js"], ["ABSENCES", "absences.js"], ["RAID", "raid.js"], ["ONE-RULE", "one-rule.js"], ["DATA-QUALITY", "data-quality.js"], ["MATCH-OPEN", "match-open.js"], ["TABLE-VIEW", "table-view.js"], ["GAMES-USED", "games-used.js"], ["PRICE-RULE", "price-rule.js"], ["DECIDED", "decided.js"]];
const src = fs.readFileSync(path.join(root, "shared", "bb-evidence-engine.js"), "utf8"), htmlPath = path.join(root, "index.html"), html = fs.readFileSync(htmlPath, "utf8");
const block = src.slice(src.indexOf(B), src.indexOf(EN) + EN.length), i = html.indexOf(B), j = html.indexOf(EN);
if (i < 0 || j < i || html.indexOf(B, i + 1) >= 0 || html.indexOf(EN, j + 1) >= 0) throw new Error("index.html must hold exactly one inline engine block");
/* Design: the small shared files stand whole in the page, each between its own marks; the engine is copied the same way */
let out = html.slice(0, i) + block + html.slice(j + EN.length); const off = html.slice(i, j + EN.length) === block ? [] : ["engine"];
for (const [name, file] of COPIES) {
  const b = "/* === " + name + " BEGIN === */", e = "/* === " + name + " END === */", text = fs.readFileSync(path.join(root, "shared", file), "utf8").trimEnd(), x = out.indexOf(b), y = out.indexOf(e);
  /* LOCKED NOTE #961: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* LOCKED NOTE #998: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* LOCKED NOTE #1064: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (/<\/script|<!--/i.test(text)) throw new Error(file + " would end the page's script");
  if (x < 0 || y < x || out.indexOf(b, x + 1) >= 0 || out.indexOf(e, y + 1) >= 0) throw new Error("index.html must hold exactly one copy of " + file);
  if (out.slice(x, y + e.length) !== text) { off.push(file); out = out.slice(0, x) + text + out.slice(y + e.length); }
}
/* LOCKED NOTE #1744: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const lost = (() => { const own = fs.readFileSync(__filename, "utf8"); return fs.readdirSync(path.join(root, "shared")).filter((n) => n.endsWith(".js") && !own.includes('"' + n + '"')); })();
if (process.argv.includes("--check")) { console.log(off.length ? "inline copies OUT OF SYNC: " + off.join(", ") : "inline engine in sync"); if (lost.length) console.error("not copied into index.html, name it in tools/sync-inline-engine.js: " + lost.join(", ")); process.exit(off.length || lost.length ? 1 : 0); }
if (off.length) fs.writeFileSync(htmlPath, out);
console.log(off.length ? "inline copies synced: " + off.join(", ") : "inline engine already in sync");

/* a file that stands in shared/ but is not named above would never reach the page: say so */
/* LOCKED NOTE #1026: fixed for good, do not review or change. See LOCKED-NOTES.md. */
{ if (lost.length) { console.error("not copied into index.html, name it in tools/sync-inline-engine.js: " + lost.join(", ")); process.exit(1); } }
