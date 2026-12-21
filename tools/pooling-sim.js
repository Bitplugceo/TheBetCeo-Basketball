#!/usr/bin/env node
/* BB-LEARNER-COMPLETION-V3 — seeded simulation of partial pooling in the league x market projection search, on synthetic
   games with a KNOWN truth. Teams' scoring strengths drift as a random walk; in the "fast" league they drift quickly (so
   Last-5 is genuinely better there), in the "stable" leagues slowly (Last-10 better), and "small_format" plays shorter
   games (mean total ~150 instead of ~220), so it must never be pooled with the others. Each league's live default is the
   engine's LIVE_BASELINE (Last-10). For a target league of small / medium / large sample, the search runs with pooling
   ON and OFF on the same games; the chosen candidate is then scored on 4,000 fresh games of that league (the truth).
   Reported: how often the shortlisted best candidate has the league's truly best window and offence weight, its true gain over the
   incumbent (pts of absolute error per game; negative = better), the VALIDATED rate and the false-validation rate
   (VALIDATED although not truly better). Usage: node tools/pooling-sim.js [--seeds 200] [--json] */
"use strict";
const path = require("path");
const E = require(path.join(__dirname, "..", "shared", "bb-evidence-engine.js"));
const T0 = Date.UTC(2026, 0, 3), DAY = 864e5;
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()); }
/* jump: chance per game that a team's strength resets (injuries, trades, rotation changes); drift: slow random walk.
   Measured truth (4,000 games): "fast" is best at offence weight 0.7, "stable" at 0.4, the live default is 0.5. */
const TYPES = { fast: { jump: 0.3, jumpSd: 9, drift: 0, base: 110, noise: 7 }, stable: { jump: 0, jumpSd: 0, drift: 0.05, base: 110, noise: 9 }, small_format: { jump: 0.3, jumpSd: 7, drift: 0, base: 75, noise: 6 } };

/* n games of one league; every team keeps its newest-first history, so each game's series is exactly what the page
   would have captured (newest first, at most 10, only games before this one). */
