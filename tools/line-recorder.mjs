/* Design: Shows what Cloudbet's list of games with lines answers, in a few single reads; stores nothing. SportyBet is never read from here: its lines
   only come through the Worker's own gate (no other addresses, the owner's rule).
   CB_KEY=... node tools/line-recorder.mjs --probe
   CB_KEY=... node tools/line-recorder.mjs --names=ice_hockey   -> every market and period Cloudbet lists for a sport, from a few single games */
import { fileURLToPath } from "url"; import path from "path";

export const CB_BASE = "https://sports-api.cloudbet.com/pub/v2/odds";
/* Cloudbet takes at most 7 markets in one read */
export const CB_MARKETS = ["totals", "handicap", "moneyline", "team_totals", "total_period_first_half", "1st_half_team_total", "quarter_totals"].map((m) => "basketball." + m), CB_REST = ["2nd_half_total", "total_period_second_half"].map((m) => "basketball." + m);
const HOUR = 3600e3, wait = (ms) => new Promise((f) => setTimeout(f, ms));

async function get(url, headers) {
  const t0 = Date.now();
  try { const r = await fetch(url, { headers, signal: AbortSignal.timeout(40000) }), text = await r.text(); let js = null; try { js = JSON.parse(text); } catch (_e) { js = null; } return { status: r.status, text, js, ms: Date.now() - t0 }; }
  catch (e) { return { status: 0, text: String(e && e.message || e), js: null, ms: Date.now() - t0 }; }
}
export const cbPath = (from, to, more, markets) => "/events?sport=basketball&from=" + Math.floor(from / 1000) + "&to=" + Math.floor(to / 1000) + (more || "") + (markets || CB_MARKETS).map((m) => "&markets=" + m).join("");

