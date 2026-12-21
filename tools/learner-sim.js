#!/usr/bin/env node
/* BB-LEARNER-REPAIR-V2 — seeded simulation of the whole promotion path (experiment -> repeated-testing control ->
   canary -> champion) on synthetic games with a KNOWN truth, to measure how often the learner promotes something that
   is not really better (false promotion) and how often it misses a real improvement. Synthetic data only; nothing is
   fetched. One league (l1), one market (ft), incumbent edge threshold 4 pts, unpriced plays valued at 1.80.
   Usage: node tools/learner-sim.js [--seeds 100] [--events 3000] [--scenarios genuine,neutral,...] [--engine path] [--json]
   BB-LEARNER-COMPLETION-V3: the canary is followed run by run (the job runs every 6 h while 400 fresh games settle), as in
   production, so the planned-look bookkeeping and the sequential harm monitor are measured as they really act; rates
   carry 95% Wilson intervals; --engine runs the same simulation on another copy of the engine (before/after). */
"use strict";
const path = require("path");
let E = require("../shared/bb-evidence-engine.js");
function useEngine(p) { E = require(path.resolve(p)); return E; }
const DAY = 864e5, T0 = Date.UTC(2026, 0, 1);
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

/* true win probability of a pick with edge e (2..10 pts) at time fraction f (0..1 of the history), per scenario */
const SCENARIOS = {
  genuine: { better: true, p: (e) => (e >= 6 ? 0.62 : 0.48), note: "edges 4-6 lose (48%), 6+ win 62%: raising 4 -> 6 is a real gain" },
  genuine_strong: { better: true, p: (e) => (e >= 6 ? 0.66 : 0.4), note: "edges 4-6 lose badly (40%), 6+ win 66%: a large real gain" },
  neutral: { better: false, p: () => 1 / 1.8, note: "every play exactly break-even: no threshold is better" },
  slightly_worse: { better: false, p: (e) => (e >= 4 ? 0.58 : 0.5), note: "plays from 4 are mildly profitable: raising the threshold is slightly worse" },
  much_worse: { better: false, p: (e) => (e >= 4 ? 0.65 : 0.45), note: "plays from 4 are clearly profitable: raising the threshold is much worse" },
  noise: { better: false, p: (e, f, r) => 0.45 + r() * 0.2111, note: "win rate drifts at random around break-even, unrelated to the edge" },
  invalid_identity: { better: false, p: () => 1 / 1.8, bad: (e) => (e >= 6 ? 0.75 : 0.3), note: "verified games neutral; an equal number of identity-unverified games carry a strong fake signal" },
  train_win_forward_fail: { better: false, p: (e, f) => (f < 0.6 ? (e >= 6 ? 0.64 : 0.45) : (e >= 6 ? 0.5 : 0.6)), fresh: (e) => (e >= 6 ? 0.5 : 0.6), note: "the gain exists only in the older 60% of games; later it reverses" },
  non_stationary: { better: false, p: (e, f) => (e >= 6 ? 0.56 : e >= 4 ? 0.40 + 0.30 * f : 0.5), fresh: (e) => (e >= 6 ? 0.56 : e >= 4 ? 0.70 : 0.5), note: "edges 4-6 drift from 40% to 70% over the history: raising 4 -> 6 helped early, hurts now" },
  slightly_harmful_candidate: { better: false, p: (e) => (e >= 6 ? 0.56 : e >= 4 ? 0.60 : 0.5), note: "edges 4-6 win 60% (mildly profitable): raising 4 -> 6 is slightly harmful" }
};

