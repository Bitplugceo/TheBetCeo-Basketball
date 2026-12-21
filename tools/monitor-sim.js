#!/usr/bin/env node
/* BB-LEARNER-COMPLETION-V3 — seeded simulation of the WHOLE repeated-monitoring process of a canary and of a champion:
   games arrive day by day, results settle (some late, some never), the scheduled job runs (every 6 h, or late), and at
   every run the engine's own canaryMonitor / championMonitor decides on everything settled so far. Measures, per truth:
   false rollback, correct rollback, PASS (promotion) rate, and the games needed to decide. Synthetic data only.

   One threshold scope (l1|ft): the control plays edges >= 4.5, the candidate >= 6, so the two differ only on the
   games with an edge in [4.5, 6) (about 19% of games). Prices 1.80 (break-even 55.6%). The truth is the win rate of
   those games (pBand): below break-even the candidate (skipping them) is better, above it is worse.

   Usage: node tools/monitor-sim.js [--seeds 1000] [--phase canary|champion|both] [--old path/to/old-engine.js] [--json]
          [--full 50]  (also run N seeds end to end through advancePromotions to prove the shortcut is identical) */
"use strict";
const path = require("path");
const E = require(path.join(__dirname, "..", "shared", "bb-evidence-engine.js"));
const DAY = 864e5, T0 = Date.UTC(2026, 0, 5), BE = 1 / 1.8;
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

/* pBand(dayIndex, gameIndex, dayShock) ; truth = sign of the true mean loss difference (candidate - control) */
const SCENARIOS = {
  identical: { truth: "equal", identical: true, p: () => BE, note: "candidate setting identical to the incumbent (every difference is exactly 0)" },
  equal: { truth: "equal", p: () => BE, note: "different setting, exactly equal value (band at break-even)" },
  slightly_better: { truth: "better", p: () => 0.50, note: "band wins 50%: candidate better by ~0.019 units/game" },
  materially_better: { truth: "better", p: () => 0.40, note: "band wins 40%: candidate better by ~0.052 units/game" },
  slightly_worse: { truth: "worse", p: () => 0.61, note: "band wins 61%: candidate worse by ~0.018 units/game" },
  materially_worse: { truth: "worse", p: () => 0.75, note: "band wins 75%: candidate worse by ~0.066 units/game" },
  random_noise: { truth: "equal", p: (d, g, shock) => Math.min(0.95, Math.max(0.05, BE + shock)), dayShock: 0.15, note: "band win rate jumps +-15 pts at random each day (same-day games share it), mean = break-even" },
  changes_over_time: { truth: "changes", p: (d) => (d < 60 ? 0.45 : 0.72), note: "better for 60 days (band 45%), then clearly worse (band 72%)" },
  missing_observations: { truth: "equal", p: () => BE, missing: 0.3, late: 0.25, note: "equal value; 30% of games never settle, 25% settle 1-6 days late" },
  delayed_runs: { truth: "equal", p: () => BE, delayed: true, note: "equal value; the job runs late and irregularly (gaps of 6 h to 5 days)" }
};

/* games of one history: {key, t (event ms), at (ms the result is available, Infinity = never), edge, win} */
function games(sc, days, perDay, seed) {
  const r = rng(seed), out = [];
  for (let d = 0; d < days; d++) {
    const shock = sc.dayShock ? (r() < 0.5 ? -1 : 1) * sc.dayShock : 0;
    const n = Math.max(0, Math.round(perDay + (r() - 0.5) * 2));
    for (let g = 0; g < n; g++) {
      const t = T0 + d * DAY + (g + 1) * 3 * 3600e3, edge = 2 + r() * 8;
      const p = edge >= 4.5 && edge < 6 ? sc.p(d, g, shock) : BE;
      const win = r() < p;
      let at = t + 3 * 3600e3;
      if (sc.missing && r() < sc.missing) at = Infinity;
      else if (sc.late && r() < sc.late) at = t + (1 + Math.floor(r() * 6)) * DAY;
      out.push({ key: "l1|" + seed + "_" + d + "_" + g, t: t, at: at, edge: edge, win: win });
    }
  }
  return out;
}
const ret = (g, thr) => (g.edge >= thr ? (g.win ? 0.8 : -1) : 0);
/* candidate loss minus control loss = -(return cand - return ctrl) */
function diff(sc, g) { return sc.identical ? 0 : -(ret(g, 6) - ret(g, 4.5)); }
function runTimes(sc, days, seed) {
  const out = [];
  /* runs continue 7 days past the last game, so a late run still sees the canary reach its expiry */
  if (!sc.delayed) { for (let t = T0 + 6 * 3600e3; t <= T0 + days * DAY + 7 * DAY; t += 6 * 3600e3) out.push(t); return out; }
  const r = rng(seed ^ 0x9e3779b9);
  for (let t = T0 + 6 * 3600e3; t <= T0 + days * DAY + 7 * DAY; t += Math.round((0.25 + r() * 4.75) * DAY)) out.push(t);
  return out;
}
/* Observations visible at run time T, in the order the games were played (what freshDiffs gives the monitor). */
function visible(sc, gs, T) { return gs.filter((g) => g.at <= T).map((g) => ({ v: diff(sc, g), t: g.t })); }

