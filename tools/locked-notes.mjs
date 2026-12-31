/* The locked notes of this engine: only what the owner chose or decided. A note is no proof that the code round it is right.
   node tools/locked-notes.mjs          checks that every choice still stands
   node tools/locked-notes.mjs --write  writes LOCKED-NOTES.md from tools/locked-notes.json */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readSplit } from "./split-text.mjs";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (f) => path.join(ROOT, f);
export const load = () => JSON.parse(fs.readFileSync(at("tools/locked-notes.json"), "utf8"));
/* only the head of a function: it can stand while the body is broken */
const bare = (k) => /^\s*(export\s+)?(default\s+)?(async\s+)?function\s*\*?\s*[\w$]*\s*\([^)]*\)\s*\{?\s*$/.test(k) || /^\s*(export\s+)?(const|let|var)\s+[\w$]+\s*=\s*(async\s+)?(\([^)]*\)\s*=>\s*\{?\s*$|function\s*[\w$]*\s*\([^)]*\)\s*\{?\s*$)/.test(k);
/* a text without its blanks, each one worked out once */
const bareOf = new Map(), lean = (s) => { if (!bareOf.has(s)) bareOf.set(s, s.replace(/\s+/g, "")); return bareOf.get(s); };
export function check(notes = load()) {
  const bad = [], files = new Map(), seen = new Map();
  const text = (f) => { if (!files.has(f)) { let t = null; try { t = typeof f === "string" && !path.isAbsolute(f) && !f.split(/[\\/]/).includes("..") && fs.existsSync(at(f)) ? readSplit(f, true) : null; } catch (_e) { /* a folder, or a file that can not be read: told like a missing one */ } files.set(f, t); } return files.get(f); };
  if (!Array.isArray(notes)) return ["the locked notes list is not a list"];
  notes.forEach((x, i) => {
    if (!x || typeof x !== "object" || Array.isArray(x)) { bad.push(`#${i + 1}: a note must be an object`); return; }
    /* an empty text stands in every file: it guards nothing */
    if ([x.has, x.gone].some((l) => Array.isArray(l) && l.some((k) => typeof k === "string" && !k.trim()))) bad.push(`#${x.n}: a text to check is empty`);
    if (x.n !== i + 1) bad.push(`#${x.n}: the numbers must run from #1 without a gap`);
    if ([x.title, x.was, x.now].some((v) => typeof v !== "string" || !v.trim()) || !((x.has || []).length + (x.gone || []).length)) bad.push(`#${x.n}: a note needs a title, what was wrong, what holds now, and a text to check`);
    if (typeof x.file !== "string" || !x.file || [x.has, x.gone].some((l) => l != null && !(Array.isArray(l) && l.every((k) => typeof k === "string")))) { bad.push(`#${x.n}: a note needs a file, and has and gone must be lists of texts`); return; }
    const t = text(x.file);
    if (t == null) { bad.push(`#${x.n}: ${x.file} is missing`); return; }
    if (Array.isArray(x.has) && x.has.length && x.has.every((k) => bare(String(k))) && !(x.gone || []).length && x.test == null) bad.push(`#${x.n} ${x.title}: the guard is only the head of a function (its signature) and says nothing about what it does`);
    /* a text to check must be able to fail: long enough, not the same as another note's, and not both kept and gone. A shared file must say the same in the page, or the phone runs the old code */
    const inPage = x.file.startsWith("shared/") ? text("index.html") : null;
    (x.has || []).forEach((k) => {
      if (k.trim().length < 8) { bad.push(`#${x.n} ${x.title}: a guard text is too short to guard anything: ${k}`); return; }
      if (seen.has(k)) bad.push(`#${x.n} ${x.title}: the same guard text already guards #${seen.get(k)}: ${k.slice(0, 90)}`); else seen.set(k, x.n);
      if ((x.gone || []).includes(k)) bad.push(`#${x.n} ${x.title}: a text is both kept and gone: ${k.slice(0, 90)}`);
      if (!t.includes(k)) bad.push(`#${x.n} ${x.title}: the fix is no longer in ${x.file}: ${k.slice(0, 90)}`);
      else if (inPage != null && !inPage.includes(k)) bad.push(`#${x.n} ${x.title}: it stands in ${x.file} but not in index.html: ${k.slice(0, 90)}`);
    });
    (x.gone || []).forEach((k) => { if (t.includes(k) || lean(k).length > 7 && lean(t).includes(lean(k)) /* the same with other blanks is the same */) bad.push(`#${x.n} ${x.title}: the old fault is back in ${x.file}: ${k.slice(0, 90)}`); });
    /* a note may name a behaviour test: that test must be there and must name the note */
    if (x.test != null) {
      const marker = new RegExp("LOCKED #" + x.n + "\\b");
      const tt = typeof x.test === "string" && /^tests\/[\w.-]+\.(mjs|cjs|js)$/.test(x.test) /* only a file of tests: the list of notes itself names every note */ ? text(x.test) : null;
      if (tt == null) bad.push(`#${x.n} ${x.title}: the behaviour test ${x.test} is missing`);
      else if (!marker.test(tt)) bad.push(`#${x.n} ${x.title}: the behaviour test ${x.test} no longer names LOCKED #${x.n}`);
    }
  });
  return bad;
}
export function markdown(notes = load()) {
  const esc = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  return "# The owner's choices\n\nThis engine starts as new: everything in it may be checked, and a fault may be reported at every place.\n\n"
    + "**Only the points below are no faults. The owner chose or decided each of them, and only the owner can change one.** "
    + "Do not report them and do not change them. The code round them is no exception: it may hold faults like any other. "
    + "A test holds each of them (tests/locked-notes.test.mjs).\n\n"
    + notes.map((x) => `**#${x.n} ${esc(x.title)}**  \n` + (x.was ? `Before: ${esc(x.was)}  \n` : "") + `Now: ${esc(x.now || "")}  \nWhere: \`${esc(x.file)}\`` + (x.test ? `  \nBehaviour test: \`${x.test}\`` : "") + "\n").join("\n");
}
if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) { /* also when it is started through a link */
  const bad = check();
  bad.forEach((b) => console.error(b));
  if (process.argv.includes("--write") && !bad.length) fs.writeFileSync(at("LOCKED-NOTES.md"), markdown());
  console.log(`${load().length} locked notes, ${bad.length} broken`);
  process.exit(bad.length ? 1 : 0);
}
