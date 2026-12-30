/* Design: the audit goes file after file in one fixed order. This keeps the list of files (MAP.md) and says which file is next.
   node tools/audit.mjs                 how far the audit is, and the next file
   node tools/audit.mjs clean FILE      a whole audit of this file found nothing (two in a row: finished)
   node tools/audit.mjs found FILE N    N faults were proven by a test: the two clean audits start again
   node tools/audit.mjs --write         writes MAP.md         node tools/audit.mjs --check    fails when MAP.md is old
   When a file is changed its clean audits no longer count: it opens again by itself. The paths between the files are checked after the files, with "path-1" and so on in place of FILE.
   This text is the same in all six engines. */
import fs from "node:fs"; import path from "node:path"; import { createHash } from "node:crypto"; import { fileURLToPath } from "node:url"; import { ROOT, targets, pieces } from "./build.mjs";
const at = (f) => path.join(ROOT, f), read = (f) => fs.readFileSync(at(f), "utf8"), STATE = "tools/audit-state.json", MAP = "MAP.md", FRONT = "README.md", sha = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);
const SUBJECTS = {
  "01-start": "Start of the page: first safety, addresses, storage, buttons", "02-pin-lock": "PIN lock", "03-leagues-and-teams": "Leagues and teams", "04-data-sources": "Where games, results and statistics come from", "05-games-and-lines": "Games of the day and betting lines",
  "06-form-and-meetings": "Last matches (form) and head to head", "07-injuries-and-rest": "Injuries and rest days", "08-engine": "The engine: the numbers behind a prediction", "09-predict": "Predict page: from the numbers to the pick", "10-tracked-picks": "Tracked Picks page",
  "11-settle-picks": "Settling picks: win, loss, push", "12-learner": "Learner", "13-background-brain": "Brain that works in the background", "14-auto-parlay": "Auto Parlay", "15-results-and-reports": "Results by match and reports", "16-debug": "Debug", "17-phone-app": "Phone app: messages, storage, refresh, cloud copy",
  "18-look": "Look: colours, sizes, places", "19-server": "Server", "20-shared": "Files that all six engines share", "21-server-files": "Server: its other files", "22-app-files": "App: service worker and small pages", "23-tools": "Jobs and tools that run on GitHub", "24-workflows": "Timers on GitHub"
};
const PATHS = [["Open the page, unlock, change the sport", "01 02 17 20"], ["League to the games of the day", "03 04 05"], ["Chosen game to form, meetings, injuries and lines", "04 05 06 07 08"], ["Numbers to prediction and its reason", "06 07 08 09"], ["Prediction to tracked pick, to the server and back", "09 10 19 21"],
  ["Finished game to settled pick and Results", "04 10 11 15"], ["Settled picks to the learner to the next prediction", "08 11 12"], ["Background brain to picks and messages", "08 13 17 19 21"], ["Auto Parlay to slip to booking", "05 09 14 20"], ["Phone storage, cloud copy and bringing it back", "01 10 17 19 21"], ["Debug says the truth about every step", "04 08 11 16"], ["Timers, jobs and what they save on the server", "19 21 23 24"]];
