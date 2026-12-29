/* Design: Every hour: 1. learn the full name and the real numbers of every team and game Cloudbet lists, 2. fetch the final score of every finished game a saved prediction
   still waits for, whatever number it was saved under. It asks ESPN, Sportradar and the storage directly, so it uses none of the Worker's daily requests, and never SportyBet.
   The logs are public: only names of games and totals are printed, never a pick.
   CF_TOKEN=... CF_ACC=... node tools/games-job.mjs [--write] [--older=<minutes>] (with --older it does nothing when the last run is younger) */
import fs from "fs"; import { createRequire } from "module"; import { openStore } from "./r2-store.mjs"; import { source } from "./season-store.mjs"; import { appLeagues } from "./backtest-job.mjs";
import * as G from "./games-core.mjs"; const require = createRequire(import.meta.url), J = require("./evidence-job.js");
const WRITE = process.argv.includes("--write"), STATE = "bb-names/v1/state.json.gz", PUBLIC = "bb-names/v1/names.json", ESPN = process.env.ESPN_BASE || "https://site.api.espn.com/apis/site/v2/sports/basketball/", MAX_BYTES = 524288;
const now = Date.now(), store = openStore(), user = J.engineUser(), src = source(), t0 = Date.now(), stamp = (t) => new Date(t).toISOString().slice(5, 16), pool = async (list, n, fn) => { const q = [...list]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await fn(q.shift()); })); };
/* LOCKED NOTE #2314: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const espn = async (path) => { for (let i = 0; i < 3; i++) { const r = await fetch(ESPN + path, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(30000) }).catch(() => null); if (r && r.ok) { const j = await r.json().catch(() => null); if (j) return j; } if (r && r.status === 404) return null; await new Promise((f) => setTimeout(f, 1500 * (i + 1))); } return null; };
/* LOCKED NOTE #209: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const state = Object.assign(G.emptyState(), await store.json(STATE)), lists = { cb: new Map(), sr: new Map(), es: new Map() }, have = { sr: new Set(), es: new Set() };
const older = Number((process.argv.find((a) => a.startsWith("--older=")) || "").slice(8)) || 0; if (older && now - state.at < older * 60e3) { console.log("The last run was " + Math.round((now - state.at) / 60e3) + " minutes ago; nothing to do."); process.exit(0); }

/* 1. the saved records that still wait: the first time from the learner's own file, later only the records written since the last run */
const files = (await store.list("learn/" + user + "/b/", true)).map((o) => ({ id: o.key.split("/b/")[1], key: o.key, at: o.at })), exist = new Set(files.map((f) => f.id)); let since = state.recsAt;
if (!since) { const base = await store.json("evidence/v1/" + user + "/base.json.gz"); for (const [id, b] of Object.entries((base && base.batches) || {})) { const r = G.openRow(b, now); if (r) state.recs[id] = r; } since = Number(base && base.savedAt) || 0; }
const fresh = files.filter((f) => f.at >= since - 10 * 60e3 || (state.recs[f.id] && f.at >= since - 60 * 60e3)); let unread = 0;
await pool(fresh, 8, async (f) => { const b = await store.json(f.key).catch(() => null); if (!b) { unread++; return; } const r = G.openRow(b, now); if (r) state.recs[f.id] = r; else delete state.recs[f.id]; });
for (const id of Object.keys(state.recs)) if (!exist.has(id) || !(state.recs[id][2] > now - G.KEEP_GAMES_MS) || state.recs[id][5] <= now - G.RECHECK_MS) delete state.recs[id];
if (!unread) state.recsAt = now;
const done = new Map((await store.list("learn/" + user + "/settle/", true)).map((o) => [o.key.split("/settle/")[1], o.at])), all = G.waiting(state.recs, now), first = all.filter((g) => !done.has(g.id));
/* LOCKED NOTE #1459: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* a source can correct a final score: games of the last 72 hours are asked for again every 12 hours, and their file is written only when the score is another one */
state.final = state.final || {}; for (const id of Object.keys(state.final)) if (!(state.final[id][3] > now - G.KEEP_GAMES_MS)) delete state.final[id];
const again = [...G.again(state.recs, state, now), ...all.filter((g) => done.has(g.id) && now - done.get(g.id) < G.RECHECK_MS && now - Math.max(done.get(g.id), (state.final[g.id] || [])[2] || 0) >= G.RECHECK_GAP_MS).map((g) => ({ ...g, again: true }))], ask = [...first, ...again];
console.log("Saved records " + files.length + ", read now " + fresh.length + (unread ? " (" + unread + " unread)" : "") + ", still open " + Object.values(state.recs).filter((r) => !r[5]).length + ". Finished games without a result " + all.length + ", of these with a result file already waiting for the app " + (all.length - first.length) + ". Looked at again for a corrected score: " + again.length + ".");

