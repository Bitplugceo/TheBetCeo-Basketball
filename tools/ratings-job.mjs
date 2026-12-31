/* Design: The ratings of the day. For every stored competition (tools/season-store.mjs) all games are followed in order of time and three things come out:
   how near the ratings and the live formula were on the past games, the ratings of every saved prediction of the app as they stood when it was made (for
   the learner), and the ratings of the games still to come (for the app). It asks the storage directly and uses none of the Worker's daily requests.
     bb-seasons/v1/rated.json.gz   { v, id, at, past, games: { "<league>|<game>": { id: the game in the source, t, d, f, m, h, q } } }
     bb-seasons/v1/next.json.gz    { v, id, at, leagues: { "<competition>": { keys, sids: its running seasons, newest first, h, q, games: [[game, start (s), home, away, t, d, f, m, earlier games, neutral, last games of home, of away], ...] } },
                                     bases: { "<app league>": [games, average points of a team in regular time, in the first half, in the second, spread of a team's points] } }
   CF_TOKEN=... CF_ACC=... node tools/ratings-job.mjs [--write] */
import fs from "fs"; import { Worker, isMainThread, parentPort, workerData } from "worker_threads"; import { fileURLToPath } from "url"; import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js");
import { openStore } from "./r2-store.mjs"; import { doorBets, door, tellDoor } from "./door-core.mjs"; import { compare, readBooks, tellBooks, quietOf, reference, tellRef } from "./books-core.mjs"; import { REF } from "./ref-job.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { appRules, levelOf, replay, linkSaved, LIVE, LATER_FROM, MARKETS } from "./backtest-core.mjs"; import { prepare, follow, isTired, RATING_ID } from "./ratings-core.mjs"; import { appLeagues } from "./backtest-job.mjs"; import { moneyOf, priceRule, readDays, tellMoney, tellRule } from "./money-core.mjs"; import { lab, tellLab } from "./ev-lab.mjs"; import { LH_PREFIX } from "../worker/bb-line-history.js"; import { pool, verdict, CLUB } from "./pool-core.mjs";
const add = (v) => v.reduce((x, y) => x + y, 0), r3 = (x) => Math.round(x * 1000) / 1000;

