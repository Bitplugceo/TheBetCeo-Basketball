/* Design: Line recorder. Reads both bookmakers' basketball lines from a GitHub machine, because SportyBet refuses the Worker's shared address for
   hours at a time and Cloudbet's day list has no lines. It uses none of the Worker's daily requests.
   node tools/line-recorder.mjs --probe   -> a few single reads, shows what each bookmaker answers, stores nothing */
import { fileURLToPath } from "url"; import path from "path";
import { bbsListPath } from "../worker/bb-snapshot.js";

export const SB_BASE = "https://www.sportybet.com/api/ng/factsCenter/", CB_BASE = "https://sports-api.cloudbet.com/pub/v2/odds";
export const SB_HEADERS = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36", Accept: "application/json", Referer: "https://www.sportybet.com/ng/", clientid: "web", operid: "2", platform: "web" };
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
  for (const page of [1, 2, 3]) {
    const r = await get(SB_BASE + bbsListPath(page, 100), SB_HEADERS), d = r.js && r.js.data, tours = (d && d.tournaments) || (Array.isArray(d) ? d : []), ev = tours.flatMap((t) => t.events || []);
    say("SportyBet page " + page, r, "code " + (r.js && r.js.bizCode) + " " + String((r.js && r.js.message) || "").slice(0, 80) + ", " + ev.length + " games of " + (d && d.totalNum));
    if (!ev.length) break;
    await wait(4000);
  }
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
  look("Cloudbet 24 h", await get(CB_BASE + cbPath(now, now + 24 * HOUR), H)); await wait(1500);
  look("Cloudbet 24 h, live=false", await get(CB_BASE + cbPath(now, now + 24 * HOUR, "&live=false"), H)); await wait(1500);
  look("Cloudbet 24 h, live=false, limit 1000", await get(CB_BASE + cbPath(now, now + 24 * HOUR, "&live=false&limit=1000"), H)); await wait(1500);
  look("Cloudbet 24 to 72 h", await get(CB_BASE + cbPath(now + 24 * HOUR, now + 72 * HOUR), H)); await wait(1500);
  look("Cloudbet 24 h, the two second-half markets", await get(CB_BASE + cbPath(now, now + 24 * HOUR, "", CB_REST), H)); await wait(1500);
  look("Cloudbet NBA with markets", await get(CB_BASE + "/competitions/basketball-usa-nba?" + CB_MARKETS.map((m) => "markets=" + m).join("&"), H));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && process.argv.includes("--probe")) probe().catch((e) => { console.log("::error::Line recorder: " + (e && e.message || e)); process.exit(1); });