/* 2. the lists: Cloudbet's own answers in the storage, the day lists of Sportradar and ESPN */
for (let d = -1; d <= 2; d++) G.cloudbetGames(await store.json("cloudbet/v1/fx/" + G.dayOf(now + d * G.DAY) + ".json").catch(() => null), lists.cb);
const pieces = (await store.list("bb-lines/v1/raw/")).filter((k) => /\/cb-\d+\.json$/.test(k)).slice(-40); await pool(pieces, 8, async (k) => { const p = await store.json(k).catch(() => null); if (p && p.raw) { const m = G.cloudbetGames(p.raw); for (const [id, e] of m) if (!lists.cb.has(id)) lists.cb.set(id, e); } });
const srDay = async (d) => { if (have.sr.has(d)) return; have.sr.add(d); const j = await src.ask("sport_matches/2/" + d + "/1"); if (j) G.sportradarGames(j, lists.sr); };
const esDay = async (slug, d) => { const k = slug + d; if (have.es.has(k)) return; have.es.add(k); const j = await espn(slug + "/scoreboard?dates=" + d.replace(/-/g, "") + (/college/.test(slug) ? "&groups=50" : "") + "&limit=500"); if (j) G.espnGames(j, slug, lists.es); };
const times = [...lists.cb.values()].map((e) => e.t), days = new Set(times.flatMap((t) => [G.dayOf(t - 3 * G.HOUR), G.dayOf(t + 3 * G.HOUR)])), usDays = new Set(times.flatMap(G.espnDays)), slugs = [...new Set(Object.values(G.ESPN_SLUGS))];
await pool(days, 3, srDay); await pool([...usDays].flatMap((d) => slugs.map((s) => [s, d])), 4, ([s, d]) => esDay(s, d));
const L = G.learn(state, lists, now), names = Object.values(state.teams);
console.log("Cloudbet games " + L.games + " in " + Object.keys(state.comps).length + " competitions: number at Sportradar for " + L.sr + ", at ESPN for " + L.espn + ", none yet for " + L.open.length + ". Names known for " + names.filter((x) => x.c >= 2).length + " teams (" + names.filter((x) => x.c < 2).length + " seen once).");
const by = new Map(); for (const e of L.open) by.set(e.c, [...(by.get(e.c) || []), e]); for (const [c, l] of [...by].sort((x, y) => y[1].length - x[1].length).slice(0, 25)) console.log("  no number: " + c.replace("basketball-", "") + " " + l.length + " (" + l.slice(0, 2).map((e) => e.h + " - " + e.a + " " + stamp(e.t)).join(", ") + ")");