/* the average miss of the live formula and of the ratings on the same past games: { market: [games, formula, ratings, the same three since July 2025] } */
export function pastMiss(file, rules, P = prepare(file)) {
  const K = follow(P), at = new Map(P.rows.map((g, i) => [g.id, i])), out = {};
  replay(file, rules, (t) => {
    const g = P.rows[at.get(t.g[0])]; if (!K.until(g.t)) return; const now = K.rate(g), n = E.ratedNumbers(now); if (g.tired[0] || g.tired[1]) { const o = K.rate(g, false, true); [["tired_total", "t", 0], ["tired_margin", "d", 1]].forEach(([m, k, i]) => { const c = out[m] || (out[m] = [0, 0, 0, 0, 0, 0]), a = Math.abs(g.y[i] - o[k]), b = Math.abs(g.y[i] - now[k]); c[0]++; c[1] += a; c[2] += b; if (t.block) { c[3]++; c[4] += a; c[5] += b; } }); }
    const q = t.level.q, sh = g.quarters && q[0] + q[1] > 0 && q[2] + q[3] > 0 ? [q[0] / (q[0] + q[1]), q[2] / (q[2] + q[3])] : null, s = sh && [sh[0], sh[1], sh[0], sh[1]];
    MARKETS.forEach((m, k) => { const a = Math.abs(t.real[k] - E.marketNumber(t.live, s, m)), b = Math.abs(t.real[k] - n[m]); if (!(a >= 0) || !(b >= 0)) return; const c = out[m] || (out[m] = [0, 0, 0, 0, 0, 0]); c[0]++; c[1] += a; c[2] += b; if (t.block) { c[3]++; c[4] += a; c[5] += b; } });
  }, [LIVE]);
  return out;
}
/* the saved predictions of one competition: [{ b: the saved record, at: when it was made (ms) }] -> its ratings, only from games that had ended by then */
export function rateSaved(file, rules, saved, P = prepare(file)) {
  const K = follow(P), pos = new Map(P.rows.map((g, i) => [g.id, i])), when = new Map(saved.map((x) => [x.b, x.at])), use = [], out = new Map();
  for (const [b, x] of linkSaved(file, rules, saved.map((y) => y.b))) { const i = pos.get(x.id); if (x.n >= 18 && i !== undefined) use.push({ b, x, g: P.rows[i], at: Math.min(P.rows[i].t, when.get(b) / 1000) }); }
  for (const u of use.sort((p, q) => p.at - q.at)) if (K.until(u.at)) out.set(u.b, { n: u.x.n, id: u.x.id, rate: K.rate(u.g, u.x.flip) });
  return out;
}
/* what a day without rest costs in one competition, as learnt so far: [its names, games, points of the tired team, of its opponent] */
export function restOf(P, now) { const K = follow(P); K.until(now / 1000); return K.W.n >= 100 ? [(P.keys || []).join("+") || "?", K.W.n, r3(K.W.own), r3(K.W.other)] : null; }
/* the games still to come: their ratings, and the last four results of both teams, newest first, by which the app knows them under any name */
export function rateNext(file, now, P = prepare(file)) {
  const next = (file.next || []).filter((g) => g[1] * 1000 > now - 6 * 36e5); if (!next.length) return null; const K = follow(P); if (!K.until(now / 1000)) return null;
  const count = new Map(), last = new Map(), four = !!P.rows[P.rows.length - 1].quarters; for (const g of file.games) for (const [me, x, y] of [[g[2], add(g[4]), add(g[5])], [g[3], add(g[5]), add(g[4])]]) { count.set(me, (count.get(me) || 0) + 1); last.set(me, [x, y, ...(last.get(me) || [])].slice(0, 8)); }
  const played = new Map(), seen = (i, t) => { (played.get(i) || played.set(i, []).get(i)).push(t); }, tired = (i, t) => (played.get(i) || []).some((s) => isTired(s, t)); for (const g of [...file.games, ...next]) { seen(g[2], g[1]); seen(g[3], g[1]); }
  const no = (m, k, none) => (m.has(k) ? m.get(k) : none); let part = null;
  const games = next.map((g) => { const r = K.rate({ t: g[1], a: no(P.team, g[2], -1), b: no(P.team, g[3], -1), neutral: g[6], season: no(P.season, g[7], P.season.size), quarters: four, tired: [tired(g[2], g[1]), tired(g[3], g[1])] }); part = r; return [g[0], g[1], g[4], g[5], r.t, r.d, r.f, r.m, Math.min(count.get(g[2]) || 0, count.get(g[3]) || 0), g[6], last.get(g[2]) || [], last.get(g[3]) || []]; });
  const sids = [...new Set([...next.map((g) => g[7]), ...file.games.filter((g) => g[1] * 1000 > now - 120 * 864e5).map((g) => g[9])])].sort((x, y) => y - x);
  return Object.assign({ keys: file.keys || [], sids, h: part.h }, part.q ? { q: part.q } : {}, { games });
}
/* Design: what an average team of a league scores, from its games of the last 150 days, and how far a team's points spread around its own average. Every
   phone and the background run take these two from here; before, each device worked them out from the games it happened to have loaded, and the same game
   got different numbers on each. One competition gives sums, so that competitions under one league of the app can be put together. */
