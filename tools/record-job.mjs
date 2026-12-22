/* Design: The record beside the bookmaker's main line, and whether the engine's middle line is that main line. It only reads, straight from the storage, and prints
   totals: the log of this repository is public, so no team and no pick is ever printed.
     1. main line: the engine takes the middle of the lines a bookmaker lists; both bookmakers also mark their own main line. How often is it the same one?
     2. safer lines: until 22 Dec 2026 a pick moved up to three lines to its safe side. Finished picks at the line they were played at, and the same picks at the main line.
     3. what is still open in the tracker, and how much of it stands beside the main line.
   CF_TOKEN=... CF_ACC=... node tools/record-job.mjs [days of lines, 2] */
import { createRequire } from "module"; import { fileURLToPath } from "url"; import path from "path"; import { openStore } from "./r2-store.mjs"; import { engineUser, newest, readSlate } from "./ready-job.mjs"; import { LH_PREFIX, LH_MAIN, LH_CLOSED, LH_NO_PRICE } from "../worker/bb-line-history.js";
const E = createRequire(import.meta.url)("../shared/bb-evidence-engine.js"), day = (ms) => new Date(ms).toISOString().slice(0, 10), pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + "%" : "-"), num = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x));

/* the middle of the listed lines, as bbSportyMidRangeLine in the page takes it */
export function middle(lines) { const l = [...new Set(lines)].sort((a, b) => a - b), m = (l[0] + l[l.length - 1]) / 2; return Number.isInteger(m * 2) && !Number.isInteger(m) ? m : Math.floor(m + 1e-9) + 0.5; }
/* one list of lines: [how far the engine's line is from the bookmaker's, the chance the bookmaker gives there, lines listed] */
export function besideMain(rows) {
  const open = rows.filter((r) => !(r[2] & (LH_CLOSED | LH_NO_PRICE))), use = open.length ? open : rows, main = use.find((r) => r[2] & LH_MAIN); if (!main) return null;
  const own = middle(use.map((r) => r[0])), at = use.reduce((a, b) => (Math.abs(b[0] - own) < Math.abs(a[0] - own) ? b : a)); return [Math.abs(own - main[0]), at[1], use.length];
}
/* 1 won, 0 lost, null given back or not known */
export function wonAt(side, actual, line) { if (actual === null || line === null || !side) return null; const d = (actual - line) * (side === "UNDER" ? -1 : 1); return d === 0 ? null : d > 0 ? 1 : 0; }
const tell = (list, lineOf) => { let n = 0, w = 0; for (const r of list) { const x = wonAt(r.side, r.actual, lineOf(r)); if (x === null) continue; n++; w += x; } return w + " of " + n + " won (" + pct(w, n) + ")"; };

