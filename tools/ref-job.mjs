/* Design (owner's yes of 31 December 2026 to decision 7 of the plan): a fourth list, read in silence. It is never shown, it is never a line or a price of a pick, and no pick is changed by it: the three
   bookmakers of locked note #3 stay alone. It only answers one question, written down before the first look: when one of them stands 1.5 points or more away from this list, how often is this list's side
   right, and what does it bring at the bookmaker's real price? Judged at 1,146 lines, in both halves of the time (tools/books-core.mjs).
   One question an hour for the whole list, nothing for a single game. It is the list of the maker's own page, which may close any day: at the first refusal it stops for good (stop.json) and says so.
     bb-ref/v1/days/<day>.json.gz   { v, games: { "<our game>": { t: start (ms), m: { "225" | "223": [when, [line, chance x10000, flags, price 1 x100, price 2 x100]] } } } }
   CF_TOKEN=... CF_ACC=... node tools/ref-job.mjs [--write] */
import path from "path"; import { createRequire } from "module"; import { fileURLToPath } from "url"; import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; const T = createRequire(import.meta.url)("../shared/bb-teams.js");
export const REF = "bb-ref/v1/", STOP = REF + "stop.json", LIST = "https://eu-offering-api.kambicdn.com/offering/v2018/ub/listView/basketball.json?lang=en_GB&market=GB&useCombined=true", REFUSED = [401, 402, 403, 404, 410, 429, 451];
const day = (ms) => new Date(ms).toISOString().slice(0, 10), KIND = { "Total Points - Including Overtime": "225", "Point Spread - Including Overtime": "223" };
/* the games that have not begun, each with its main total and its main handicap, seen from the home side; a closed one, or one with only one price, is left out */
export function readList(js, now) {
  if (!js || !Array.isArray(js.events)) return null; const out = []; for (const x of js.events) {
    const e = x && x.event; if (!e || e.state !== "NOT_STARTED") continue; const t = Date.parse(e.start), h = String(e.homeName || ""), a = String(e.awayName || ""); if (!(t > now) || !h || !a) continue; const m = {};
    for (const b of x.betOffers || []) { const id = KIND[b && b.criterion && b.criterion.englishLabel]; if (!id || m[id] || !(b.tags || []).includes("MAIN_LINE")) continue; const O = (b.outcomes || []).filter((o) => o && o.status === "OPEN" && o.odds > 1000 && Number.isFinite(o.line)), one = O.find((o) => (id === "225" ? o.type === "OT_OVER" : o.participant === h)), two = O.find((o) => (id === "225" ? o.type === "OT_UNDER" : o.participant === a)); if (!one || !two || (id === "225" ? one.line !== two.line : one.line !== -two.line)) continue;
      m[id] = [one.line / 1000, Math.round(1e4 * two.odds / (one.odds + two.odds)), 1, Math.round(one.odds / 10), Math.round(two.odds / 10)]; }
    if (Object.keys(m).length) out.push({ t, h, a, w: /\(w\)|women/i.test(String(e.group || "")), m });
  } return out;
}
const turn = (r) => [0 - r[0], 1e4 - r[1], r[2], r[4], r[3]];
/* our coming games: [game, start (s), home, away, ...] of every competition, as in next.json.gz */
export function place(list, next, days, now) {
  const ours = Object.values((next && next.leagues) || {}).flatMap((L) => (L.games || []).map((g) => ({ id: g[0], t: g[1] * 1000, h: g[2], a: g[3] }))).filter((g) => g.t > now), used = new Set(); let found = 0;
  for (const x of list) { const w = x.w, f = T.findGame(ours.map((g) => (used.has(g.id) ? null : w ? Object.assign({ w: true }, g) : g)), { t: x.t, h: x.h, a: x.a, w }); if (!f || f.how !== "both") continue; used.add(f.g.id); found++;
    const D = days[day(f.g.t)] || (days[day(f.g.t)] = { v: 1, games: {} }), G = D.games[f.g.id] || (D.games[f.g.id] = { m: {} }); G.t = f.g.t; for (const [k, r] of Object.entries(x.m)) G.m[k] = [now, k === "223" && f.swapped ? turn(r) : r]; }
  return found;
}
export async function main(store = openStore(), now = Date.now(), WRITE = process.argv.includes("--write"), say = console.log, ask = (u) => fetch(u, { signal: AbortSignal.timeout(20000), headers: { Accept: "application/json" } })) {
  const halt = await store.json(STOP); if (halt && halt.at) { say("The silent list was refused on " + day(halt.at) + " (" + halt.why + "); it is not asked again."); return "stopped"; }
  let r = null; try { r = await ask(LIST); } catch (e) { say("::warning::The silent list did not answer: " + String(e && e.message || e)); return "silent"; }
  if (REFUSED.includes(r.status)) { if (WRITE) await store.save(STOP, { v: 1, at: now, why: "answer " + r.status }); say("::warning::The silent list refused with " + r.status + ". It is not asked again."); return "refused"; } if (!r.ok) { say("::warning::The silent list answered " + r.status + "."); return "silent"; }
  const list = readList(await r.json().catch(() => null), now); if (!list) { say("::warning::The silent list has another form now; nothing was stored."); return "form"; }
  const next = await store.json(SS_PREFIX + "next.json.gz"), days = {}, D = [...new Set(list.flatMap((x) => [day(x.t), day(x.t - 6 * 36e5), day(x.t + 6 * 36e5)]))]; for (const d of D) days[d] = (await store.json(REF + "days/" + d + ".json.gz")) || { v: 1, games: {} }; const was = JSON.stringify(days), found = place(list, next, days, now);
  if (WRITE && JSON.stringify(days) !== was) for (const d of Object.keys(days)) if (Object.keys(days[d].games).length) await store.save(REF + "days/" + d + ".json.gz", days[d]);
  say("The silent list: " + list.length + " games to come with a main line, " + found + " of them are ours. " + (WRITE ? "Stored." : "Nothing was stored.")); return found;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.log("::error::Silent list: " + String(e && e.message || e)); process.exit(1); });