const BASE_DAYS = 150, BASE_GAMES = 40;
export function baseSums(file, now) {
  const out = { n: 0, s: [0, 0, 0], sq: 0, df: 0 }, teams = new Map(), from = now / 1000 - BASE_DAYS * 86400, to = now / 1000 - 3 * 3600;
  for (const g of file.games) { if (!(g[1] >= from) || !(g[1] <= to)) continue; out.n++; for (const [me, q] of [[g[2], g[4]], [g[3], g[5]]]) { const all = add(q), h1 = add(q.slice(0, q.length / 2)); out.s[0] += all; out.s[1] += h1; out.s[2] += all - h1; const t = teams.get(me) || teams.set(me, [0, 0, 0]).get(me); t[0]++; t[1] += all; t[2] += all * all; } }
  for (const [n, x, xx] of teams.values()) if (n > 1) { out.sq += Math.max(0, xx - x * x / n); out.df += n - 1; }
  return out;
}
/* a league with fewer than 40 games in that time gives them mixed with the app's typed average (levelOf in tools/backtest-core.mjs), on every device; without a game only a 0 */
export function basesOf(list, typed) {
  const per = {}, r2 = (x) => Math.round(x * 100) / 100; for (const [keys, b] of list) for (const k of new Set(keys)) { const x = per[k] || (per[k] = { n: 0, s: [0, 0, 0], sq: 0, df: 0 }); x.n += b.n; b.s.forEach((v, i) => { x.s[i] += v; }); x.sq += b.sq; x.df += b.df; }
  return Object.fromEntries(Object.keys(per).sort().map((k) => { const x = per[k]; return [k, x.n < BASE_GAMES ? (x.n && typed ? [x.n, ...levelOf(x.s, 2 * x.n, typed(k)).map(r2), 0] : [x.n]) : [x.n, ...x.s.map((v) => r2(v / (2 * x.n))), x.df >= BASE_GAMES ? r2(Math.sqrt(x.sq / x.df)) : 0]]; }));
}
/* the two newest seasons of every competition, also of those without a rated game to come: from them the app learns a new season by itself */
export const seasonsOf = (leagues) => Object.fromEntries(Object.entries(leagues || {}).map(([ut, l]) => [ut, Object.keys((l && l.seasons) || {}).map(Number).filter((s) => s > 0).sort((x, y) => y - x).slice(0, 2)]).filter((x) => x[1].length));
/* running seasons the app's own list does not have: without them it refuses the games of that season; it now takes them from the ratings file */
export function seasonsMissing(leagues, app) {
  const out = []; for (const [ut, l] of Object.entries(leagues)) { const x = app.get(Number(ut)); if (!x || !x.sids.length) continue; const sids = l.sids.filter((s) => !x.sids.includes(s)); if (sids.length) out.push({ ut, key: x.keys.join("+"), sids, games: l.games.length }); }
  return out.sort((x, y) => y.games - x.games);
}

/* the three bookmakers beside each other (tools/books-core.mjs), and what the page says about the quiet tests; without them everything else goes on */
export async function addBooks(store, now, next, say = console.log) { let B = null; try { const files = await readBooks(store, now), refs = {}; B = compare(files); next.books = B; tellBooks(B).forEach((x) => say(x)); for (const f of files) for (const g of Object.values(f.games)) refs[new Date(g.t).toISOString().slice(0, 10)] = null; for (const d of Object.keys(refs)) refs[d] = await store.json(REF + "days/" + d + ".json.gz"); const Q = reference(files, refs); next.books.ref = Q; tellRef(Q).forEach((x) => say(x)); } catch (e) { say("::warning::The bookmakers could not be compared: " + String(e && e.message || e)); } next.quiet = quietOf(next.door, B); return !!B; }
/* Design (owner's yes of 31 December 2026 to the plan): competitions the app does not know that may join by themselves: 40 finished games or more, and a bookmaker showed one of their games in the last
   14 days (lined: the numbers of those games). Women's, youth, friendly, three-a-side and made-up games stay out, as in the app's own list. Who has joined stays, or its picks would lose their league.
   One that comes into the app's own list leaves this one. */