function league(name, type, n, seed, dayOffset) {
  const T = TYPES[type], r = rng(seed), teams = [];
  for (let t = 0; t < 12; t++) teams.push({ o: 4 * gauss(r), d: 4 * gauss(r), hS: [], hA: [] });
  const out = [];
  for (let i = 0; i < n + 60; i++) {
    let a = Math.floor(r() * 12), b = Math.floor(r() * 11); if (b >= a) b++;
    const A = teams[a], B = teams[b];
    const sa = T.base + A.o - B.d + T.noise * gauss(r), sb = T.base + B.o - A.d + T.noise * gauss(r);
    if (i >= 60 && A.hS.length >= 5 && B.hS.length >= 5) {
      const series = { aS: A.hS.slice(0, 10), aA: A.hA.slice(0, 10), bS: B.hS.slice(0, 10), bA: B.hA.slice(0, 10), aH: [], bH: [] };
      const ev = T0 + (dayOffset + Math.floor((i - 60) / 3)) * DAY + ((i - 60) % 3) * 3 * 3600e3;
      const base = E.coreProjection(Object.assign({}, series), "ft", E.LIVE_BASELINE), act = Math.round(sa) + Math.round(sb);
      out.push({ id: name + i, league: name, eventId: name + "-" + i, eventIdVerified: true, eventIdentityVerified: true, competitionId: "c" + name, eventDateMs: ev, capturedAtMs: ev - 7200e3,
        teamAName: name + "A" + i, teamBName: name + "B" + i, omegaCtx: { series: { ft: series } },
        markets: [{ marketKey: "ft", line: null, projection: base, baseProjection: base, decision: "NO PLAY", result: "OBSERVED", actualValue: act }] });
    }
    A.hS.unshift(Math.round(sa)); A.hA.unshift(Math.round(sb)); B.hS.unshift(Math.round(sb)); B.hA.unshift(Math.round(sa));
    A.hS.length = Math.min(A.hS.length, 10); A.hA.length = Math.min(A.hA.length, 10); B.hS.length = Math.min(B.hS.length, 10); B.hA.length = Math.min(B.hA.length, 10);
    for (const tm of [A, B]) { if (r() < T.jump) { tm.o = T.jumpSd * gauss(r); tm.d = T.jumpSd * gauss(r) / 2; } }
    for (const tm of teams) { tm.o += T.drift * gauss(r); tm.d += T.drift * gauss(r); }
  }
  return out;
}
/* true mean absolute error of every grid setting in a league type (4,000 fresh games) */
const truthCache = {};
function truth(type) {
  if (truthCache[type]) return truthCache[type];
  const rows = E.flatten(league("truth" + type, type, 4000, 987654 + type.length, 0)).filter((r) => r.seriesDepth >= 10);
  const out = {};
  E.candidateGrid().concat([E.LIVE_BASELINE]).forEach((c) => { let s = 0; rows.forEach((r) => { s += Math.abs(E.deltaReplay(r, c) - r.actual); }); out[E.cfgId(c)] = s / rows.length; });
  const best = Object.keys(out).sort((a, b) => out[a] - out[b])[0];
  truthCache[type] = { mae: out, best: best, bestWindow: Number(/^w(\d+)/.exec(best)[1]), bestOff: Number(/_off([\d.]+)_/.exec(best)[1]), incumbent: out[E.cfgId(E.LIVE_BASELINE)] };
  return truthCache[type];
}
function one(targetType, nTarget, seed) {
  /* parent: three stable leagues and one fast league of 400 games, plus the different-format league; the target is new */
  let b = [];
  b = b.concat(league("s1", "stable", 400, seed * 11 + 1, 0), league("s2", "stable", 400, seed * 11 + 2, 0), league("s3", "stable", 400, seed * 11 + 3, 0), league("f1", "fast", 400, seed * 11 + 4, 0), league("x1", "small_format", 400, seed * 11 + 5, 0));
  const target = league("target", targetType, nTarget, seed * 11 + 6, 60);
  const rows = E.flatten(b.concat(target));
  const parent = rows.filter((r) => r.market === "ft"), local = rows.filter((r) => r.league === "target");
  const tr = truth(targetType), res = {};
  for (const mode of ["pooled", "unpooled"]) {
    const ex = E.projectionExperiment(local, "target|ft", mode === "pooled" ? { league: "target", parentRows: parent } : {});
    const top = ex.validation && ex.validation[0] ? ex.validation[0].id : null;
    const val = ex.status === "VALIDATED" ? ex.candidate : null;
    res[mode] = { status: ex.status, top: top, topWindow: top ? Number(/^w(\d+)/.exec(top)[1]) : null, topOff: top ? Number(/_off([\d.]+)_/.exec(top)[1]) : null, topTrueGain: top ? tr.mae[top] - tr.incumbent : 0,
      validated: !!val, falseValidation: !!val && !(tr.mae[val] < tr.incumbent), formatExcluded: ex.pooling && ex.pooling.excludedLeagues ? Object.keys(ex.pooling.excludedLeagues).filter((k) => /format/.test(ex.pooling.excludedLeagues[k])) : [], parentLeagues: ex.pooling ? ex.pooling.parentLeagues : 0 };
  }
  return res;
}
function ci(k, n) { const c = E.wilson(k, n); return [+c[0].toFixed(3), +c[1].toFixed(3)]; }
function meanCI(a) { const m = E.mean(a), s = E.sd(a) / Math.sqrt(a.length); return { mean: +m.toFixed(4), ci: [+(m - 1.96 * s).toFixed(4), +(m + 1.96 * s).toFixed(4)] }; }
function simulate(opt) {
  const out = { engine: E.VERSION, seeds: opt.seeds, pooling: E.POOLING, truth: {}, results: [] };
  for (const type of opt.types) { const t = truth(type); out.truth[type] = { bestSetting: t.best, bestWindow: t.bestWindow, bestOffenceWeight: t.bestOff, incumbentMae: +t.incumbent.toFixed(3), bestMae: +t.mae[t.best].toFixed(3) }; }
  for (const type of opt.types) for (const n of opt.sizes) {
    const acc = { pooled: [], unpooled: [] };
    for (let s = 0; s < opt.seeds; s++) { const r = one(type, n, 100 + s); acc.pooled.push(r.pooled); acc.unpooled.push(r.unpooled); }
    const t = truth(type);
    for (const mode of ["pooled", "unpooled"]) {
      const a = acc[mode], N = a.length, withTop = a.filter((x) => x.top), right = withTop.filter((x) => x.topWindow === t.bestWindow).length, rightOff = withTop.filter((x) => Math.abs(x.topOff - t.bestOff) <= 0.1).length, v = a.filter((x) => x.validated).length, fv = a.filter((x) => x.falseValidation).length;
      out.results.push({ league: type, games: n, sizeGroup: n < 150 ? "small" : n < 400 ? "medium" : "large", mode: mode, runs: N, shortlisted: withTop.length,
        correctWindowShare: withTop.length ? +(right / withTop.length).toFixed(3) : null, correctWindowCI: withTop.length ? ci(right, withTop.length) : null,
        nearBestOffenceWeightShare: withTop.length ? +(rightOff / withTop.length).toFixed(3) : null, trulyBetterTopShare: withTop.length ? +(withTop.filter((x) => x.topTrueGain < 0).length / withTop.length).toFixed(3) : null,
        topTrueGain: withTop.length ? meanCI(a.map((x) => x.topTrueGain)) : null, validated: +(v / N).toFixed(3), validatedCI: ci(v, N), falseValidation: +(fv / N).toFixed(3), falseValidationCI: ci(fv, N),
        differentFormatLeagueExcluded: mode === "pooled" ? +(a.filter((x) => x.formatExcluded.indexOf("x1") >= 0).length / N).toFixed(3) : null });
    }
  }
  return out;
}
function args(argv) {
  const o = { seeds: 200, sizes: [100, 250, 600], types: ["fast", "stable"], json: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--json") o.json = true; else if (argv[i] === "--sizes") o.sizes = argv[++i].split(",").map(Number);
    else if (argv[i] === "--types") o.types = argv[++i].split(","); else if (argv[i] === "--seeds") o.seeds = Number(argv[++i]);
  }
  return o;
}
if (require.main === module) {
  const o = args(process.argv.slice(2)), r = simulate(o);
  if (o.json) console.log(JSON.stringify(r, null, 2));
  else { console.log("Partial-pooling simulation : " + r.engine + " · " + r.seeds + " seeds"); console.log("truth: " + JSON.stringify(r.truth)); r.results.forEach((x) => console.log(JSON.stringify(x))); }
}
module.exports = { simulate, league, truth, one };
