/* Design: What lies ready for today and tomorrow. The background predictor is only worth something when its predictions wait in the app before the owner opens
   it, so after every run this counts them in the storage: games, games with a line, games with a pick, games whose saved inputs may be used again, and why the
   other markets have no pick. A technical reason (stats not read, not stored, not checked) in more than a tenth of the games ends as an error, because then the
   predictor works and nobody gets anything from it. Only totals are printed: no team, no line and no pick.
     CF_TOKEN=... CF_ACC=... node tools/slate-report.mjs [days, 2] */
import { fileURLToPath } from "url"; import path from "path"; import { createRequire } from "module"; import { openStore } from "./r2-store.mjs"; import { engineUser, newest, readSlate } from "./ready-job.mjs";
const { technical } = createRequire(import.meta.url)("../shared/bb-compact.js"), day = (ms) => new Date(ms).toISOString().slice(0, 10);

/* how many there were instead of ten, for the whole game, the halves and the quarters: " (FT 9, half 9, quarter 7)" */
const few = (t) => { const n = {}; for (const x of t.matchAll(/(FT|1H|2H|Q\d)(?:Scored|Allowed) \((\d+)\/10\)/g)) { const k = x[1] === "FT" ? "FT" : /H/.test(x[1]) ? "half" : "quarter"; n[k] = Math.min(n[k] === undefined ? 10 : n[k], Number(x[2])); } const l = ["FT", "half", "quarter"].filter((k) => n[k] !== undefined).map((k) => k + " " + n[k]); return l.length ? " (" + l.join(", ") + ")" : ""; };
/* the reason of a no-play in a few general words, and whether it is a technical one */
export function reasonOf(m, b) {
  let t = String((m && (m.reason || m.noPlayReason)) || "").replace(/^NO PLAY\s*[—-]+\s*/i, "").trim(); if (!t) return ["no reason saved", false]; for (const n of [b && b.homeTeam, b && b.awayTeam]) if (n) t = t.split(String(n)).join("TEAM");
  if (/VERIFIED L5/i.test(t)) { const s = /store read-back/i.test(t) ? "not stored" : /season (window|identity)/i.test(t) ? "season not sure" : /game IDs|record missing|state missing/i.test(t) ? "games not checked" : /period format/i.test(t) ? "periods unknown" : /stale|previous fetch|different fixture|does not match|belongs to/i.test(t) ? "from another game" : /\/10\)/.test(t) ? "fewer than ten" + few(t) : /mixed competition/i.test(t) ? "from several competitions" : /competition identity/i.test(t) ? "competition not sure" : /duplicate/i.test(t) ? "one game twice" : "other"; return ["last five games: " + s, technical(t)]; }
  const g = t.replace(/[-+−]?\d+([.,]\d+)?%?/g, "#").replace(/\s+/g, " ").trim().slice(0, 100); return [g || "other", technical(t)];
}
/* how many markets with a line have a price of their own bookmaker, and for how many of the others another bookmaker lists the same line (shadow): counts only */
export function priceCount(rows, now) {
  const c = { lines: 0, own: 0, extra: 0, tried: 0, book: {}, why: {}, market: {} };
  for (const b of rows) { if (!(Number(b.eventDateMs) > now)) continue; for (const m of b.markets || []) { if (!m || m.line == null || m.line === "" || !isFinite(Number(m.line))) continue; const x = m.shadowPrice, k = String(m.marketKey || "?"), M = c.market[k] || (c.market[k] = [0, 0, 0]); c.lines++; M[0]++; if (Number(m.paid) > 1) { c.own++; M[1]++; continue; } if (!x) continue; c.tried++; if (x.status === "PRICED" && Number(x.price) > 1) { c.extra++; M[2]++; c.book[x.book] = (c.book[x.book] || 0) + 1; } else c.why[x.reason] = (c.why[x.reason] || 0) + 1; } }
  return c;
}
/* what stops the markets of the coming games: one count for each gate, how many the pause alone stops, and the same for each market (only totals) */
export function gates(rows, now) {
  const o = { n: 0, play: 0, paused: 0, pauseOnly: 0, by: {}, market: {} };
  for (const b of rows) { if (!(Number(b.eventDateMs) > now)) continue; for (const m of b.markets || []) {
    if (!m) continue; const t = String(m.reason || m.noPlayReason || ""), play = !!m.pick && !/^(NO PLAY|—|-|NaN)$/i.test(String(m.pick).trim()), M = o.market[m.marketKey] || (o.market[m.marketKey] = { n: 0, line: 0, play: 0, pauseOnly: 0 }); o.n++; M.n++; if (m.line != null && m.line !== "" && isFinite(Number(m.line))) M.line++;
    if (play) { o.play++; M.play++; continue; } const p = /auto-paused/i.test(t) || /is on hold/i.test(t), rest = t.replace(/\s*Also auto-paused:[\s\S]*$/i, "").trim(), own = p && (!rest || /^auto-paused/i.test(rest)); if (p) o.paused++; if (own) { o.pauseOnly++; M.pauseOnly++; }
    const w = own ? "pause alone" : /H2H/i.test(rest) ? "meetings" : /RECENT FORM|FORM_FAIL/i.test(rest) ? "last five games" : /pays too little/i.test(rest) ? "price" : /edge/i.test(rest) ? "edge" : /None of the three|no line/i.test(rest) ? "no bookmaker line" : rest ? "other" : "no reason said"; o.by[w] = (o.by[w] || 0) + 1; } }
  return o;
}
/* how many of the coming games were made while a new part was on, and the picks with the honest chance: how many, what they say on average and what the old chance said (only totals) */
export function switched(rows, now) {
  const o = { games: 0, on: {}, picks: 0, honest: 0, said: 0, old: 0, newest: 0 }; for (const b of rows) { if (!(Number(b.eventDateMs) > now)) continue; const seen = new Set(); o.games++;
    for (const m of b.markets || []) { const f = (m && m.features) || {}; try { for (const [k, v] of Object.entries((typeof f.bbSwitches === "string" ? JSON.parse(f.bbSwitches) : f.bbSwitches || {}).on || {})) if (v === "on") seen.add(k); } catch (_e) { /* no stamp */ }
      if (!m || !m.pick || /^(NO PLAY|—|-|NaN)$/i.test(String(m.pick).trim())) continue; o.picks++; const a = Number(f.bbCentre), c = Number(f.bbEvOldWin); if (f.bbCentreOn === true && a > 0) { o.honest++; o.said += a; o.old += c > 0 ? c : a; } }
    if (seen.size) o.newest = Math.max(o.newest, Number(b.capturedAtMs) || 0); for (const k of seen) o.on[k] = (o.on[k] || 0) + 1; }
  if (o.honest) { o.said /= o.honest; o.old /= o.honest; } return o;
}
export function summary(rows, now) {
  const out = {}; for (const b of rows) {
    const at = Number(b.eventDateMs); if (!(at > now)) continue; const d = out[day(at)] || (out[day(at)] = { games: 0, line: 0, pick: 0, inputs: 0, rejected: 0, technical: 0, picks: 0, none: 0, why: {}, league: {}, made: {}, empty: {} }), ms = (b.markets || []).filter((m) => m && m.line != null && m.line !== "" && isFinite(Number(m.line)));
    const play = (m) => !!m.pick && !/^(NO PLAY|—|-|NaN)$/i.test(String(m.pick).trim()), L = d.league[b.league] || (d.league[b.league] = [0, 0]); d.games++; L[0]++; if (!ms.length) continue; d.line++; if (ms.some(play)) { d.pick++; L[1]++; }
    if (b.fastInputs && b.fastInputs.verified === true) d.inputs++; else if (b.fastInputsRejected) d.rejected++;
    let tech = false; for (const m of ms) { if (play(m)) { d.picks++; continue; } d.none++; const [w, t] = reasonOf(m, b); d.why[w] = (d.why[w] || 0) + 1; tech = tech || t; } if (!ms.some(play)) { const o = d.empty[b.league] || (d.empty[b.league] = {}); for (const m of ms) { const w = reasonOf(m, b)[0]; o[w] = (o[w] || 0) + 1; } }
    if (tech) { d.technical++; const cap = new Date(Number(b.capturedAtMs) || String(b.capturedAt || "")).getTime(), h = cap > 0 ? new Date(cap).toISOString().slice(5, 13) + "h" : "unknown"; d.made[h] = (d.made[h] || 0) + 1; }
  }
  return out;
}
const top = (o, n) => Object.entries(o).sort((a, b) => (b[1][0] || b[1]) - (a[1][0] || a[1])).slice(0, n);
async function run() {
  const store = openStore(), now = Date.now(), days = Math.max(1, Number(process.argv[2]) || 2), user = engineUser(); if (!user) throw new Error("no engine user in the page");
  const { rows, bad } = await readSlate(store, user, now, days), games1 = newest(rows, now);
  const G = gates(games1, now); console.log("Gates of the coming games: " + G.n + " markets, " + G.play + " picks; stopped by " + top(G.by, 12).map(([k, n]) => k + " " + n).join(", ") + ". On hold " + G.paused + ", of these stopped by the pause alone " + G.pauseOnly + ".\n  by market (all, with a line, picks, pause alone): " + Object.entries(G.market).map(([k, x]) => k + " " + [x.n, x.line, x.play, x.pauseOnly].join("/")).join(", "));
  { const s = switched(games1, now), pc = (v) => (100 * v).toFixed(1) + "%"; console.log("New parts that are on: " + (Object.entries(s.on).map(([k, n]) => k + " in " + n + " of " + s.games + " games").join(", ") || "in none of " + s.games + " games") + "; " + s.honest + " of " + s.picks + " picks carry the honest chance" + (s.honest ? ", on average " + pc(s.said) + " where the old one said " + pc(s.old) : "") + (s.newest ? "; last made " + new Date(s.newest).toISOString() : "") + "."); }
  const sum = summary(games1, now); let games = 0, tech = 0;
  for (const d of Object.keys(sum).sort()) { const x = sum[d]; games += x.line; tech += x.technical;
    console.log(d + " (still to start): " + x.games + " games ready, " + x.line + " with a line, " + x.pick + " with at least one pick; saved inputs usable for " + x.inputs + ", refused for " + x.rejected + ". Markets with a line: " + x.picks + " picks, " + x.none + " without.");
    console.log("  why no pick: " + (top(x.why, 22).map(([w, n]) => n + "x " + w).join(" | ") || "NaN")); if (x.technical) console.log("  games stopped by a technical reason: " + x.technical + ", made at " + top(x.made, 12).map(([h, n]) => h + " " + n).join(", ")); for (const [l] of top(x.league, 14)) if (x.empty[l] && !x.league[l][1]) console.log("  no pick at all in " + l + " (" + x.league[l][0] + " games): " + top(x.empty[l], 5).map(([w, n]) => n + "x " + w).join(" | ")); console.log("  leagues (games, with a pick): " + top(x.league, 14).map(([l, n]) => l + " " + n.join("/")).join(", ")); }
  { const c = priceCount(games1, now), t = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + " " + n).join(", ") || "none"; console.log("Prices (shadow): " + c.lines + " lines, " + c.own + " with a price of their own bookmaker; of " + c.tried + " looked up at the others " + c.extra + " have the same line (" + t(c.book) + "); not found: " + t(c.why) + ". Market (lines/own/other): " + Object.entries(c.market).map(([k, v]) => k + " " + v.join("/")).join(", ")); }
  if (!games) console.log("Nothing is ready."); if (bad.length) console.log("Records that could not be read: " + bad.length + " (" + bad[0] + ")");
  if (tech > 0.1 * games) { console.log("::error::" + tech + " of " + games + " ready games have markets without a pick for a technical reason."); process.exitCode = 1; }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run().catch((e) => { console.log("::error::Report of the ready predictions: " + (e && e.message || e)); process.exitCode = 1; });
