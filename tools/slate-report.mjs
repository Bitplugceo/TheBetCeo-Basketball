/* Design: What lies ready for today and tomorrow. The background predictor is only worth something when its predictions wait in the app before the owner opens
   it, so after every run this counts them in the storage: games, games with a line, games with a pick, games whose saved inputs may be used again, and why the
   other markets have no pick. A technical reason (stats not read, not stored, not checked) in more than a tenth of the games ends as an error, because then the
   predictor works and nobody gets anything from it. Only totals are printed: no team, no line and no pick.
     CF_TOKEN=... CF_ACC=... node tools/slate-report.mjs [days, 2] */
import { createRequire } from "module"; import { fileURLToPath } from "url"; import path from "path"; import zlib from "zlib"; import { openStore } from "./r2-store.mjs";
const BBCompact = createRequire(import.meta.url)("../shared/bb-compact.js"), DAY = 864e5, day = (ms) => new Date(ms).toISOString().slice(0, 10);

/* the reason of a no-play in a few general words, and whether it is a technical one */
export function reasonOf(m, b) {
  let t = String((m && (m.reason || m.noPlayReason)) || "").replace(/^NO PLAY\s*[—-]+\s*/i, "").trim(); if (!t) return ["no reason saved", false]; for (const n of [b && b.homeTeam, b && b.awayTeam]) if (n) t = t.split(String(n)).join("TEAM");
  if (/VERIFIED L10/i.test(t)) { const s = /store read-back/i.test(t) ? "not stored" : /season (window|identity)/i.test(t) ? "season not sure" : /game IDs|record missing|state missing/i.test(t) ? "games not checked" : /period format/i.test(t) ? "periods unknown" : /stale|previous fetch|different fixture|does not match|belongs to/i.test(t) ? "from another game" : /\/10\)/.test(t) ? "fewer than ten" : /mixed competition/i.test(t) ? "from several competitions" : /competition identity/i.test(t) ? "competition not sure" : /duplicate/i.test(t) ? "one game twice" : "other"; return ["last ten games: " + s, s !== "fewer than ten"]; }
  const g = t.replace(/[-+−]?\d+([.,]\d+)?%?/g, "#").replace(/\s+/g, " ").trim().slice(0, 100); return [g || "other", /^(?!Quarter|.*full-quarter).*(unavailable|failed|missing|error|not (loaded|read))/i.test(g)];
}
export function summary(rows, now) {
  const out = {}; for (const b of rows) {
    const at = Number(b.eventDateMs); if (!(at > now)) continue; const d = out[day(at)] || (out[day(at)] = { games: 0, line: 0, pick: 0, inputs: 0, rejected: 0, technical: 0, picks: 0, none: 0, why: {}, league: {}, made: {}, empty: {} }), ms = (b.markets || []).filter((m) => m && m.line != null && m.line !== "" && isFinite(Number(m.line)));
    const play = (m) => !!m.pick && !/^(NO PLAY|—|-|NaN)$/i.test(String(m.pick).trim()), L = d.league[b.league] || (d.league[b.league] = [0, 0]); d.games++; L[0]++; if (!ms.length) continue; d.line++; if (ms.some(play)) { d.pick++; L[1]++; }
    if (b.fastInputs && b.fastInputs.verified === true) d.inputs++; else if (b.fastInputsRejected) d.rejected++;
    let tech = false; for (const m of ms) { if (play(m)) { d.picks++; continue; } d.none++; const [w, t] = reasonOf(m, b); d.why[w] = (d.why[w] || 0) + 1; tech = tech || t; } if (!ms.some(play)) { const o = d.empty[b.league] || (d.empty[b.league] = {}); for (const m of ms) { const w = reasonOf(m, b)[0]; o[w] = (o[w] || 0) + 1; } }
    if (tech) { d.technical++; const h = new Date(Number(b.capturedAtMs)).toISOString().slice(5, 13) + "h"; d.made[h] = (d.made[h] || 0) + 1; }
  }
  return out;
}
const top = (o, n) => Object.entries(o).sort((a, b) => (b[1][0] || b[1]) - (a[1][0] || a[1])).slice(0, n);
async function run() {
  const store = openStore(), now = Date.now(), days = Math.max(1, Number(process.argv[2]) || 2), user = createRequire(import.meta.url)("./evidence-job.js").engineUser(); if (!user) throw new Error("no engine user in the page");
  const dead = await store.json("learn/" + user + "/tombstones.json"), gone = new Set((Array.isArray(dead) ? dead : []).map(String)), ids = new Set(), rows = [], bad = [];
  for (let i = 0; i < days; i++) for (const k of await store.list("learn/" + user + "/shadow-index/" + day(now + i * DAY) + "/")) { const id = decodeURIComponent(k.split("/").pop().replace(/\.json$/, "")); if (id !== "_backfill" && !gone.has(id)) ids.add(id); }
  const list = [...ids]; let next = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (next < list.length) { const id = list[next++]; try { const b = await store.json("learn/" + user + "/b/" + id); if (b) rows.push(b); } catch (e) { bad.push(String(e && e.message || e)); } } }));
  /* one entry per game: the newest */
  const one = new Map(); for (const b of rows) { const k = String(b.league) + "|" + String(b.eventId || b.eventKey); if (!one.has(k) || one.get(k).capturedAtMs < b.capturedAtMs) one.set(k, b); }
  const sum = summary([...one.values()], now); let games = 0, tech = 0;
  for (const d of Object.keys(sum).sort()) { const x = sum[d]; games += x.line; tech += x.technical;
    console.log(d + " (still to start): " + x.games + " games ready, " + x.line + " with a line, " + x.pick + " with at least one pick; saved inputs usable for " + x.inputs + ", refused for " + x.rejected + ". Markets with a line: " + x.picks + " picks, " + x.none + " without.");
    console.log("  why no pick: " + (top(x.why, 22).map(([w, n]) => n + "x " + w).join(" | ") || "-")); if (x.technical) console.log("  games stopped by a technical reason: " + x.technical + ", made at " + top(x.made, 12).map(([h, n]) => h + " " + n).join(", ")); for (const [l] of top(x.league, 14)) if (x.empty[l] && !x.league[l][1]) console.log("  no pick at all in " + l + " (" + x.league[l][0] + " games): " + top(x.empty[l], 5).map(([w, n]) => n + "x " + w).join(" | ")); console.log("  leagues (games, with a pick): " + top(x.league, 14).map(([l, n]) => l + " " + n.join("/")).join(", ")); }
  const small = [...one.values()].map((b) => BBCompact.compact(b, null, now)), size = (v) => JSON.stringify(v).length, kb = (n) => Math.round(n / 1024) + " kB";
  console.log("Size: " + one.size + " records " + kb(size([...one.values()])) + ", as the phone gets them " + kb(size(small)) + ", without the saved inputs " + kb(size(small.map((b) => Object.assign({}, b, { fastInputs: undefined })))) + ", packed " + kb(zlib.gzipSync(JSON.stringify(small.map((b) => Object.assign({}, b, { fastInputs: undefined })))).length) + ".");
  if (!games) console.log("Nothing is ready."); if (bad.length) console.log("Records that could not be read: " + bad.length + " (" + bad[0] + ")");
  if (tech > 0.1 * games) { console.log("::error::" + tech + " of " + games + " ready games have markets without a pick for a technical reason."); process.exitCode = 1; }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run().catch((e) => { console.log("::error::Report of the ready predictions: " + (e && e.message || e)); process.exitCode = 1; });
