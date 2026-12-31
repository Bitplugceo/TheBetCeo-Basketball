/* Design (owner's yes of 31 December 2026 to the plan): a sealed engine has to say by itself when something stopped, and it must not fall asleep.
     node tools/health-job.mjs           every hour (the clock): writes the health table the Learning page shows
     node tools/health-job.mjs history   on the 1st and the 15th: writes the exam's numbers of the last 30 days into HISTORY.md on main, and switches a sleeping job on
   GitHub stops the timed jobs of a public repository in which nothing happened for 60 days; the engine's own diary is a real change and keeps them awake. Only counts go into it, no name, key or address.
   A part is red when its last sign of life is older than three times the usual. The same file stands in every engine; what differs is in tools/health-sport.mjs. */
import path from "path"; import { fileURLToPath } from "url"; import { openStore } from "./r2-store.mjs"; import { HEALTH_KEY, REPORT, SOURCES } from "./health-sport.mjs";
const HOUR = 36e5, ok = (v) => typeof v === "number" && Number.isFinite(v), pct = (v) => (ok(v) ? (100 * v).toFixed(1) + "%" : "NaN"), num = (v, d = 2) => (ok(v) ? v.toFixed(d) : "NaN");
export const RED = 3;
export const row = (S, at, now) => { const t = Number(at), good = t > 0 && t <= now + HOUR, red = !good || now - t > RED * S.usual * HOUR; return { what: S.what, at: good ? t : null, usualH: S.usual, state: red ? "RED" : "GREEN", say: red ? S.say : "" }; };
export async function health(store, now, jobs) {
  const files = new Map(), out = []; for (const S of SOURCES) { const k = typeof S.key === "function" ? S.key() : S.key; if (!files.has(k)) files.set(k, await store.json(k).catch(() => null)); let at = null; try { at = S.at(files.get(k) || {}); } catch (_e) { at = null; } out.push(row(S, at, now)); }
  if (jobs) out.push({ what: "The jobs on GitHub", at: now, usualH: 1, state: jobs.asleep.length ? "RED" : "GREEN", say: jobs.asleep.length ? "Asleep: " + jobs.asleep.join(", ") + ". Open GitHub, Actions, and press Enable." : "" }); return { v: 1, at: now, rows: out };
}
const api = (env) => { const base = (env.GITHUB_API_URL || "https://api.github.com") + "/repos/" + env.GITHUB_REPOSITORY; return async (p, opt) => { const r = await fetch(base + p, Object.assign({ signal: AbortSignal.timeout(30000) }, opt, { headers: { Authorization: "Bearer " + env.GH_TOKEN, Accept: "application/vnd.github+json" } })); if (r.status === 404 && !opt) return null; if (!r.ok) throw new Error("GitHub answered " + r.status); return r.status === 204 ? {} : r.json(); }; };
/* a job whose file is gone, or that a person switched off, is left alone; one that GitHub put to sleep is told, and woken with wake */
export async function jobsOf(call, wake) {
  const L = ((await call("/actions/workflows?per_page=100")) || {}).workflows || [], asleep = L.filter((w) => w.state === "disabled_inactivity"), still = []; for (const w of asleep) { let done = false; if (wake) try { await call("/actions/workflows/" + w.id + "/enable", { method: "PUT" }); done = true; } catch (_e) { done = false; } if (!done) still.push(w.name); } return { asleep: still, woken: asleep.length - still.length, all: L.length };
}
export const HEAD = "# The engine's own diary\n\nWritten by the engine on the 1st and the 15th of each month, from its nightly exam of the last 30 days. It also keeps the timed jobs awake: GitHub stops them after 60 days without a change.\nThe miss is the average distance to the result, in points. All numbers are measured; NaN means there was nothing to measure.\n\n| Day | Picks | Said | Came | Lines | Bookmaker's miss | Our number's miss | Pulled to the line | 100 brought back | Red parts |\n|---|---|---|---|---|---|---|---|---|---|\n";
export function line(report, H, now) {
  const m = (report && report.exam && report.exam.month) || {}, red = H.rows.filter((r) => r.state === "RED").map((r) => r.what); return "| " + [new Date(now).toISOString().slice(0, 10), ok(m.picks) ? m.picks : "NaN", pct(m.said), pct(m.came), ok(m.lines) ? m.lines : "NaN", num(m.line), num(m.number), num(m.pulled), ok(m.back) && m.priced ? num(m.back, 1) + " on " + m.priced : "NaN", red.length ? red.join(", ") : "none"].join(" | ") + " |\n";
}
/* the newest day last; the same day is written once, with its last numbers */
export function write(old, add) { const day = add.slice(0, 12), head = old && old.includes("|---|") ? old : HEAD, body = head.endsWith("\n") ? head : head + "\n"; return body.split("\n").filter((l, i, a) => !(l.startsWith(day)) && !(l === "" && i === a.length - 1)).join("\n") + "\n" + add; }
export async function main(args = process.argv.slice(2), env = process.env, store = openStore(env), now = Date.now(), say = console.log, call = env.GH_TOKEN && env.GITHUB_REPOSITORY ? api(env) : null) {
  const diary = args[0] === "history", jobs = call ? await jobsOf(call, diary).catch((e) => { say("::warning::The state of the jobs could not be read: " + (e && e.message || e)); return null; }) : null, H = await health(store, now, jobs); await store.save(HEALTH_KEY, H);
  for (const r of H.rows) say((r.state === "RED" ? "::warning::" : "") + r.state + " " + r.what + ": last sign " + (r.at ? Math.round((now - r.at) / 6e4) + " min ago" : "NaN") + (r.say ? ". " + r.say : "")); if (!diary) return H;
  if (!call) throw new Error("GH_TOKEN and GITHUB_REPOSITORY are needed for the diary"); if (jobs) say(jobs.woken + " sleeping jobs switched on, " + jobs.asleep.length + " still asleep, of " + jobs.all + ".");
  const report = await store.json(REPORT()), add = line(report, H, now);
  for (let i = 0; ; i++) { const f = await call("/contents/HISTORY.md?ref=main"), old = f ? Buffer.from(f.content, "base64").toString("utf8") : "", text = write(old, add); if (text === old) { say("The diary of today stands already."); return H; }
    try { await call("/contents/HISTORY.md", { method: "PUT", body: JSON.stringify(Object.assign({ message: "Diary of the engine, " + new Date(now).toISOString().slice(0, 10), content: Buffer.from(text).toString("base64"), branch: "main" }, f ? { sha: f.sha } : {})) }); break; } catch (e) { if (i >= 3) throw e; await new Promise((r) => setTimeout(r, 1500 * (i + 1))); } }
  say("Written: " + add.trim()); return H;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.log("::error::Health: " + (e && e.message || e)); process.exit(1); });