/* every file with code, in the order of the audit; tests, pictures and joined files are not audited */
export function files() {
  const made = new Set(targets().map((x) => x[0])), out = [], walk = (d) => !fs.existsSync(at(d)) ? [] : fs.readdirSync(at(d), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1).flatMap((e) => { const f = d === "." ? e.name : d + "/" + e.name; return e.isDirectory() ? (d === "." && !/^(parts|shared|engine|worker|functions|tools|research|\.github)$/.test(e.name) && !fs.existsSync(at(f + "/index.html")) || e.name === "node_modules" ? [] : walk(f)) : [f]; });
  for (const f of walk(".")) {
    if (made.has(f) || !(/\.(m?js|css|html|py|yml)$/.test(f))) continue;
    const s = f.startsWith("parts/ORDER-") ? /html$/.test(f) ? "01-start" : /shared/.test(f) ? "13-background-brain" : "19-server" : f.startsWith("parts/") ? f.split("/")[1] : /^(shared|engine)\//.test(f) ? "20-shared" : f.startsWith("worker/") ? "21-server-files" : /^(tools|research)\//.test(f) ? "23-tools" : f.startsWith(".github/") ? "24-workflows" : "22-app-files"; if (s) out.push({ file: f, subject: s });
  }
  const first = (x) => x.subject + (/ORDER-/.test(x.file) ? " " : "/" + x.file); return out.sort((a, b) => first(a) < first(b) ? -1 : 1).map((x, i) => { const text = read(x.file); return { ...x, no: i + 1, text, hash: sha(text) }; });
}
const heads = (t) => { const s = new Set(); for (const m of t.matchAll(/(?:^|[\s;{(,])(?:async\s+)?function\s*\*?\s+([A-Za-z_$][\w$]*)\s*\(/g)) s.add(m[1]); for (const m of t.matchAll(/^(?:export )?(?:const|let|var|class) ([A-Za-z_$][\w$]*)/gm)) s.add(m[1]); for (const m of t.matchAll(/(?:window|root)\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) s.add(m[1]); return [...s]; };
/* which files work together: by the names that only one file of the page makes, and by imports */
function links(all) {
  const of = new Map(); for (const x of all) { x.names = /\.(html|css|yml|py)$/.test(x.file) ? [] : heads(x.text); x.words = new Set(x.text.match(/[A-Za-z_$][\w$]*/g) || []); x.with = new Map(); }
  const inPage = new Set(targets().flatMap(([t]) => pieces(t).map((p) => p.file))), page = all.filter((x) => inPage.has(x.file)); for (const x of page) for (const n of x.names) if (n.length > 5) of.set(n, of.has(n) ? null : x);
  for (const x of page) for (const w of x.words) { const o = of.get(w); if (o && o !== x) { x.with.set(o.no, (x.with.get(o.no) || 0) + 1); o.with.set(x.no, (o.with.get(x.no) || 0) + 1); } }
  const byFile = new Map(all.map((x) => [x.file, x])); for (const x of all) { const near = (s) => { for (const m of s.matchAll(/["'](\.{1,2}\/[\w./-]+?\.m?js)["']/g)) { const o = byFile.get(path.posix.normalize(path.posix.join(path.posix.dirname(x.file), m[1]))); if (o && o !== x) { x.with.set(o.no, 99); o.with.set(x.no, 99); } } }; near(x.text); if (/\.yml$/.test(x.file)) for (const m of x.text.matchAll(/\b((?:tools|worker|research)\/[\w.-]+\.(?:m?js|py))\b/g)) { const o = byFile.get(m[1]); if (o) { x.with.set(o.no, 99); o.with.set(x.no, 99); } } }
}
export const state = () => { try { return JSON.parse(read(STATE)); } catch (e) { if (e.code === "ENOENT") return {}; throw e; } };
export function paths(all) { return PATHS.map(([name, subs], i) => { const own = all.filter((x) => subs.split(" ").includes(x.subject.slice(0, 2))); return { file: "path-" + (i + 1), name, subs: [...new Set(own.map((x) => x.subject))], hash: sha(own.map((x) => x.hash).join("")) }; }); }
const cleanOf = (x, s) => { const e = s[x.file]; return e && e.hash === x.hash ? e.clean : 0; }, word = (n) => n >= 2 ? "finished" : n === 1 ? "1 clean" : "open";
export function map() {
  const all = files(), s = state(); links(all); const L = [], add = (...x) => L.push(...x), cell = (v) => String(v).replace(/\|/g, "\\|").replace(/`/g, ""), done = all.filter((x) => cleanOf(x, s) >= 2).length;
  add("# Map of this engine", "", "Written by `node tools/audit.mjs --write`. Do not change it by hand.", "", "The audit goes from number 1 to the last number. A file is finished after two clean audits in a row. When the file is changed, it opens again by itself.", "", `${all.length} files, ${done} finished.`, "");
  add("- **Works with**: the numbers of the files it shares names with, the closest first. Look at them when a fault leaves the file.", "- 🔒: it holds a LOCKED INPUT part, which is changed only when the owner asks for it.", "");
  add("The big files `" + targets().map((x) => x[0]).join("`, `") + "` are joined from the parts by `node tools/build.mjs`; they are not in this list.", "");
  for (const sub of Object.keys(SUBJECTS)) { const own = all.filter((x) => x.subject === sub); if (!own.length) continue; add(`## ${sub.slice(0, 2)}. ${SUBJECTS[sub]}`, "", "| No. | File | Lines | What stands in it | Works with | Audit |", "|---|---|---|---|---|---|");
    for (const x of own) { const ids = /\.html$/.test(x.file) ? [...x.text.matchAll(/\bid="([\w-]+)"/g)].map((m) => "#" + m[1]) : x.names, near = [...x.with].sort((p, q) => q[1] - p[1] || p[0] - q[0]).slice(0, 10).map((p) => p[0]).sort((p, q) => p - q); add(`| ${x.no} | \`${x.file}\`${/LOCKED INPUT (FILE\b|[\w$.-]+:)/.test(x.text) ? " 🔒" : ""} | ${x.text.split("\n").length - 1} | ${cell(ids.slice(0, 8).join(", ") + (ids.length > 8 ? " and " + (ids.length - 8) + " more" : ""))} | ${near.join(", ")} | ${word(cleanOf(x, s))} |`); } add(""); }
  add("## The paths between the files", "", "Checked after all files are finished: follow one real game through every step.", "", "| Path | From where to where | Subjects | Audit |", "|---|---|---|---|"); for (const p of paths(all)) add(`| ${p.file} | ${p.name} | ${p.subs.map((x) => x.slice(0, 2)).join(", ")} | ${word(cleanOf(p, s))} |`);
  return L.join("\n") + "\n";
}
/* Owner's order of 30 December 2026: the small files are seen at once on GitHub. The front page of the repository has a link to the folder of every subject and to every file in it. Only the text
   between the two marks is written here; the rest of README.md is written by hand. A repository without a README.md, or without the marks, is left alone. */
const FROM = "<!-- FILES START: written by node tools/audit.mjs --write -->", TO = "<!-- FILES END -->";
export function front() {
  if (!fs.existsSync(at(FRONT))) return null; const text = read(FRONT), a = text.indexOf(FROM), b = text.indexOf(TO); if (a < 0 || b < a) return null;
  const all = files(), L = [FROM, "", "## 📂 The code, in small files", "", "Every subject stands alone in its own folder. Tap a folder to open it, or tap a file below.", "", "| | Subject | Folder | Files |", "|---|---|---|---|"], subs = Object.keys(SUBJECTS).map((k) => [k, all.filter((x) => x.subject === k)]).filter((x) => x[1].length);
  const dirs = (own) => [...new Set(own.map((x) => path.posix.dirname(x.file)))].filter((d) => own.some((x) => path.posix.dirname(x.file) === d && !/ORDER-/.test(x.file)) && d !== "."), link = (f) => encodeURI(f).replace(/\(/g, "%28").replace(/\)/g, "%29").replace(/\[/g, "%5B").replace(/\]/g, "%5D");
  for (const [k, own] of subs) L.push(`| ${k.slice(0, 2)} | **${SUBJECTS[k]}** | ${dirs(own).map((d) => `[\`${d}\`](${link(d)})`).join(", ") || "front folder"} | ${own.length} |`);
  L.push("", "### Every file", ""); for (const [k, own] of subs) L.push("<details>", `<summary><b>${k.slice(0, 2)}. ${SUBJECTS[k]}</b> (${own.length})</summary>`, "", ...own.map((x) => `- [${x.file}](${link(x.file)})`), "", "</details>", "");
  L.push("`" + targets().map((x) => x[0]).join("`, `") + "` do not stand here: they are joined from these small files by `node tools/build.mjs` when the engine is published, because the phone and the server ask for one file.", "", TO); return text.slice(0, a) + L.join("\n") + text.slice(b + TO.length);
}
if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [what, file, count, ...more] = process.argv.slice(2), stop = (t) => { console.error(t + ": nothing was written"); process.exit(1); };
  if (what === "--check") { const all = files(), known = new Set(all.concat(paths(all)).map((x) => x.file)), odd = Object.keys(state()).filter((f) => !known.has(f)), old = !fs.existsSync(at(MAP)) || read(MAP) !== map() || front() !== null && front() !== read(FRONT); if (old) console.error("MAP.md or README.md is old: run node tools/audit.mjs --write"); if (odd.length) console.error("the audit list names files that are gone: " + odd.join(", ")); if (!old && !odd.length) console.log("MAP.md is up to date"); process.exit(old || odd.length ? 1 : 0); }
  if (what === "--write" && !file) { const all = files(), known = new Set(all.concat(paths(all)).map((x) => x.file)), s = state(), keep = Object.fromEntries(Object.entries(s).filter(([f]) => known.has(f))); if (Object.keys(keep).length !== Object.keys(s).length) fs.writeFileSync(at(STATE), JSON.stringify(keep, null, 1) + "\n"); fs.writeFileSync(at(MAP), map()); if (front() !== null) fs.writeFileSync(at(FRONT), front()); console.log("MAP.md written"); process.exit(0); }
  const all = files(), s = state(), list = all.concat(paths(all));
  if (what === "clean" || what === "found") {
    const x = list.find((y) => y.file === file); if (!x) stop("no such file in the audit: " + file); if (more.length || (what === "clean" ? count != null : !/^[1-9]\d*$/.test(count || ""))) stop(what === "clean" ? "say: clean FILE" : "say: found FILE NUMBER");
    if (x.file.startsWith("path-") && what === "clean" && all.some((y) => cleanOf(y, s) < 2)) stop("the paths come after the files: not every file is finished");
    const was = s[file] || {}; s[file] = { hash: x.hash, clean: what === "clean" ? cleanOf(x, s) + 1 : 0, faults: (was.faults || 0) + (what === "found" ? Number(count) : 0), day: new Date().toISOString().slice(0, 10) }; fs.writeFileSync(at(STATE), JSON.stringify(s, null, 1) + "\n"); fs.writeFileSync(at(MAP), map()); console.log(file + ": " + word(s[file].clean));
  } else if (what) stop("unknown option " + what);
  const done = all.filter((x) => cleanOf(x, s) >= 2).length, next = list.find((x) => cleanOf(x, s) < 2), faults = Object.values(s).reduce((c, x) => c + (x.faults || 0), 0); console.log(`${done} of ${all.length} files finished, ${faults} faults proven so far. ${next ? "Next: " + (next.no ? next.no + " " : "") + next.file : "Every file and every path is finished."}`);
}