/* 3. the final scores */
const leagues = appLeagues(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8")), uts = new Map(); for (const [ut, x] of leagues) for (const k of x.keys) uts.set(k, [...(uts.get(k) || []), ut]);
/* a game whose number is not known, or a league with a source of its own, is looked up in the day lists by its names */
const search = ask.filter((g) => !/^\d+$/.test(g.id) || G.sourceOf(g.league) === "own"); await pool(new Set(search.flatMap((g) => [G.dayOf(g.t - 3 * G.HOUR), G.dayOf(g.t + 3 * G.HOUR)])), 3, srDay); await pool(search.filter((g) => G.ESPN_SLUGS[g.league]).flatMap((g) => G.espnDays(g.t).map((d) => [G.ESPN_SLUGS[g.league], d])), 4, ([s, d]) => esDay(s, d));
const n = { corrected: 0, stored: 0, off: 0, noPeriods: 0, season: 0 }, left = [], seasons = new Map();
/* the season list, page by page, until the game is found; every page is read once, one game after the other */
let turn = Promise.resolve(); const inSeason = (m) => (turn = turn.then(() => seasonGame(m), () => seasonGame(m)));
const seasonGame = async (m) => {
  const sid = G.seasonOf(m); if (!sid) return null; const s = seasons.get(sid) || { rows: [], next: 1, pages: 1 }; seasons.set(sid, s);
  for (;;) { const hit = G.withSeason(m, s.rows); if (hit) return hit; if (s.next > Math.min(12, s.pages)) return null; const p = s.next++, d = await src.ask("stats_season_fixtures2/" + sid + (p > 1 ? "/" + p : "")); if (!d || !d.data) return null; s.pages = Number(d._pages) || 1; const l = d.data.matches; s.rows.push(...(Array.isArray(l) ? l : Object.values(l || {}))); }
};
await pool(ask, 4, async (g) => {
  let why = "no number found", hit = null, wait = false; const tried = new Set();
  const attempt = async () => {
    for (const [s, id] of G.numbersFor(g, state, lists, uts.get(g.league))) {
      if (tried.has(s + id)) continue; tried.add(s + id); let r = s === "espn" ? G.readEspn(await espn(G.ESPN_SLUGS[g.league] + "/summary?event=" + id), g, now) : G.readSportradar(await src.ask("match_info/" + id), g, now);
      if (r.part) { const full = await inSeason(r.part), again = full && G.readSportradar({ data: { match: full } }, g, now); if (again && again.ok) { r = again; n.season++; } }
      if (r.ok) { hit = Object.assign(r, { s, id }); return; } why = r.why;
      /* the right game, still running or postponed: asked again in an hour; after six hours another source may know more */
      if (!r.other && r.why !== "not at the source" && now - g.t < 6 * G.HOUR) { wait = true; return; }
    }
  };
  await attempt();
  /* the number led nowhere: once more by the names in the lists of that day */
  if (!hit && !wait) { for (const d of [G.dayOf(g.t - 3 * G.HOUR), G.dayOf(g.t + 3 * G.HOUR)]) await srDay(d); if (G.ESPN_SLUGS[g.league]) for (const d of G.espnDays(g.t)) await esDay(G.ESPN_SLUGS[g.league], d); await attempt(); }
  const before = state.final[g.id] || ["", "", 0, g.t]; if (g.again && !hit) { state.final[g.id] = [before[0], before[1], now, g.t]; return; }
  if (!hit) { left.push([g, why, tried.size]); return; }
  const score = G.scoreText(hit.s, hit.payload); if (g.again) {
    let was = before[1]; if (done.has(g.id)) { const f = await store.json("learn/" + user + "/settle/" + g.id).catch(() => null); if (f) was = G.scoreText(f.source, f.payload); }
    state.final[g.id] = [hit.s, score, now, g.t]; if (hit.off || (was && !G.corrected(was, score))) return; if (was) n.corrected++;
  } else state.final[g.id] = [hit.s, score, now, g.t];
  const body = { v: 1, at: new Date(now).toISOString(), source: hit.s, league: g.league, eventId: g.id, payload: hit.payload }; if (JSON.stringify(body).length > MAX_BYTES) { left.push([g, "answer too large", tried.size]); return; }
  /* a pick saved under Cloudbet's number finds its score by the same number later */
  const own = /^sr:match:(\d+)$/.exec(g.id); if (own) { const k = state.games[own[1]] || (state.games[own[1]] = { s: "", e: "", t: g.t }); k[hit.s === "espn" ? "e" : "s"] = hit.id; }
  if (WRITE) await store.save("learn/" + user + "/settle/" + g.id, body); n.stored++; if (hit.off) n.off++; if (hit.noPeriods) n.noPeriods++;
});
console.log((WRITE ? "Final scores stored: " : "Final scores that would be stored: ") + n.stored + (n.off ? " (" + n.off + " not played)" : "") + (n.corrected ? " (" + n.corrected + " corrected)" : "") + (n.season ? " (" + n.season + " completed from the season list)" : "") + (n.noPeriods ? " (" + n.noPeriods + " without period scores)" : "") + ". Still without a result: " + left.length + ".");
for (const [g, why, tried] of left.slice(0, 40)) console.log("  " + g.league + " ; " + stamp(g.t) + " ; " + g.h + " - " + g.a + " ; number " + g.id + " ; " + why + " (" + tried + " tried)");
const old = all.filter((g) => done.has(g.id) && now - done.get(g.id) > 6 * G.HOUR); if (old.length) console.log("Result files older than 6 hours that no app has used: " + old.length + " (" + old.slice(0, 12).map((g) => g.league + " " + g.id).join(", ") + ")");

/* 4. keep what was learned */
state.at = now; const out = G.publicNames(state, now); if (WRITE) { await store.save(STATE, state); await store.save(PUBLIC, out); }
console.log((WRITE ? "Saved: " : "Would save: ") + Object.keys(out.teams).length + " names, " + Object.keys(out.games).length + " game numbers, " + Object.keys(out.comps).length + " competitions (" + (JSON.stringify(out).length / 1000).toFixed(0) + " kB). Asked Sportradar " + src.count.asked + " times (" + src.count.failed + " without an answer). " + Math.round((Date.now() - t0) / 1000) + " s.");