async function probe() {
  const now = Date.now(), key = String(process.env.CB_KEY || "").trim(), say = (name, r, more) => console.log(name + ": HTTP " + r.status + ", " + Math.round(r.text.length / 1024) + " kB, " + r.ms + " ms" + (more ? ", " + more : "") + (r.status === 200 && r.js ? "" : " | " + r.text.slice(0, 300).replace(/\s+/g, " ")));
  if (!key) { console.log("Cloudbet: no key"); return; }
  const H = { "X-API-Key": key, accept: "application/json" };
  const look = (name, r) => {
    const js = r.js || {}, ev = Array.isArray(js.competitions) ? js.competitions.flatMap((c) => (c && c.events) || []) : js.events || [], real = ev.filter((e) => e && e.type === "EVENT_TYPE_EVENT"), lines = real.filter((e) => e.markets && Object.keys(e.markets).length);
    let on = 0, off = 0, first = null; const keys = {};
    for (const e of lines) for (const [k, m] of Object.entries(e.markets)) { keys[k] = (keys[k] || 0) + 1; for (const [s, x] of Object.entries(m.submarkets || {})) for (const sel of x.selections || []) { if (sel.status === "SELECTION_ENABLED" && Number(sel.price) > 1) on++; else off++; if (!first && k === "basketball.totals") first = s + " " + JSON.stringify((x.selections || []).slice(0, 4)); } }
    const starts = real.map((e) => Date.parse(e.cutoffTime || e.startTime)).filter((x) => x > 0).sort((a, b) => a - b);
    say(name, r, real.length + " games, " + lines.length + " with lines, selections with price " + on + ", without " + off + (starts.length ? ", first " + new Date(starts[0]).toISOString() + " last " + new Date(starts[starts.length - 1]).toISOString() : ""));
    if (r.status === 200) console.log("   top " + Object.keys(js).join(",") + " | markets " + JSON.stringify(keys) + " | " + (first || "no total") + (real[0] ? " | game keys " + Object.keys(real[0]).join(",") + " | statuses " + JSON.stringify(real.reduce((a, e) => { a[e.status] = (a[e.status] || 0) + 1; return a; }, {})) : ""));
  };
  const day = await get(CB_BASE + cbPath(now, now + 24 * HOUR), H);
  look("Cloudbet 24 h", day);
  const rest = await get(CB_BASE + cbPath(now, now + 24 * HOUR, "", CB_REST), H); look("Cloudbet 24 h, second half", rest);
  const seen = {}, games = [day, rest].flatMap((r) => ((r.js && r.js.competitions) || []).flatMap((c) => (c.events || []).map((e) => Object.assign({ c: c.key }, e))));
  for (const e of games) for (const [k, m] of Object.entries(e.markets || {})) for (const [sub, x] of Object.entries(m.submarkets || {})) { const n = k + " | " + sub.replace(/team=[^&]*/, "team=T"), o = seen[n] = seen[n] || { games: 0, first: [] }; o.games++; if (o.first.length < 3) o.first.push((x.selections || []).slice(0, 2).map((y) => y.outcome + " " + y.params + " " + y.price + " " + y.probability).join(" / ")); }
  for (const k of Object.keys(seen).sort()) console.log("SUBMARKET " + k + " " + JSON.stringify(seen[k]));
  const both = games.filter((e) => e.markets && e.markets["basketball.2nd_half_total"] && e.markets["basketball.total_period_second_half"])[0], one = games.filter((e) => e.markets && e.markets["basketball.2nd_half_total"])[0];
  for (const [name, e] of [["H2BOTH", both], ["H2", one]]) if (e) { const text = JSON.stringify(e, (k, v) => (["marketUrl", "minStake", "maxStake", "side", "nationality", "researchId"].includes(k) ? undefined : v)); for (let i = 0; i < text.length && i < 24000; i += 3000) console.log("SAMPLE " + name + " " + i / 3000 + " " + text.slice(i, i + 3000)); }
}
/* the markets and periods of a sport, from the full page of a few single games of different leagues */
async function names(sport) {
  const key = String(process.env.CB_KEY || "").trim(); if (!key) { console.log("Cloudbet: no key"); return; }
  const H = { "X-API-Key": key, accept: "application/json" }, now = Date.now(), days = [0, 1, 2, 3, 4, 5].map((d) => new Date(now + d * 24 * HOUR).toISOString().slice(0, 10)), games = [], comps = {};
  for (const d of days) {
    const r = await get(CB_BASE + "/fixtures?sport=" + sport + "&date=" + d, H), list = (r.js && r.js.competitions) || []; let n = 0;
    for (const c of list) for (const e of c.events || []) { if (!e.home || !e.away || Date.parse(e.cutoffTime || e.startTime) < now) continue; n++; comps[c.key] = (comps[c.key] || 0) + 1; games.push({ id: e.id, c: c.key, t: Date.parse(e.cutoffTime || e.startTime) }); }
    console.log(sport + " " + d + ": HTTP " + r.status + ", " + Math.round(r.text.length / 1024) + " kB, " + n + " games" + (r.status === 200 ? "" : " | " + r.text.slice(0, 200)));
  }
  console.log("COMPETITIONS " + JSON.stringify(comps));
  const pick = [], seenC = {}; for (const g of games.sort((a, b) => a.t - b.t)) if ((seenC[g.c] = (seenC[g.c] || 0) + 1) <= 2 && pick.length < 16) pick.push(g);
  const seen = {};
  for (const g of pick) {
    await wait(400); const r = await get(CB_BASE + "/events/" + g.id, H), e = r.js; if (!e || !e.markets) { console.log("game of " + g.c + ": HTTP " + r.status); continue; }
    console.log("GAME " + g.c + " " + new Date(g.t).toISOString().slice(0, 16) + ", " + Object.keys(e.markets).length + " markets, " + Math.round(r.text.length / 1024) + " kB");
    for (const [k, m] of Object.entries(e.markets)) for (const [sub, x] of Object.entries(m.submarkets || {})) {
      const n = k + " | " + sub.replace(/team=[^&]*/, "team=T"), o = seen[n] = seen[n] || { games: 0, on: 0, off: 0, first: [] }; o.games++;
      for (const y of x.selections || []) { if (y.status === "SELECTION_ENABLED" && Number(y.price) > 1) o.on++; else o.off++; }
      if (o.first.length < 2) o.first.push((x.selections || []).slice(0, 4).map((y) => y.outcome + " " + y.params + " " + y.price + " " + y.probability).join(" / "));
    }
  }
  for (const k of Object.keys(seen).sort()) console.log("SUBMARKET " + k + " " + JSON.stringify(seen[k]));
  const main = [...new Set(Object.keys(seen).map((k) => k.split(" | ")[0]))].slice(0, 7), r = await get(CB_BASE + "/events?sport=" + sport + "&from=" + Math.floor(now / 1000) + "&to=" + Math.floor((now + 24 * HOUR) / 1000) + main.map((m) => "&markets=" + m).join(""), H);
  const ev = ((r.js && r.js.competitions) || []).flatMap((c) => c.events || []); console.log("LIST of 24 h with " + main.length + " markets: HTTP " + r.status + ", " + Math.round(r.text.length / 1024) + " kB, " + ev.length + " games, " + ev.filter((e) => e.markets && Object.keys(e.markets).length).length + " with lines" + (r.status === 200 ? "" : " | " + r.text.slice(0, 300)));
}
const NAMES = (process.argv.find((a) => a.startsWith("--names=")) || "").slice(8);
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && NAMES) (async () => { for (const s of NAMES.split(",")) await names(s.trim()); })().catch((e) => { console.log("::error::Line recorder: " + (e && e.message || e)); process.exit(1); });
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes("--probe")) probe().catch((e) => { console.log("::error::Line recorder: " + (e && e.message || e)); process.exit(1); });