function canaryRun(Eng, sc, seed, opt) {
  const days = 60, gs = games(sc, days, opt.perDay, seed), runs = runTimes(sc, days, seed);
  let looksUsed = [], legacy = !Eng.harmSequence;
  for (const T of runs) {
    const obs = visible(sc, gs, T), age = T - T0;
    const m = legacy ? Eng.canaryMonitor(obs.map((o) => o.v), { practical: 0.005, ageMs: age }) : Eng.canaryMonitor(obs, { practical: 0.005, ageMs: age, looksUsed: looksUsed });
    if (!legacy) looksUsed = m.looksUsed || looksUsed;
    if (m.verdict === "PASS" || m.verdict === "ROLLBACK" || m.verdict === "EXPIRE") return { verdict: m.verdict, n: obs.length, day: (T - T0) / DAY };
  }
  return { verdict: "OPEN", n: 0, day: days };
}
function championRun(Eng, sc, seed, opt) {
  const days = opt.championDays, gs = games(sc, days, opt.perDay, seed);
  const runs = runTimes(sc, days, seed).filter((_, i) => sc.delayed || i % 4 === 3); /* one run a day (the decision only depends on what has settled) */
  for (const T of runs) {
    const obs = visible(sc, gs, T);
    const m = Eng.harmSequence ? Eng.championMonitor(obs, { sinceMs: T0 }) : Eng.championMonitor(obs.map((o) => o.v));
    if (m.verdict === "ROLLBACK") return { verdict: "ROLLBACK", n: obs.length, day: (T - T0) / DAY };
  }
  return { verdict: "HEALTHY", n: gs.filter((g) => g.at <= runs[runs.length - 1]).length, day: days };
}
function wilsonCI(k, n) { const ci = E.wilson(k, n); return [+ci[0].toFixed(4), +ci[1].toFixed(4)]; }
function median(a) { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; }
function summarize(name, phase, res) {
  const sc = SCENARIOS[name], N = res.length, c = (v) => res.filter((x) => x.verdict === v).length;
  const rb = c("ROLLBACK"), ps = c("PASS"), ex = c("EXPIRE");
  const o = { scenario: name, phase: phase, truth: sc.truth, runs: N, rollback: +(rb / N).toFixed(4), rollbackCI: wilsonCI(rb, N) };
  if (phase === "canary") { o.pass = +(ps / N).toFixed(4); o.passCI = wilsonCI(ps, N); o.expire = +(ex / N).toFixed(4); }
  const dec = res.filter((x) => x.verdict !== "OPEN" && x.verdict !== "HEALTHY");
  o.medianGamesToDecision = median(dec.map((x) => x.n)); o.medianDaysToDecision = median(dec.map((x) => +x.day.toFixed(1)));
  if (sc.truth === "worse" || sc.truth === "changes") o.correctRollback = o.rollback; else o.falseRollback = o.rollback;
  if (phase === "canary") { if (sc.truth === "better") o.improvementDetected = o.pass; else o.falsePromotion = o.pass; }
  o.note = sc.note;
  return o;
}
/* end-to-end: the same canary through advancePromotions on flattened records, proving the shortcut above is exact */
function fullCanary(sc, seed, opt) {
  const days = 60, gs = games(sc, days, opt.perDay, seed), runs = runTimes(sc, days, seed);
  const rec = (g) => ({ id: g.key, league: "l1", eventId: g.key.split("|")[1], eventIdVerified: true, eventIdentityVerified: true, competitionId: "c1", eventDateMs: g.t, capturedAtMs: g.t - 7200e3, teamAName: "A" + g.key, teamBName: "B" + g.key,
    markets: [{ marketKey: "ft", line: 100, side: "OVER", edge: g.edge, baseThreshold: 4.5, decision: g.edge >= 4.5 ? "PLAY" : "NO PLAY", gateClass: g.edge >= 4.5 ? "PLAY" : "THRESHOLD_BLOCK", odds: 1.8, result: g.win ? "WIN" : "LOSS", actualValue: g.win ? 110 : 90, features: { bbBufV: "BB-BUFFER-LINE-V1", bbBufSteps: 0 } }] });
  let reg = { v: 2, updatedAtMs: T0, entries: { "threshold:l1|ft": { key: "threshold:l1|ft", kind: "threshold", scope: "l1|ft", v: 2, champion: null, challenger: { version: 1, fingerprint: E.settingFp("threshold", "l1|ft", { value: 6 }), value: 6, sinceMs: T0 }, championHistory: [], rejected: [], history: [], nextVersion: 2, canaryShare: 0.2, defaultValue: 4.5 } } };
  for (const T of runs) {
    const rows = E.flatten(gs.filter((g) => g.at <= T).map(rec));
    reg = E.advancePromotions(reg, [], rows, { nowMs: T }).registry;
    const e = reg.entries["threshold:l1|ft"];
    if (!e.challenger) return e.champion ? "PASS" : e.lastOutcome === "ROLLED_BACK" ? "ROLLBACK" : "EXPIRE";
  }
  return "OPEN";
}
function simulate(opt) {
  const engines = [["new", E]];
  if (opt.old) engines.push(["old", require(path.resolve(opt.old))]);
  const out = { engine: E.VERSION, seeds: opt.seeds, perDay: opt.perDay, championDays: opt.championDays, monitorPolicy: E.MONITOR_POLICY, canaryPolicy: E.CANARY_POLICY, results: [] };
  for (const [label, Eng] of engines) {
    for (const name of opt.scenarios) {
      const sc = SCENARIOS[name];
      if (opt.phase !== "champion") { const r = []; for (let s = 0; s < opt.seeds; s++) r.push(canaryRun(Eng, sc, 1 + s, opt)); out.results.push(Object.assign({ monitor: label }, summarize(name, "canary", r))); }
      if (opt.phase !== "canary") { const r = []; for (let s = 0; s < opt.seeds; s++) r.push(championRun(Eng, sc, 50001 + s, opt)); out.results.push(Object.assign({ monitor: label }, summarize(name, "champion", r))); }
    }
  }
  if (opt.full) {
    let same = 0, total = 0;
    for (const name of opt.scenarios) for (let s = 0; s < opt.full; s++) { total++; if (fullCanary(SCENARIOS[name], 1 + s, opt) === canaryRun(E, SCENARIOS[name], 1 + s, opt).verdict) same++; }
    out.endToEndAgreement = { seeds: total, identicalVerdicts: same };
  }
  /* the same accumulated evidence checked 10 times: the decision never changes and no PASS look is used twice */
  {
    const sc = SCENARIOS.slightly_better, gs = games(sc, 30, opt.perDay, 7), obs = visible(sc, gs, T0 + 30 * DAY);
    let used = [], verdicts = new Set(), looks = [];
    for (let k = 0; k < 10; k++) { const m = E.canaryMonitor(obs, { practical: 0.005, ageMs: 30 * DAY, looksUsed: used }); used = m.looksUsed; verdicts.add(m.verdict); looks.push(used.length); }
    out.repeatedChecksSameEvidence = { checks: 10, distinctVerdicts: verdicts.size, verdict: Array.from(verdicts)[0], plannedLooksUsedAfterEachCheck: looks };
  }
  return out;
}
function args(argv) {
  const o = { seeds: 1000, perDay: 3, championDays: 365, phase: "both", old: null, full: 0, json: false, scenarios: Object.keys(SCENARIOS) };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--json") o.json = true; else if (k === "--old") o.old = argv[++i]; else if (k === "--phase") o.phase = argv[++i];
    else if (k === "--scenarios") o.scenarios = argv[++i].split(","); else if (k.startsWith("--")) o[k.slice(2)] = Number(argv[++i]);
  }
  return o;
}
if (require.main === module) {
  const o = args(process.argv.slice(2)), r = simulate(o);
  if (o.json) console.log(JSON.stringify(r, null, 2));
  else {
    console.log("Monitoring simulation : " + r.engine + " · " + r.seeds + " seeds · " + r.perDay + " games/day · champion " + r.championDays + " days");
    r.results.forEach((x) => console.log([x.monitor, x.phase, x.scenario].join(" / ") + " : " + JSON.stringify(Object.assign({}, x, { monitor: undefined, phase: undefined, scenario: undefined, note: undefined }))));
    if (r.endToEndAgreement) console.log("end-to-end through advancePromotions: " + JSON.stringify(r.endToEndAgreement));
    console.log("repeated checks on the same evidence: " + JSON.stringify(r.repeatedChecksSameEvidence));
  }
}
module.exports = { simulate, SCENARIOS, games, canaryRun, championRun, fullCanary };
