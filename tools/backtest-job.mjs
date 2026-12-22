/* Design: Backtest on past seasons, first half: the past seasons are read and stored (tools/season-store.mjs). It asks the source directly and talks to
   the storage directly, so it uses none of the Worker's daily requests.
   CF_TOKEN=... CF_ACC=... node tools/backtest-job.mjs --fill [--write] [--max=<competitions>] */
import fs from "fs";
import { openStore } from "./r2-store.mjs"; import { SS_PREFIX, SINCE, source, fill } from "./season-store.mjs"; import { bbsBlocked } from "../worker/bb-snapshot.js";
const arg = (n, none) => { const a = process.argv.find((x) => x.startsWith("--" + n + "=")); return a ? a.slice(n.length + 3) : none; }, WRITE = process.argv.includes("--write");

/* the app's own league list: competition -> its league names and the seasons written there; the college leagues have another source in the app */
export function appLeagues(html) {
  const a = html.indexOf("const SR_LEAGUES = {"), b = html.indexOf("\n};", a), text = html.slice(a, b), out = new Map(), add = (ut, key, sids) => { const x = out.get(ut) || { keys: [], sids: [] }; x.keys.push(key); x.sids.push(...sids); out.set(ut, x); };
  for (const m of text.matchAll(/\n([a-z0-9_]+): \{\s*ut: \[([^\]]*)\],\s*sids: \[([^\]]*)\]/g)) for (const ut of m[2].split(",").map(Number).filter(Boolean)) add(ut, m[1], m[3].split(",").map(Number).filter(Boolean));
  if (out.size < 200) throw new Error("the app's league list was not found"); add(648, "ncaa", []); add(21384, "ncaaw", []); return out;
}
/* every competition played on one day, with its running season */
async function onDay(ask, day, into) {
  const d = await ask("sport_matches/2/" + day + "/1"); let n = 0;
  for (const c of (d && d.data && d.data.sport && d.data.sport.realcategories) || []) for (const t of c.tournaments || []) {
    if (bbsBlocked(c.name, t.name)) continue; const ut = Number(t._utid), m = (t.matches || [])[0], sid = t.seasonid != null ? t.seasonid : m && m._seasonid; if (!ut || !sid) continue; n++;
    const x = into.get(ut) || { keys: [], sids: [] }; x.country = x.country || String(c.name || ""); x.title = x.title || String(t.name || ""); if (!x.sids.includes(Number(sid))) x.sids.push(Number(sid)); into.set(ut, x);
  }
  return n;
}
async function runFill() {
  const now = Date.now(), store = openStore(), src = source(), index = (await store.json(SS_PREFIX + "index.json")) || { v: 1, at: 0, leagues: {} }, all = appLeagues(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"));
  /* the day lists name the running season of every competition; the first time half a year is looked at, later only the days since the last run */
  const back = index.at ? Math.min(180, Math.ceil((now - index.at) / 864e5) + 1) : 180, days = []; for (let d = 1; d <= back; d += back > 14 ? (d % 7 < 3 ? 1 : 3) : 1) days.push(new Date(now - d * 864e5).toISOString().slice(0, 10));
  for (let i = 0; i < days.length; i += 3) await Promise.all(days.slice(i, i + 3).map((d) => onDay(src.ask, d, all)));
  console.log("Competitions: " + all.size + " (" + days.length + " day lists read); stored so far: " + Object.keys(index.leagues).length);
  const max = Number(arg("max", 0)) || 1e9, order = [...all].sort((x, y) => (index.leagues[x[0]] ? 1 : 0) - (index.leagues[y[0]] ? 1 : 0) || x[0] - y[0]).filter(([ut, x]) => { const n = index.leagues[ut]; return !n || !n.older || x.sids.some((s) => !(n.seasons[s] && n.seasons[s].done)) || Object.values(n.seasons).some((s) => !s.done); }).slice(0, max);
  let filled = 0, empty = 0, games = 0, stop = null; const late = now + (Number(arg("minutes", 40)) || 40) * 60e3, queue = order.slice();
  const work = async () => {
    while (queue.length && !stop && Date.now() < late) {
      const [ut, x] = queue.shift(), key = SS_PREFIX + "ut/" + ut + ".json.gz";
      try {
        const r = await fill(src.ask, ut, x.sids, index.leagues[ut], index.leagues[ut] ? await store.json(key) : null, now); if (!r) { empty++; continue; }
        r.note.keys = x.keys; r.note.country = x.country || (index.leagues[ut] && index.leagues[ut].country) || ""; r.file.country = r.note.country; r.file.keys = x.keys;
        if (WRITE) await store.save(key, r.file); index.leagues[ut] = r.note; filled++; games += r.file.games.length;
        if (WRITE && filled % 20 === 0) await store.save(SS_PREFIX + "index.json", index);
      } catch (e) { stop = String(e && e.message || e); }
    }
  };
  await Promise.all([work(), work(), work()]); index.at = now; if (WRITE && !stop) await store.save(SS_PREFIX + "index.json", index); else if (WRITE) await store.save(SS_PREFIX + "index.json", Object.assign(index, { at: 0 }));
  const L = Object.values(index.leagues), S = L.flatMap((l) => Object.values(l.seasons)), left = queue.length;
  console.log("Asked the source " + src.count.asked + " times (" + (src.count.bytes / 1e6).toFixed(0) + " MB), no answer " + src.count.failed + ", refused " + src.count.refused + ". " + (WRITE ? "Stored " : "Would store ") + filled + " competitions with " + games + " games, " + empty + " without a finished game, " + left + " left for the next run.");
  console.log("Now stored: " + L.length + " competitions, " + S.length + " seasons (" + S.filter((s) => s.done).length + " finished), " + L.reduce((a, l) => a + l.games, 0) + " games since " + new Date(SINCE * 1000).toISOString().slice(0, 10) + ".");
  for (const [ut, l] of Object.entries(index.leagues).sort((x, y) => y[1].games - x[1].games).slice(0, 40)) console.log("  " + l.games + " games: " + (l.country ? l.country + ", " : "") + l.name + " (" + ut + "), " + Object.values(l.seasons).map((s) => (/(\d\d(\d\d)?([/-]\d\d(\d\d)?)?)\s*$/.exec(s.name) || [])[1] + ":" + s.games + "/" + s.listed).join(" "));
  if (stop) { console.log("::error::" + stop); process.exit(1); }
}
if (process.argv.includes("--fill")) runFill().catch((e) => { console.log("::error::Backtest: " + (e && e.stack || e)); process.exit(1); });
