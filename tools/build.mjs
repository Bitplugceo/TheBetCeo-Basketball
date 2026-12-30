/* Design: the big files of the engine are joined from the small files in parts/, so every subject stands alone and can be checked alone. The order stands in parts/ORDER-<file>.
   The joined files do not stand in the repository: the website joins them when it is published (its build command is node tools/build.mjs), and every workflow joins them before it starts.
   After a fresh copy of the repository run it once, then the tests can read the page. Never change a joined file: change the part, then join.
   node tools/build.mjs                        joins every file
   node tools/build.mjs --check                writes nothing, fails when a joined file is not the same as its parts
   node tools/build.mjs --where index.html:N   names the part that line N comes from
   This text is the same in all six engines. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), PLACE = /@@(-?) ((?:parts|shared|tools|engine)\/[^\n]+)\n/g;
/* the joined file -> its order file */
export const targets = () => fs.readdirSync(path.join(ROOT, "parts")).filter((f) => f.startsWith("ORDER-")).sort().map((f) => [f.slice(6).replace(/^(shared|worker|engine)-/, "$1/"), "parts/" + f]);
/* the first line of a part only says where it belongs: it is not joined */
export const bodyOf = (f) => { const t = read(f); if (!f.startsWith("parts/")) return t.trimEnd(); const i = t.indexOf("\n"); if (!/^(\/\*|<!--) PART of [^\n]*(\*\/|-->)$/.test(t.slice(0, i))) throw new Error(f + ": its first line must be the PART line"); if (!t.endsWith("\n")) throw new Error(f + ": it must end with a line break"); return t.slice(i + 1, -1); };
export function pieces(target = "index.html") {
  const order = targets().find((x) => x[0] === target); if (!order) throw new Error("no parts for " + target); const t = read(order[1]), out = [], seen = new Set(); let last = 0;
  for (const m of t.matchAll(PLACE)) {
    const f = m[2], body = bodyOf(f); if (seen.has(f)) throw new Error(f + " stands twice in " + order[1]); seen.add(f);
    if (target.endsWith(".html") && !f.endsWith(".html") && (f.endsWith(".css") ? /<\/style/i : /<\/script|<!--/i).test(body)) throw new Error(f + " would end the page's script");
    out.push({ file: order[1], text: t.slice(last, m.index) }, { file: f, text: body + (m[1] ? "" : "\n"), skip: f.startsWith("parts/") ? 1 : 0 }); last = m.index + m[0].length;
  }
  out.push({ file: order[1], text: t.slice(last) }); if (/^@@/m.test(out.filter((x) => x.file === order[1]).map((x) => x.text).join(""))) throw new Error(order[1] + " holds a line that names no file"); return out;
}
export const build = (target) => pieces(target).map((x) => x.text).join("");
/* a file that no order names would never reach the phone or the server: say so. Football counts its games by itself and does not use shared/games-used.js in its page */
export function lost() {
  const named = new Set(targets().flatMap(([t]) => pieces(t).map((x) => x.file))), made = new Set(targets().map((x) => x[0])), all = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? all(d + "/" + e.name) : [d + "/" + e.name]);
  const alone = /<script id="look-js" data-engine="fb">/.test(read("parts/ORDER-index.html")) ? ["shared/games-used.js"] : [];
  return all("parts").concat(all("shared")).filter((f) => /\.(js|css|html)$/.test(f) && !named.has(f) && !made.has(f) && !alone.includes(f) && !/^parts\/ORDER-/.test(f));
}
export function where(target, line) { let at = 1; for (const x of pieces(target)) { const n = x.text.split("\n").length - 1; if (line < at + n || (line === at + n && !x.text.endsWith("\n"))) return x.file + (x.file.startsWith("parts/ORDER-") ? "" : ":" + (line - at + 1 + (x.skip || 0))); at += n; } return ""; }
if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const a = process.argv.slice(2), odd = a.find((x, i) => x !== "--check" && x !== "--where" && a[i - 1] !== "--where"); if (odd) { console.error("unknown option " + odd + ": nothing was written"); process.exit(1); }
  if (a.includes("--where")) { const m = /^(.+):(\d+)$/.exec(a[a.indexOf("--where") + 1] || ""), w = m ? where(m[1], Number(m[2])) : ""; console.log(w || "say it like this: --where index.html:1234"); process.exit(w ? 0 : 1); }
  const check = a.includes("--check"); let bad = 0;
  for (const [t] of targets()) { const now = build(t), was = fs.existsSync(path.join(ROOT, t)) ? read(t) : null; if (now === was) { console.log(t + " is the same as its parts"); continue; } if (check) { bad++; console.error(t + " is out of date: run node tools/build.mjs"); } else { fs.writeFileSync(path.join(ROOT, t), now); console.log(t + " joined (" + Buffer.byteLength(now) + " bytes)"); } }
  const l = lost(); if (l.length) { bad++; console.error("not copied into index.html, name it in a parts/ORDER file: " + l.join(", ")); } process.exit(bad ? 1 : 0);
}