function game(i, ev, e, win, identity) {
  return { id: (identity === false ? "u" : "g") + i, league: "l1", eventId: String((identity === false ? 5e6 : 1e6) + i), eventIdVerified: true, eventIdentityVerified: identity !== false, competitionId: "c1",
    eventDateMs: ev, capturedAtMs: ev - 7200e3, teamAName: (identity === false ? "UA" : "A") + i, teamBName: (identity === false ? "UB" : "B") + i, /* distinct games, not duplicates of the verified ones */
    markets: [{ marketKey: "ft", line: 100, side: "OVER", edge: e, baseThreshold: 4, decision: e >= 4 ? "PLAY" : "NO PLAY", gateClass: e >= 4 ? "PLAY" : "THRESHOLD_BLOCK", odds: null, result: win ? "WIN" : "LOSS", actualValue: win ? 110 : 90,
      /* captured by the repaired page: buffer provenance present, line not moved */
      features: { bbBufV: "BB-BUFFER-LINE-V1", bbBufSteps: 0 } }] };
}
function history(sc, n, seed) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) {
    const ev = T0 + i * 3 * 3600e3, e = 2 + r() * 8, f = i / n;
    out.push(game(i, ev, e, r() < sc.p(e, f, r), true));
    if (sc.bad) { const e2 = 2 + r() * 8; out.push(game(i, ev + 60e3, e2, r() < sc.bad(e2), false)); }
  }
  return out;
}
function freshRows(sc, n, seed, startMs) {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const e = 2 + r() * 8, p = sc.fresh ? sc.fresh(e) : sc.p(e, 1, r); out.push(game(9e5 + i, startMs + (i + 1) * 3 * 3600e3, e, r() < p, true)); }
  return E.flatten(out);
}
function runOne(name, seed, events) {
  const sc = SCENARIOS[name], b = history(sc, events, seed);
  const nowMs = T0 + events * 3 * 3600e3 + DAY;
  const rep = E.runAll(b, { promotions: null, nowMs: nowMs, currentThreshold: { "l1|ft": 4 } });
  const validated = rep.experiments.filter((x) => x.status === "VALIDATED" && /edge_threshold/.test(x.experiment));
  let reg = rep.promotions;
  const live = reg && Object.keys(reg.entries).map((k) => reg.entries[k]).filter((e) => e.challenger);
  let outcome = "NO_CANARY", decidedAfter = null;
  if (live && live.length) {
    /* canary on up to 400 fresh games (8 a day, about 50 days) from the same truth (or the reversed one), followed run by
       run: the job runs every 6 h and sees the games settled by then (3 h after the start) */
    const fr = freshRows(sc, 400, seed * 7 + 1, nowMs), key = live[0].key, end = fr[fr.length - 1].eventMs + 7 * DAY;
    for (let T = nowMs + 6 * 3600e3; T <= end; T += 6 * 3600e3) {
      const seen = fr.filter((r) => r.eventMs + 3 * 3600e3 <= T);
      reg = E.advancePromotions(reg, [], seen, { nowMs: T }).registry;
      const e = reg.entries[key];
      if (!e.challenger) { outcome = e.champion ? "CHAMPION" : e.lastOutcome || "CANARY"; decidedAfter = seen.length; break; }
      outcome = "CANARY";
    }
  }
  return { validated: validated.length > 0, canary: !!(live && live.length), outcome: outcome, decidedAfter: decidedAfter };
}
/* repeated testing: the same neutral history re-tested as it grows, 10 runs, carrying the look ledger */
function runRepeated(seed, events) {
  const sc = SCENARIOS.neutral, all = history(sc, events + 9 * 300, seed);
  let prev = null, anyValidated = false;
  for (let k = 0; k < 10; k++) {
    const n = events + k * 300, b = all.slice(0, n), nowMs = T0 + n * 3 * 3600e3 + DAY;
    const rep = E.runAll(b, { promotions: prev, nowMs: nowMs, currentThreshold: { "l1|ft": 4 } });
    prev = rep.promotions; /* the look ledger travels in the registry, as in production */
    if (rep.experiments.some((x) => x.status === "VALIDATED" && /edge_threshold/.test(x.experiment))) anyValidated = true;
  }
  return anyValidated;
}
function simulate(opt) {
  const res = {};
  for (const name of opt.scenarios) {
    if (name === "repeated_testing") {
      let v = 0; for (let s = 0; s < opt.seeds; s++) if (runRepeated(10000 + s, opt.events)) v++;
      res[name] = { truthBetter: false, runs: opt.seeds, validatedAtAnyOf10Looks: +(v / opt.seeds).toFixed(3), note: "neutral history re-tested 10 times as it grows by 300 games" };
      continue;
    }
    const sc = SCENARIOS[name]; let v = 0, c = 0, ch = 0; const outcomes = {}, dec = [];
    for (let s = 0; s < opt.seeds; s++) { const o = runOne(name, (opt.seedBase || 1000) + s, opt.events); if (o.validated) v++; if (o.canary) c++; if (o.outcome === "CHAMPION") ch++; outcomes[o.outcome] = (outcomes[o.outcome] || 0) + 1; if (o.decidedAfter != null) dec.push(o.decidedAfter); }
    const ci = (k) => { const w = E.wilson(k, opt.seeds); return [+w[0].toFixed(4), +w[1].toFixed(4)]; };
    dec.sort((a, b) => a - b);
    res[name] = { truthBetter: sc.better, runs: opt.seeds, validated: +(v / opt.seeds).toFixed(4), validatedCI: ci(v), canaryStarted: +(c / opt.seeds).toFixed(4), becameChampion: +(ch / opt.seeds).toFixed(4), becameChampionCI: ci(ch), outcomes: outcomes, medianFreshGamesToCanaryDecision: dec.length ? dec[dec.length >> 1] : null, note: sc.note };
    res[name][sc.better ? "missedImprovement" : "falsePromotion"] = sc.better ? +(1 - ch / opt.seeds).toFixed(4) : +(ch / opt.seeds).toFixed(4);
  }
  return { engine: E.VERSION, seeds: opt.seeds, eventsPerHistory: opt.events, incumbentThreshold: 4, results: res };
}
function args(argv) {
  const o = { seeds: 100, events: 3000, scenarios: Object.keys(SCENARIOS).concat(["repeated_testing"]), json: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--json") o.json = true;
    else if (argv[i] === "--scenarios") o.scenarios = argv[++i].split(",");
    else if (argv[i] === "--seeds") o.seeds = Number(argv[++i]);
    else if (argv[i] === "--events") o.events = Number(argv[++i]);
    else if (argv[i] === "--engine") o.engine = argv[++i];
    else if (argv[i] === "--seedBase") o.seedBase = Number(argv[++i]);
  }
  return o;
}
if (require.main === module) {
  const o = args(process.argv.slice(2));
  if (o.engine) useEngine(o.engine);
  const r = simulate(o);
  if (o.json) console.log(JSON.stringify(r, null, 2));
  else {
    console.log("Learner promotion simulation : " + r.engine + " · " + r.seeds + " seeds x " + r.eventsPerHistory + " games · incumbent threshold 4");
    Object.keys(r.results).forEach((k) => { const x = r.results[k]; console.log(k + " : " + JSON.stringify(Object.assign({}, x, { note: undefined }))); });
  }
}
module.exports = { simulate, SCENARIOS, runOne, runRepeated, useEngine };