const NOT_NEW = /\b(?:women|womens|woman|ladies|girls|femen\w*|femin\w*|femminile|damen|dam\w*|w)\b|\bu-?\d\d\b|under[ -]?\d\d|junior|youth|cadet|espoirs|friendl|pre-?season|summer|all[ -]?stars?|exhibition|\b[34]\s?x\s?[34]\b|\bsrl\b|virtual|simulated|e-?basketball|\b2k\d*\b|student|universit|college|tauihi|wnbl|wcba|wkbl|kbsl|aswbl|bsnf|lnbf|dbbl|zckl|moteru|lsbl|wjbl|wsbl|\blfb?2?\b|\blf challenge\b/i;
export function joiners(index, leagues, app, lined, files, before) {
  const was = new Map((before || []).map((x) => [Number(x.ut), x])), out = []; for (const [ut, l] of Object.entries(index.leagues || {})) { const n = Number(ut), old = was.get(n), next = leagues[ut], file = files[ut]; if (app.has(n)) continue; const name = [l.country, l.name].filter(Boolean).join(" - ").trim().slice(0, 90); if (!name || NOT_NEW.test(name)) continue;
    if (!old && !((l.games || 0) >= 40 && next && file && [...file.games.map((g) => g[0]), ...next.games.map((g) => g[0])].some((id) => lined.has(Number(id))))) continue;
    const sids = [...new Set([...((next && next.sids) || []), ...((old && old.sids) || [])])].sort((x, y) => y - x).slice(0, 4), last = file && file.games[file.games.length - 1]; if (sids.length) out.push({ ut: n, name, sids, periods: last ? (last[4].length === 2 ? 2 : 4) : old ? old.periods : 4 }); }
  return out.sort((x, y) => x.name.localeCompare(y.name) || x.ut - y.ut).slice(0, 60);
}
async function linedGames(store, now) { const out = new Set(), days = Array.from({ length: 16 }, (_, i) => new Date(now + (i - 14) * 864e5).toISOString().slice(0, 10)); for (let i = 0; i < days.length; i += 4) for (const f of await Promise.all(days.slice(i, i + 4).map((d) => store.json(LH_PREFIX + "days/" + d + ".json.gz")))) for (const id of Object.keys((f && f.games) || {})) if (/^\d+$/.test(id)) out.add(Number(id)); return out; }
export async function addJoined(store, now, next, index, app, say = console.log) {
  const old = await store.json(SS_PREFIX + "next.json.gz").catch(() => null), before = (old && old.joined) || []; next.joined = before;
  try { const lined = await linedGames(store, now), who = Object.keys(index.leagues).filter((ut) => !app.has(Number(ut)) && next.leagues[ut]), files = {}; for (let i = 0; i < who.length; i += 8) await Promise.all(who.slice(i, i + 8).map(async (ut) => { files[ut] = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"); }));
    next.joined = joiners(index, next.leagues, app, lined, files, before); say("Leagues that joined by themselves: " + next.joined.length + (next.joined.length ? ": " + next.joined.map((x) => x.name + " (" + x.ut + ")").join(", ") : "") + ". Unknown ones with games to come: " + who.length + ", games with a bookmaker's line in 14 days: " + lined.size + "."); return true; }
  catch (e) { say("::warning::New leagues could not be looked for; those that joined stay: " + String(e && e.message || e)); return false; }
}

/* Design (owner's yes of 31 December 2026 to the plan): a club that is new in a cup is no stranger: its place in its own league, and that league beside the others, count there with a weight of k / (n + k), n
   the games of the newer club in this cup (tools/pool-core.mjs). Every run proves it again on all past games; when it does not hold there, nothing is added. Only the margin: the points showed nothing. */
export async function addClubs(store, now, list, leagues, say = console.log) {
  try { const files = []; for (let i = 0; i < list.length; i += 8) files.push(...(await Promise.all(list.slice(i, i + 8).map((ut) => store.json(SS_PREFIX + "ut/" + ut + ".json.gz")))).filter((f) => f && f.games && f.games.length)); const o = pool(files, { now: now / 1000, coming: true }), v = verdict(o.club, "margin", CLUB); let n = 0, big = 0;
    if (v && v.better) for (const c of o.coming) { const L = leagues[c.ut], g = L && L.games.find((x) => x[0] === c.id); if (!g) continue; const s = Math.round(100 * v.k / (c.n + v.k) * c.gap) / 100; if (!s) continue; g[5] = Math.round(100 * (g[5] + s)) / 100; g[7] = Math.round(100 * (g[7] + s / 2)) / 100; n++; if (Math.abs(s) >= 1) big++; }
    say("Clubs known from their own league: " + (v ? "on " + v.since.n + " games since July 2025 the miss of the margin moved by " + v.since.m.toFixed(3) + " +-" + v.since.se.toFixed(3) + (v.better ? "" : ": not surely nearer, so nothing is added") : "no such game") + "; games to come that got another margin " + n + ", by a point or more " + big + "."); return n; }
  catch (e) { say("::warning::The clubs of several competitions could not be joined: " + String(e && e.message || e)); return 0; }
}

/* Design: the finished picks of the app as they were played, the newest one before the start for each market of a game, for the profit at real prices */
const LINE_ID = { ft: "225", h1: "68", h2: "90", team_a: "227", team_b: "228", h1_team_a: "69", h1_team_b: "70", q1: "236.1", q2: "236.2", q3: "236.3", q4: "236.4", handicap: "223" };
export function playedBets(rows, all) { /* all: also the predictions that were no pick */
  const best = new Map(); for (const r of rows) { if (!LINE_ID[r.market] || !(r.capturedAtMs > 0) || !(r.capturedAtMs < r.eventMs) || !Number.isFinite(r.line)) continue; const k = r.eventKey + "|" + r.market, o = best.get(k); if (!o || r.capturedAtMs > o.capturedAtMs) best.set(k, r); }
  return [...best.values()].filter((r) => (all || r.decision === "PLAY") && Number.isFinite(r.actual)).map((r) => {
    /* the prices are saved for the real home and away team: a pick whose Team A is the guest is turned before its price is looked up */
    const back = (r.qualityReasons || []).includes("home_away_reversed_warning"), h = back && r.market === "handicap", d = r.market === "handicap" ? (r.actual + r.line) * (h ? -1 : 1) : r.actual - r.line;
    return { g: r.eventKey, of: r.market, k: back ? { team_a: "team_b", team_b: "team_a", h1_team_a: "h1_team_b", h1_team_b: "h1_team_a" }[r.market] || r.market : r.market,
      side: (/^(OVER|TEAM_A|A|HOME)$/.test(r.side) ? 1 : /^(UNDER|TEAM_B|B|AWAY)$/.test(r.side) ? -1 : 0) * (h ? -1 : 1), line: h ? 0 - r.line : r.line, at: r.capturedAtMs, t: r.eventMs, won: Math.abs(d) < 1e-9 ? null : d > 0 ? 1 : 0, play: r.decision === "PLAY", push: Math.abs(d) < 1e-9, paid: r.paid, c: r.honest > 0 ? r.honest : r.winProbability > 0 ? r.winProbability / (1 - (r.pushProbability || 0)) : null }; });
}
if (!isMainThread && workerData && workerData.rate) {
  const store = openStore(), rules = appRules(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8")), base = await store.json("evidence/v1/" + require("./evidence-job.js").engineUser() + "/base.json.gz"), all = Object.values((base && base.batches) || {}), first = new Map(), per = {};
  for (const r of E.flatten(all)) if (r.capturedAtMs > 0) first.set(r.eventKey, Math.min(first.get(r.eventKey) || Infinity, r.capturedAtMs));
  for (const b of all) { const k = E.eventKeyOf(b), lg = String(b.league).toLowerCase(); if (b.eventDateMs && first.has(k) && b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series.ft) (per[lg] = per[lg] || []).push({ b, at: first.get(k) }); }
  for (const ut of workerData.rate) try {
    const file = await store.json(SS_PREFIX + "ut/" + ut + ".json.gz"); if (file && !(file.keys && file.keys.length)) file.keys = ["sr_" + ut]; /* a competition the app does not know goes by its number */ const P = prepare(file), saved = (file.keys || []).flatMap((k) => per[k] || []), own = [];
    if (saved.length) for (const [b, x] of rateSaved(file, rules, saved, P)) own.push([E.eventKeyOf(b), x.n, x.id, x.rate]);
    parentPort.postMessage({ ut, past: pastMiss(file, rules, P), saved: saved.length, own, next: rateNext(file, workerData.now, P), keys: file.keys || [], base: baseSums(file, workerData.now), rest: restOf(P, workerData.now) });
  } catch (e) { parentPort.postMessage({ ut, why: String(e && e.stack || e) }); }
}
/* the profit at real prices, counted with the ratings and stored beside them; a failure is an error and fails the job, never a swallowed warning */
export async function addMoney(store, now, next, say = console.log, rated = null) {
  try { const base = await store.json("evidence/v1/" + require("./evidence-job.js").engineUser() + "/base.json.gz"), rows = E.flatten(Object.values((base && base.batches) || {})), bets = playedBets(rows), days = await readDays(store, LH_PREFIX, bets, now), rule = priceRule(bets, days, (b) => LINE_ID[b.k]); next.money = moneyOf(bets, days, (b) => LINE_ID[b.k]); say(tellMoney(next.money)); say((rule.proven ? "::warning::" : "") + tellRule(rule)); const L = lab(playedBets(rows, true), days, (b) => LINE_ID[b.k]); next.levels = L; tellLab(L).forEach((x) => say(x));
    if (rated) { E.linkRates(rows, rated); const all = doorBets(E, rows, now, (l) => playedBets(l, true)), D = door(all, days, (b) => LINE_ID[b.k]); next.door = D; tellDoor(D).forEach((x) => say(x)); } return true; }
  catch (e) { say("::error::The profit at real prices could not be counted: " + String(e && e.message || e)); process.exitCode = 1; return false; }
}
/* the counts of the shadow tests (tools/signals-job.mjs) go along to the Learning page; they touch no rating, no game and no pick, and without them everything else goes on */
export async function addShadow(store, now, next, say = console.log) { try { const s = await store.json("bb-shadow/v1/summary.json.gz"); if (s && s.page && now - s.at < 8 * 864e5) { next.shadow = s.page; return true; } } catch (e) { say("::warning::The shadow tests could not be read: " + String(e && e.message || e)); } return false; }
async function run() {
  const now = Date.now(), WRITE = process.argv.includes("--write"), store = openStore(), index = await store.json(SS_PREFIX + "index.json"); if (!index) throw new Error("no past seasons are stored yet");
  const list = Object.entries(index.leagues).filter((x) => x[1].games >= 30).sort((x, y) => y[1].games - x[1].games).map((x) => x[0]), N = 4, sum = {}, best = new Map(), leagues = {}, bad = [], level = [], rest = []; let saved = 0;
  await Promise.all(Array.from({ length: N }, (_, i) => new Promise((done, stop) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { rate: list.filter((_x, k) => k % N === i), now } });
    w.on("message", (m) => { if (m.why) { bad.push(m.ut + ": " + m.why); return; } saved += m.saved; for (const k of Object.keys(m.past)) { const c = sum[k] || (sum[k] = [0, 0, 0, 0, 0, 0]); m.past[k].forEach((v, j) => { c[j] += v; }); } for (const [k, n, id, rate] of m.own) if (!best.has(k) || n > best.get(k).n) best.set(k, { n, rate: Object.assign({ id }, rate) }); if (m.next) leagues[m.ut] = m.next; if (m.rest) rest.push(m.rest); if (m.keys.length) level.push([m.keys, m.base]); });
    w.on("error", stop); w.on("exit", (c) => (c ? stop(new Error("a thread stopped")) : done()));
  })));
  /* one damaged competition may be missing for a day, many may not */
  if (bad.length > 0.05 * list.length) throw new Error(bad.length + " of " + list.length + " competitions could not be rated: " + bad.slice(0, 3).join(", ")); if (!sum.ft) throw new Error("no past game could be judged");
  const markets = {}; for (const m of MARKETS) if (sum[m]) { const c = sum[m]; markets[m] = { n: c[0], formula: r3(c[1] / c[0]), ratings: r3(c[2] / c[0]), n2: c[3], formula2: c[3] ? r3(c[4] / c[3]) : null, ratings2: c[3] ? r3(c[5] / c[3]) : null }; }
  const past = { formula: E.FORMULA_ID, laterFromMs: LATER_FROM * 1000, markets }, rated = { v: 1, id: RATING_ID, at: now, past, games: Object.fromEntries([...best].map(([k, x]) => [k, x.rate])) }, bases = basesOf(level, appRules(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8")).base), next = { v: 1, id: E.RATED_ID + "/" + RATING_ID, at: now, leagues, bases, seasons: seasonsOf(index.leagues) }, coming = Object.values(leagues).flatMap((l) => l.games), days = {};
  console.log("Ratings " + next.id + " in " + Math.round((Date.now() - now) / 1000) + " s. Average miss on the past games, live formula | ratings; and since " + new Date(LATER_FROM * 1000).toISOString().slice(0, 10) + ":");
  for (const m of Object.keys(markets)) { const x = markets[m]; console.log("  " + m + ": " + x.n + " games " + x.formula + " | " + x.ratings + "; since then " + x.n2 + " games " + x.formula2 + " | " + x.ratings2); }
  if (sum.tired_total) { const a = sum.tired_total, b = sum.tired_margin, k = (c, i) => r3(c[i + 1] / c[i]) + " | " + r3(c[i + 2] / c[i]); console.log("Games with a team that played the day before: " + a[0] + ", average miss without | with the tired points: total " + k(a, 0) + ", margin " + k(b, 0) + "; since then " + a[3] + ": total " + k(a, 3) + ", margin " + k(b, 3) + ". Learnt, points of the tired team | of its opponent: " + rest.sort((x, y) => y[1] - x[1]).slice(0, 8).map((x) => x[0] + " " + x[2] + " | " + x[3] + " (" + x[1] + ")").join(", ")); }
  console.log("Saved predictions of the app that were rated as of their own time: " + best.size + " games (of " + saved + " saved records with their last five games in these competitions).");
  coming.forEach((g) => { const d = new Date(g[1] * 1000).toISOString().slice(0, 10), x = days[d] || (days[d] = [0, 0]); x[0]++; if (g[8] >= 5) x[1]++; }); console.log("Games to come: " + coming.length + " in " + Object.keys(leagues).length + " competitions; by day, all and with five earlier games of both teams: " + (Object.keys(days).sort().map((d) => d + " " + days[d].join("/")).join(", ") || "none"));
  console.log("League averages for every device: " + Object.values(bases).filter((x) => x[0] >= BASE_GAMES).length + " leagues with " + BASE_GAMES + " games or more in the last " + BASE_DAYS + " days, " + Object.values(bases).filter((x) => x[0] < BASE_GAMES && x.length > 1).length + " with fewer (mixed with the app's typed average), " + Object.values(bases).filter((x) => x.length === 1).length + " without a game (the typed average).");
  const app = appLeagues(fs.readFileSync(new URL("../index.html", import.meta.url), "utf8")), gone = seasonsMissing(leagues, app), foreign = Object.entries(leagues).filter(([ut]) => !app.has(Number(ut)));
  console.log("Running seasons the app's own list does not have: " + gone.length + " leagues with " + gone.reduce((a, x) => a + x.games, 0) + " games to come" + (gone.length ? ": " + gone.slice(0, 20).map((x) => x.key + " " + x.sids.join("/") + " (" + x.games + ")").join(", ") : "") + ". Competitions with games to come that the app does not know at all: " + foreign.length + ".");
  if (!markets.ft || !markets.ft.n2) throw new Error("no full-game past game since July 2025 could be judged; nothing is stored");
  if (!(markets.ft.ratings2 < markets.ft.formula2)) throw new Error("the ratings are no longer nearer than the live formula on the past games; nothing is stored");
  await addClubs(store, now, list, leagues); await addMoney(store, now, next, console.log, rated); await addBooks(store, now, next); await addShadow(store, now, next); await addJoined(store, now, next, index, app);
  if (WRITE) { await store.save(SS_PREFIX + "rated.json.gz", rated); await store.save(SS_PREFIX + "next.json.gz", next); } console.log(WRITE ? "Stored for the learner and the app." : "Nothing was stored.");
  if (bad.length) { console.log("::error::Ratings: " + bad.length + " competitions could not be rated: " + bad.slice(0, 5).join(", ")); process.exitCode = 1; }
}
if (isMainThread && process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) run().catch((e) => { console.log("::error::Ratings: " + (e && e.stack || e)); process.exit(1); });