export async function run(store, now = Date.now(), days = 2) {
  const user = engineUser(), per = {}; let games = 0;
  for (let i = 1 - days; i <= 1; i++) { const f = await store.json(LH_PREFIX + "days/" + day(now + i * 864e5) + ".json.gz"); for (const g of Object.values((f && f.games) || {})) { games++; for (const b of ["sb", "cb"]) for (const [k, x] of Object.entries((g[b] && g[b].m) || {})) { if (k === "219" || k === "223") continue; for (const l of [x.o, x.c]) { const r = l && besideMain(l[1]); if (r) ((per[b] = per[b] || {})[k.split(".")[0]] = per[b][k.split(".")[0]] || []).push(r); } } } }
  console.log("Main line, " + games + " games with recorded lines. The engine's middle line against the line the bookmaker marks as its main line:");
  for (const b of Object.keys(per)) for (const k of Object.keys(per[b]).sort()) { const l = per[b][k], n = (f) => pct(l.filter(f).length, l.length), c = l.filter((r) => r[1] !== null); console.log("  " + (b === "sb" ? "SportyBet " : "Cloudbet  ") + k + ": " + l.length + " lists, the same line " + n((r) => r[0] <= 0.5) + ", 1 to 1.5 beside " + n((r) => r[0] > 0.5 && r[0] <= 1.5) + ", 2 to 3 " + n((r) => r[0] > 1.5 && r[0] <= 3) + ", more " + n((r) => r[0] > 3) + "; the bookmaker's chance at the engine's line is 45 to 55% in " + pct(c.filter((r) => Math.abs(r[1] - 5000) <= 500).length, c.length) + "; one line only " + n((r) => r[2] < 2)); }

  const base = await store.json("evidence/v1/" + user + "/base.json.gz"), rows = E.flatten(Object.values((base && base.batches) || {})).filter((r) => r.decision === "PLAY" && r.settled && r.side && r.line !== null), moved = rows.filter((r) => r.buffer && r.buffer.known), forced = moved.filter((r) => /^NO PLAY$/i.test(String(r.buffer.mainPick || "").trim())), kept = moved.filter((r) => !forced.includes(r));
  console.log("Finished picks with a saved result: " + rows.length + ". Moved to a safer line: " + moved.length + " (" + [1, 2, 3].map((s) => s + " step" + (s > 1 ? "s " : " ") + moved.filter((r) => r.buffer.steps === s).length).join(", ") + ").");
  if (kept.length) { console.log("  already a pick at the main line, as played:  " + tell(kept, (r) => r.line)); console.log("  the same picks at the main line:            " + tell(kept, (r) => r.buffer.mainLine)); }
  if (forced.length) { console.log("  NO PLAY at the main line, as played:         " + tell(forced, (r) => r.line)); console.log("  the same at the main line:                  " + tell(forced, (r) => r.buffer.mainLine)); }
  const still = rows.filter((r) => !r.buffer); console.log("  never moved: " + tell(still, (r) => r.line)); const since = Date.UTC(2026, 11, 19, 8, 17, 53), late = rows.filter((r) => r.capturedAtMs >= since && !forced.includes(r)); console.log("  everything since 19 Dec at the main line, without the forced ones: " + tell(late, (r) => (r.buffer ? r.buffer.mainLine : r.line)));

  const at = "kv/tk3:" + user + ":", man = await store.json(at + "m"), ids = Object.keys((man && man.chunks) || {}), picks = []; for (let i = 0; i < ids.length; i += 8) for (const c of await Promise.all(ids.slice(i, i + 8).map((id) => store.json(at + "c:" + id)))) picks.push(...(Array.isArray(c) ? c : (c && c.picks) || []));
  const open = picks.filter((p) => !["win", "loss", "push"].includes(String(p.resultStatus || "").toLowerCase())), soon = open.filter((p) => Date.parse(p.eventDate) > now), slate = await readSlate(store, user, now, 4), all = newest(slate.rows, now), by = new Map(all.map((b) => [String(b.eventId), b]));
  const shift = (p, b) => { const m = b && (b.markets || []).find((x) => String(x.marketKey) === String(p.marketKey)), f = (m && m.features) || {}; return num(f.bbBufSteps) > 0 && Math.abs(Number(p.line) - Number(m.line)) < 1e-6 ? 1 : 0; };
  console.log("Tracker: " + picks.length + " picks, " + open.length + " open, " + soon.length + " of games still to start (" + soon.filter((p) => p.autoPick === true).length + " automatic); of those the newest saved prediction moved " + soon.filter((p) => shift(p, by.get(String(p.eventId)))).length + "; without a saved prediction " + soon.filter((p) => !by.has(String(p.eventId))).length + ".");
  const ms = all.flatMap((b) => (b.markets || []).map((m) => m)), buf = ms.filter((m) => num(m && m.features && m.features.bbBufSteps) > 0); console.log("Ready predictions: " + all.length + " games; markets moved to a safer line " + buf.length + ", of these NO PLAY at the main line " + buf.filter((m) => /^NO PLAY$/i.test(String(m.features.bbBufMidPick || "").trim())).length + "; picks at the main line anyway " + ms.filter((m) => m && /^(OVER|UNDER|HOME|AWAY|TEAM)/i.test(String(m.pick || "")) && !(num(m.features && m.features.bbBufSteps) > 0)).length + ".");
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run(openStore(), Date.now(), Number(process.argv[2]) || 2).catch((e) => { console.log("::error::Record: " + ((e && e.stack) || e)); process.exitCode = 1; });
