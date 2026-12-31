/* Split part 2 of 2 of tools/ratings-job.mjs (maximum-split pilot; behaviour unchanged). */
import { E, require } from "./ratings-job-01.mjs";
import { Worker, isMainThread, parentPort, workerData } from "worker_threads";
import { openStore } from "./r2-store.mjs";
import { appRules, levelOf, replay, linkSaved, LIVE, LATER_FROM, MARKETS } from "./backtest-core.mjs";
import fs from "fs";
import { SS_PREFIX } from "./season-store.mjs";
import { prepare, follow, isTired, RATING_ID } from "./ratings-core.mjs";
import { moneyOf, priceRule, readDays, tellMoney, tellRule } from "./money-core.mjs";
import { LH_PREFIX } from "../worker/bb-line-history.js";
import { lab, tellLab } from "./ev-lab.mjs";
import { doorBets, door, tellDoor } from "./door-core.mjs";
import { fileURLToPath } from "url";
import { appLeagues } from "./backtest-job.mjs";
import { BASE_DAYS, BASE_GAMES, LINE_ID, addBooks, addClubs, addJoined, baseSums, basesOf, pastMiss, r3, rateNext, rateSaved, restOf, seasonsMissing, seasonsOf } from "./ratings-job-01.mjs";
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
export async function run() {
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
if (isMainThread && process.argv[1] && fs.existsSync(process.argv[1]) && [fileURLToPath(import.meta.url), fileURLToPath(import.meta.url).replace(/-02(\.mjs)$/, "$1")].includes(fs.realpathSync(process.argv[1]))) run().catch((e) => { console.log("::error::Ratings: " + (e && e.stack || e)); process.exit(1); });
