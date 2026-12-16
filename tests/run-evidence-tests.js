#!/usr/bin/env node
/* BB-EVIDENCE-V1 tests — the unified Evidence Engine.
   Proves, with no network and no storage:
     - the inline copy in index.html is byte-identical to shared/bb-evidence-engine.js
     - statistics: Wilson, Holm, Benjamini–Hochberg, binomial tails, deterministic
       event-clustered bootstrap
     - point-in-time Last-10: a game that STARTED before the cutoff but FINISHED after it is
       excluded; exactly 10 = COMPLETE, 9 = PARTIAL; period windows never use full-game
       scores; competition scoping; target event excluded; no duplicates
     - record quality: post-start captures, grading mismatches, reversed identities are
       QUARANTINED; L5-only series and missing lines are PARTIAL
     - coverage counts unique events separately from market rows
     - the replica projection equals the OMEGA Core Lab coreProj extracted from index.html
     - delta replay of the live baseline reproduces the stored projection exactly
     - a planted real effect is VALIDATED; pure noise is never VALIDATED
     - a planted profitable threshold is found and confirmed; random edges are not
     - NO PLAY reasons are categorized with learnable vs hard-gate flags
     - matchup margin profile shrinks thin samples toward the league base rate
     - promotion moves one stage at a time, hard gates reject, canary rolls back
     - runAll is deterministic for identical inputs */
"use strict";
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const sharedSrc = fs.readFileSync(path.join(root, "shared", "bb-evidence-engine.js"), "utf8");
const indexSrc = fs.readFileSync(path.join(root, "index.html"), "utf8");
const E = require(path.join(root, "shared", "bb-evidence-engine.js"));

let pass = 0, fail = 0;
function t(name, cond, detail) {
  if (cond) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("FAIL  " + name + (detail !== undefined ? " :: " + JSON.stringify(detail) : "")); }
}
const near = (a, b, eps) => Math.abs(a - b) <= (eps == null ? 1e-9 : eps);

/* ---------------------------------------------------------------- sync */
console.log("# inline copy");
{
  const re = /\/\* === BB-EVIDENCE-V1 BEGIN === \*\/[\s\S]*?\/\* === BB-EVIDENCE-V1 END === \*\//;
  const a = sharedSrc.match(re), b = indexSrc.match(re);
  t("shared file has the BB-EVIDENCE-V1 block", !!a);
  t("index.html has the BB-EVIDENCE-V1 block", !!b);
  t("inline block is byte-identical to the shared file", a && b && a[0] === b[0]);
  const job = fs.readFileSync(path.join(root, "tools", "evidence-job.js"), "utf8");
  t("server job runs the same shared engine file", /require\(path\.join\(__dirname, "\.\.", "shared", "bb-evidence-engine\.js"\)\)/.test(job));
}

/* ---------------------------------------------------------------- stats */
console.log("# statistics");
{
  const w = E.wilson(50, 100);
  t("wilson 50/100 brackets 0.5", w[0] < 0.5 && w[1] > 0.5 && near(w[0], 0.4038, 1e-3) && near(w[1], 0.5962, 1e-3), w);
  t("wilson n=0 is [0,1]", E.wilson(0, 0)[0] === 0 && E.wilson(0, 0)[1] === 1);
  const h = E.holm([0.01, 0.04, 0.03, 0.005]);
  t("holm adjusts in order", near(h[3], 0.02) && near(h[0], 0.03) && near(h[2], 0.06) && near(h[1], 0.06), h);
  const bh = E.benjaminiHochberg([0.01, 0.04, 0.03, 0.005]);
  t("BH adjusted values", near(bh[3], 0.02) && near(bh[0], 0.02) && near(bh[2], 0.04) && near(bh[1], 0.04), bh);
  t("binomial lower tail exact (n=10,p=.5,w<=2)", near(E.binomLowerTail(2, 10, 0.5), 56 / 1024, 1e-12));
  t("binomial upper tail exact (n=10,p=.5,w>=8)", near(E.binomUpperTail(8, 10, 0.5), 56 / 1024, 1e-9));
  t("normal CDF accurate", near(E.normCdf(0), 0.5, 1e-7) && near(E.normCdf(1.959964), 0.975, 1e-6) && near(E.normCdf(-1.644854), 0.05, 1e-6));
  const vals = Array.from({ length: 80 }, (_, i) => (i % 7) - 3.2);
  const b1 = E.clusteredBootstrap(vals, { seed: "x" }), b2 = E.clusteredBootstrap(vals, { seed: "x" });
  t("bootstrap deterministic per seed", b1.lo === b2.lo && b1.hi === b2.hi && b1.pNotBetter === b2.pNotBetter);
  t("bootstrap CI contains mean", b1.lo <= b1.mean && b1.mean <= b1.hi);
  const neg = E.clusteredBootstrap(Array.from({ length: 60 }, (_, i) => -1 - (i % 3) * 0.1), { seed: "n" });
  t("clearly negative values -> tiny pNotBetter", neg.pNotBetter < 0.01 && neg.hi < 0);
  t("shrink with n=0 returns parent", E.shrink(0.9, 0, 0.5) === 0.5);
  t("shrink with huge n stays near local", near(E.shrink(0.9, 1e6, 0.5), 0.9, 1e-4));
}

/* ---------------------------------------------------------------- PIT window */
console.log("# point-in-time Last-10");
{
  const H = 3600e3, cutoff = Date.UTC(2026, 9, 10, 18, 0, 0);
  const games = [];
  for (let i = 1; i <= 12; i++) games.push({ id: "g" + i, final: true, scheduledAt: cutoff - i * 2 * 24 * H, scored: 80 + i, allowed: 70 + i, competitionId: "C1", periods: { q3: [20 + i, 18] } });
  /* started 1h before the cutoff, finished after it: MUST be excluded */
  games.push({ id: "late", final: true, scheduledAt: cutoff - 1 * H, scored: 999, allowed: 999, competitionId: "C1" });
  /* started 5h before cutoff, has an actual completion 2.5h later (before cutoff): eligible and newest */
  games.push({ id: "done", final: true, scheduledAt: cutoff - 5 * H, completedAt: cutoff - 2.5 * H, scored: 101, allowed: 99, competitionId: "C1" });
  /* other competition and a non-final game */
  games.push({ id: "cup", final: true, scheduledAt: cutoff - 30 * H, scored: 50, allowed: 50, competitionId: "CUP" });
  games.push({ id: "live", final: false, scheduledAt: cutoff - 40 * H, scored: 10, allowed: 10, competitionId: "C1" });
  const w = E.pointInTimeWindow(games, { cutoffMs: cutoff, competitionId: "C1" });
  t("window has exactly 10 and is COMPLETE", w.n === 10 && w.status === "COMPLETE", w.status);
  t("game finished after cutoff excluded", !w.games.some(g => g.id === "late") && w.excludedReasons.final_not_available_before_cutoff === 1, w.excludedReasons);
  t("actual-completion game included as newest", w.games[0].id === "done" && w.games[0].availabilityBasis === "actual-completion");
  t("other competition excluded", !w.games.some(g => g.id === "cup"));
  t("non-final excluded", !w.games.some(g => g.id === "live"));
  t("scheduled+bound basis recorded", w.games[1].availabilityBasis === "scheduled-start-plus-bound");
  const w9 = E.pointInTimeWindow(games.slice(0, 9), { cutoffMs: cutoff });
  t("9 eligible games = PARTIAL, never padded", w9.status === "PARTIAL" && w9.n === 9);
  const q3 = E.pointInTimeWindow(games, { cutoffMs: cutoff, period: "q3", competitionId: "C1" });
  t("Q3 window uses Q3 rows only (done has no Q3 rows)", q3.games.every(g => g.id !== "done") && q3.scored[0] === 21 && q3.excludedReasons.period_score_missing >= 1, q3.scored);
  const ex = E.pointInTimeWindow(games, { cutoffMs: cutoff, excludeEventId: "done" });
  t("target event excluded", !ex.games.some(g => g.id === "done"));
  t("cutoff required", E.pointInTimeWindow(games, {}).ok === false);
  const dup = E.pointInTimeWindow(games.concat([games[0]]), { cutoffMs: cutoff, competitionId: "C1" });
  t("duplicate game ids counted once", new Set(dup.games.map(g => g.id)).size === dup.games.length);
  t("unknown availability excluded", E.pointInTimeWindow([{ id: "x", final: true, scored: 1, allowed: 1 }], { cutoffMs: cutoff }).excludedReasons.availability_unknown === 1);
}

/* ---------------------------------------------------------------- synthetic batches */
function series10(r, mu) { return Array.from({ length: 10 }, () => Math.round(mu + (r() - 0.5) * 20)); }
function makeBatches(opts) {
  const r = E.rng(E.seedOf(opts.seed));
  const out = [];
  const start = Date.UTC(2026, 0, 1);
  for (let i = 0; i < opts.n; i++) {
    const s = { aS: series10(r, 75 + (r() - 0.5) * 30), aA: series10(r, 75 + (r() - 0.5) * 30), bS: series10(r, 75 + (r() - 0.5) * 30), bA: series10(r, 75 + (r() - 0.5) * 30), aH: [], bH: [] };
    const S = { aS: s.aS, aA: s.aA, bS: s.bS, bA: s.bA, aH: [], bH: [] };
    const base = E.coreProjection(S, "ft", E.LIVE_BASELINE);
    /* hidden = information the market has and the model does not */
    const hidden = opts.hiddenAmp ? (r() - 0.5) * opts.hiddenAmp : 0;
    const truth = (opts.truth ? E.coreProjection(S, "ft", opts.truth) : base) + hidden;
    const noise = () => { let z = 0; for (let k = 0; k < 6; k++) z += r(); return (z - 3) * 8; };
    const actual = Math.round(truth + noise());
    const line = opts.lineFn ? opts.lineFn(base, truth, r) : Math.round(base) + 0.5;
    const edge = base - line;
    const side = edge > 0 ? "OVER" : "UNDER";
    const res = actual === line ? "PUSH" : ((side === "OVER") === (actual > line) ? "WIN" : "LOSS");
    const ev = start + i * 6 * 3600e3;
    out.push({
      id: "B" + i, league: opts.league || "nba", eventId: "E" + i, eventIdVerified: true, eventIdentityVerified: true,
      eventDateMs: ev, capturedAtMs: ev - 3 * 3600e3, competitionId: "C", teamAName: "Team " + (i % 30), teamBName: "Opp " + (i % 29),
      omegaCtx: { series: { ft: s } },
      markets: [{ marketKey: "ft", line, projection: base, baseProjection: base, edge, side, pick: side + " " + line, decision: "PLAY", reason: "", winProbability: 0.55, confidence: "B", odds: opts.priced ? 1.91 : null, result: res, actualValue: actual }]
    });
  }
  return out;
}

/* ---------------------------------------------------------------- record quality */
console.log("# record quality + coverage");
{
  const b = makeBatches({ seed: "q", n: 3 });
  t("clean record is VERIFIED (price optional)", E.classifyRecord(b[0], b[0].markets[0]).status === "VERIFIED", E.classifyRecord(b[0], b[0].markets[0]));
  const late = JSON.parse(JSON.stringify(b[1])); late.capturedAtMs = late.eventDateMs + 1;
  t("post-start capture QUARANTINED", E.classifyRecord(late, late.markets[0]).status === "QUARANTINED");
  const mis = JSON.parse(JSON.stringify(b[1])); mis.markets[0].result = mis.markets[0].result === "WIN" ? "LOSS" : "WIN";
  t("grading mismatch QUARANTINED", E.classifyRecord(mis, mis.markets[0]).reasons.includes("grading_mismatch"));
  const rev = JSON.parse(JSON.stringify(b[1])); rev.homeAwayReversedWarning = true;
  t("reversed identity QUARANTINED", E.classifyRecord(rev, rev.markets[0]).status === "QUARANTINED");
  const l5 = JSON.parse(JSON.stringify(b[2])); Object.keys(l5.omegaCtx.series.ft).forEach(k => { l5.omegaCtx.series.ft[k] = l5.omegaCtx.series.ft[k].slice(0, 5); });
  const c5 = E.classifyRecord(l5, l5.markets[0]);
  t("L5-only inputs are PARTIAL", c5.status === "PARTIAL" && c5.reasons.includes("series_last5_only"), c5);
  const nl = JSON.parse(JSON.stringify(b[2])); nl.markets[0].line = null;
  t("missing line is PARTIAL", E.classifyRecord(nl, nl.markets[0]).reasons.includes("no_market_line"));
  const fo = JSON.parse(JSON.stringify(b[2])); Object.assign(fo.markets[0], { line: null, decision: "NO PLAY", pick: "NO PLAY", side: null, result: "OBSERVED", odds: null });
  const foRow = E.flatten([fo])[0];
  t("line-less OBSERVED NO PLAY counts for accuracy, never for betting", foRow.observed === true && foRow.settled === false && foRow.forecastOnly === true && foRow.quality !== "QUARANTINED", foRow);
  const legacy = JSON.parse(JSON.stringify(b[2])); legacy.id = "LEG"; delete legacy.omegaCtx; legacy.source = "legacy-tracker-import";
  const recon = JSON.parse(JSON.stringify(b[2])); recon.id = "RECON"; recon.reconstructed = true; recon.reconstruction = { version: "BB-L10-RECONSTRUCT-V4" };
  const pickA = E.flatten([recon, legacy]).find(r => r.market === "ft"), pickB = E.flatten([legacy, recon]).find(r => r.market === "ft");
  t("a reconstructed Last-10 record beats the series-less legacy record of the same prediction (either order)", !!pickA.series && pickA.reconstructed === true && !!pickB.series && pickB.reconstructed === true);
  const reconOld = JSON.parse(JSON.stringify(recon)); reconOld.reconstruction = { version: "BB-L10-RECONSTRUCT-V3" };
  const pickOld = E.flatten([reconOld, legacy]).find(r => r.market === "ft");
  t("a rebuild older than V4 (overtime-inclusive or later-game leak) is ignored; the legacy record stays in use", !!pickOld && pickOld.reconstructed === false && !pickOld.series);
  const reconSlim = { reconstructed: true, reconstructionVersion: "BB-L10-RECONSTRUCT-V4", markets: recon.markets, eventKey: recon.eventKey, eventDateMs: recon.eventDateMs, capturedAtMs: recon.capturedAtMs, omegaCtx: recon.omegaCtx, league: recon.league, teamAName: recon.teamAName, teamBName: recon.teamBName };
  t("a slimmed V4 rebuild (evidence job) is still accepted", E.flatten([reconSlim]).some(r => r.reconstructed === true));
  /* store times in seconds must cut exactly like milliseconds (the 2026-12-14 leak) */
  const H = 3600e3, P = Date.UTC(2026, 10, 20, 18);
  const sec = [{ id: "before", scheduledAt: (P - 30 * H) / 1000, final: true, scored: 90, allowed: 80 }, { id: "after", scheduledAt: (P + 30 * H) / 1000, final: true, scored: 140, allowed: 60 }, { id: "tooLate", scheduledAt: (P - 2 * H) / 1000, final: true, scored: 120, allowed: 70 }];
  const w = E.pointInTimeWindow(sec, { cutoffMs: P, n: 10 });
  t("times in seconds: a game played after the prediction never enters the window", w.games.length === 1 && w.games[0].id === "before", w);
  const wms = E.pointInTimeWindow(sec.map(g => Object.assign({}, g, { scheduledAt: g.scheduledAt * 1000 })), { cutoffMs: P, n: 10 });
  t("times in seconds and in milliseconds give the same window", JSON.stringify(w.games.map(g => g.id)) === JSON.stringify(wms.games.map(g => g.id)));
  t("no date and no id is UNREPAIRABLE", E.classifyRecord({ capturedAtMs: 1 }, { marketKey: "ft" }).status === "UNREPAIRABLE");

  /* coverage: one game with 3 markets = 1 event, 3 rows; a re-run of the same event keeps only the latest */
  const g = makeBatches({ seed: "c", n: 1 })[0];
  g.markets.push(Object.assign({}, g.markets[0], { marketKey: "team_a" }), Object.assign({}, g.markets[0], { marketKey: "h1" }));
  const rerun = JSON.parse(JSON.stringify(g)); rerun.id = "rerun"; rerun.capturedAtMs += 1000; rerun.markets[0].projection = 1;
  const rows = E.flatten([g, rerun]);
  t("re-run of same event+market deduplicated to latest", rows.length === 3 && rows.find(x => x.market === "ft").projection === 1, rows.length);
  const live = JSON.parse(JSON.stringify(g)); live.id = "inplay"; live.capturedAtMs = g.eventDateMs + 600000; live.markets[0].projection = 2;
  const rowsLive = E.flatten([g, rerun, live]);
  t("a re-run after tip-off never displaces the last pregame capture", rowsLive.find(x => x.market === "ft").projection === 1 && rowsLive.find(x => x.market === "ft").quality !== "QUARANTINED");
  const onlyLive = E.flatten([live]);
  t("an in-game-only capture is kept but QUARANTINED", onlyLive.find(x => x.market === "ft").quality === "QUARANTINED");
  const cov = E.coverageMatrix(rows);
  t("coverage counts 1 unique event across 3 rows", cov.totals.uniqueEvents === 1 && cov.totals.rows === 3);
  t("coverage has league and competition scopes", cov.scopes.some(s => s.level === "league") && cov.scopes.some(s => s.level === "competition"));
}

/* ---------------------------------------------------------------- replica parity with OMEGA */
console.log("# replay");
{
  const m = indexSrc.match(/function coreProj\(s, wOff, hCap, rho, marketKey\) \{[\s\S]*?return A \+ B;\n\}\n/);
  t("OMEGA coreProj found in index.html", !!m);
  if (m) {
    const omega = new Function("mean", "BB_LIVE_FORM_WINDOW", m[0] + "\nreturn coreProj;")(a => a.reduce((x, y) => x + y, 0) / a.length, 10);
    const r = E.rng(7);
    let maxDiff = 0;
    for (let i = 0; i < 400; i++) {
      const s = { aS: series10(r, 80), aA: series10(r, 78), bS: series10(r, 76), bA: series10(r, 82), aH: i % 2 ? series10(r, 80).slice(0, 3 + (i % 7)) : [], bH: [] };
      s.bH = s.aH.map(v => v - 4);
      const cfg = { window: 10, wOff: [0.3, 0.5, 0.7][i % 3], hCap: [0, 0.35, 0.5][i % 3], lam: 0 };
      ["ft", "team_a", "team_b", "winner"].forEach(mk => {
        const a = omega(s, cfg.wOff, cfg.hCap, 1, mk), b = E.coreProjection(s, mk, cfg);
        maxDiff = Math.max(maxDiff, Math.abs(a - b));
      });
    }
    t("flat replica equals the OMEGA coreProj mirror at the live 10-game window (400 cases x 4 markets)", maxDiff < 1e-9, maxDiff);
  }
  /* The replica's per-side mean must equal the LIVE bbL10RecencyBlendMean shipped in index.html. */
  const lm = indexSrc.match(/function bbL10RecencyBlendMean\(values, league, market\) \{[\s\S]*?\nreturn blended;\n\}\n/);
  t("live bbL10RecencyBlendMean found in index.html", !!lm);
  if (lm) {
    const r = E.rng(11);
    let maxDiff = 0;
    [0, 0.7, 0.8, 0.9].forEach(lam => {
      const live = new Function("bbStrictFinite", "bbRecencyBlendLambdaFor", lm[0] + "\nreturn bbL10RecencyBlendMean;")(v => typeof v === "number" && isFinite(v), () => lam);
      for (let i = 0; i < 200; i++) {
        const v = series10(r, 80).slice(0, 1 + (i % 10));
        maxDiff = Math.max(maxDiff, Math.abs(live(v, "nba", "ft") - E.recencyBlendMean(v, lam)));
      }
    });
    t("replica mean equals the live Last-10 recency blend (800 cases, lambda 0/0.7/0.8/0.9)", maxDiff < 1e-9, maxDiff);
  }
  t("live baseline is the Last-10 window with lambda 0.8", E.LIVE_BASELINE.window === 10 && E.LIVE_BASELINE.lam === 0.8);
  t("index.html declares the live window as 10", /var BB_LIVE_FORM_WINDOW = 10;/.test(indexSrc));
  const b = makeBatches({ seed: "d", n: 5 });
  const rows = E.flatten(b);
  t("delta replay of the live baseline reproduces stored projection", rows.every(r => near(E.deltaReplay(r, E.LIVE_BASELINE), r.baseProjection, 1e-9)));
  const par = E.replayParity(rows);
  t("parity 100% when stored projection is the replica", par.ft && par.ft.rate === 1);
}

/* ---------------------------------------------------------------- projection lab */
console.log("# projection experiments");
{
  const truth = { window: 5, wOff: 0.7, hCap: 0.35, lam: 0 };
  const real = E.projectionExperiment(E.flatten(makeBatches({ seed: "real", n: 420, truth })), "nba|ft");
  t("planted effect (L5 flat, 70/30 vs live L10) is VALIDATED", real.status === "VALIDATED", { status: real.status, reasons: real.reasons, cand: real.candidate });
  t("chosen candidate uses the planted 5-game window", real.candidateCfg && real.candidateCfg.window === 5, real.candidate);
  let falseValidated = 0;
  for (let k = 0; k < 6; k++) {
    const noise = E.projectionExperiment(E.flatten(makeBatches({ seed: "noise" + k, n: 300 })), "noise|ft");
    if (noise.status === "VALIDATED") falseValidated++;
  }
  t("pure noise never VALIDATED (6 independent datasets)", falseValidated === 0, falseValidated);
  const small = E.projectionExperiment(E.flatten(makeBatches({ seed: "small", n: 40 })), "tiny|ft");
  t("40 events -> INSUFFICIENT_EVIDENCE", small.status === "INSUFFICIENT_EVIDENCE");
  const mid = E.projectionExperiment(E.flatten(makeBatches({ seed: "real", n: 130, truth })), "mid|ft");
  t("real effect on 130 events (< validation tier 150) is never VALIDATED", mid.status !== "VALIDATED" && mid.events < E.TIERS.validation, { status: mid.status, events: mid.events, reasons: mid.reasons });
  const sp = E.chronoSplit(E.flatten(makeBatches({ seed: "sp", n: 100 })));
  const maxTrain = Math.max(...sp.train.map(r => r.eventMs)), minVal = Math.min(...sp.validation.map(r => r.eventMs)), maxVal = Math.max(...sp.validation.map(r => r.eventMs)), minFwd = Math.min(...sp.forward.map(r => r.eventMs));
  t("chronological split: train < validation < forward", maxTrain < minVal && maxVal < minFwd && sp.train.length === 60 && sp.validation.length === 20 && sp.forward.length === 20);
}

/* ---------------------------------------------------------------- threshold lab */
console.log("# threshold experiments");
{
  /* A sharp market: usually the line sits on the truth (which includes information the model
     lacks), so small model edges are noise. Sometimes (30%) the line is stale by 7-10 points,
     and only then is the model's large edge real. */
  const lineFn = (base, truth, r) => {
    if (r() < 0.3) { const off = 7 + r() * 3; return Math.round(truth + (r() < 0.5 ? -off : off)) + 0.5; }
    return Math.round(truth + (r() - 0.5)) + 0.5;
  };
  const truth = { window: 10, wOff: 0.5, hCap: 0.35, lam: 0.8 };
  const res = E.thresholdExperiment(E.flatten(makeBatches({ seed: "thr", n: 900, truth, lineFn, priced: true, hiddenAmp: 8 })), "nba|ft");
  /* real edges in this world are >= ~3 points (stale by 7-10, minus up to 4 of hidden info) */
  /* Sharp-line edges (|edge| <= 4) are zero-EV noise here; stale-line edges (>= 3) are the profit. Thresholds
     2..4 differ by ~1% of total profit, so sampling decides among them; 0..1.5 must never win. */
  t("threshold lab skips the pure-noise region and picks 2..7", res.chosenThreshold >= 2 && res.chosenThreshold <= 7, { chosen: res.chosenThreshold, curve: res.trainCurve && res.trainCurve.slice(2, 14) });
  t("chosen threshold is profitable on unseen validation games", res.validation && res.validation.roi > 0.2, res.validation);
  t("threshold lab VALIDATED on unseen data at actual prices", res.status === "VALIDATED", { status: res.status, reasons: res.reasons, val: res.validation, fwd: res.forward });
  let flatValidated = 0;
  for (let k = 0; k < 5; k++) {
    /* model has no information: the market line always sits on the truth */
    const flat = E.thresholdExperiment(E.flatten(makeBatches({ seed: "flat" + k, n: 600, hiddenAmp: 16, lineFn: (b, tr, r) => Math.round(tr + (r() - 0.5)) + 0.5, priced: true })), "x|ft");
    if (flat.status === "VALIDATED") flatValidated++;
  }
  t("edges without information never VALIDATED (5 datasets)", flatValidated === 0, flatValidated);
  t("unpriced data can never be VALIDATED (reference price only)", E.thresholdExperiment(E.flatten(makeBatches({ seed: "thr", n: 900, truth, lineFn, hiddenAmp: 8 })), "nba|ft").status !== "VALIDATED");
}

/* ---------------------------------------------------------------- calibration, EV, NO PLAY */
console.log("# calibration, EV, NO PLAY");
{
  t("break-even at 1.60 is 62.5%", near(E.breakEven(1.6), 0.625));
  t("EV of 60% at 1.60 is -4%", near(E.expectedValue(0.6, 1.6), -0.04, 1e-12));
  t("EV of 60% at 1.90 is +14%", near(E.expectedValue(0.6, 1.9), 0.14, 1e-12));
  const nv = E.noVig(1.91, 1.91);
  t("no-vig of a 1.91/1.91 market is 50/50", near(nv.over, 0.5) && nv.overround > 0.04);
  const rows = E.flatten(makeBatches({ seed: "cal", n: 200 }));
  const cal = E.calibrationLab(rows);
  t("calibration produces Brier, log loss, ECE and grade table", cal.n === 200 && cal.brier > 0 && cal.logLoss > 0 && cal.ece >= 0 && cal.grades.length === 1);
  t("categorize threshold reason as learnable", E.categorizeReason("Edge 3.1 did not clear threshold 6").id === "THRESHOLD" && E.categorizeReason("did not clear").learnable === true);
  t("categorize identity reason as hard gate", E.categorizeReason("team identity mismatch").learnable === false);
  t("categorize brain veto", E.categorizeReason("Brain veto — validated trap Team · x").id === "BRAIN_VETO");
  const np = E.flatten(makeBatches({ seed: "np", n: 80 })).map(r => Object.assign(r, { decision: "NO PLAY", reason: "edge below required threshold" }));
  const lab = E.noPlayLab(np);
  t("NO PLAY lab grades blocked picks counterfactually", lab.length === 1 && lab[0].category === "THRESHOLD" && lab[0].gradable > 70);
}

/* ---------------------------------------------------------------- memory + forensics */
console.log("# memory + forensics");
{
  const games = [];
  for (let i = 0; i < 3; i++) games.push({ home: "Chicago Bulls", away: "Houston", homeScore: 120, awayScore: 100 });
  for (let i = 0; i < 200; i++) games.push({ home: "X" + i, away: "Y" + i, homeScore: 100 + (i % 30), awayScore: 100 });
  const p = E.matchupMarginProfile(games, "Chicago Bulls", "Houston", { ks: [15] });
  t("3 meetings flagged TOO_FEW_MEETINGS", p.reliability === "TOO_FEW_MEETINGS" && p.meetings === 3);
  t("P(margin>=15) shrinks well below the raw 100%", p.thresholds[0].raw === 1 && p.thresholds[0].shrunk < 0.6, p.thresholds[0]);
  const rows = E.flatten(makeBatches({ seed: "f", n: 120 }));
  const prof = E.residualProfile(rows);
  t("residual profile has bias CI and SD", Array.isArray(prof.biasCI) && prof.residualSd > 0);
  const f = E.forensics(rows[0], { scopeResidualSd: prof.residualSd, scopeBias: prof.bias, scopeBiasCI: prof.biasCI });
  t("forensics always declares missing pace/efficiency data honestly", f.findings.some(x => x.label === "DATA_MISSING" && /possessions/.test(x.cause)));
  const mem = E.teamMarketMemory(rows);
  t("team-market memory produces shrunk rates", mem.length > 0 && mem.every(m => m.shrunkRate >= 0 && m.shrunkRate <= 1));
}

/* ---------------------------------------------------------------- governance */
console.log("# promotion + canary");
{
  const P = E.PROMOTION;
  t("hard gate failure rejects", E.evaluatePromotion({ hardGatesOk: false, forecast: "VALIDATED" }).status === P.REJECTED);
  t("RESEARCH -> VALIDATED only when every dimension passes", E.evaluatePromotion({ forecast: "VALIDATED", betting: "NOT_APPLICABLE" }).status === P.VALIDATED);
  t("RESEARCH stays PROMISING on early signal", E.evaluatePromotion({ forecast: "PROMISING", betting: "NOT_APPLICABLE" }).status === P.PROMISING);
  t("calibration worse blocks validation", E.evaluatePromotion({ forecast: "VALIDATED", betting: "NOT_APPLICABLE", calibrationNotWorse: false }).status !== P.VALIDATED);
  t("VALIDATED never skips to CHAMPION", E.evaluatePromotion({ current: P.VALIDATED, authorizedForChampion: true }).status === P.VALIDATED);
  t("VALIDATED -> CANARY needs authorization", E.evaluatePromotion({ current: P.VALIDATED, authorizedForCanary: true }).status === P.CANARY);
  t("CANARY -> CHAMPION on pass + authorization", E.evaluatePromotion({ current: P.CANARY, canary: { verdict: "PASS" }, authorizedForChampion: true }).status === P.CHAMPION);
  t("CHAMPION -> ROLLED_BACK on deterioration", E.evaluatePromotion({ current: P.CHAMPION, monitor: { verdict: "ROLLBACK" } }).status === P.ROLLED_BACK);
  t("canary collecting below min events", E.canaryMonitor([1, 2, 3]).verdict === "COLLECTING");
  t("canary rolls back when candidate clearly worse", E.canaryMonitor(Array.from({ length: 60 }, (_, i) => 1 + (i % 5) * 0.1)).verdict === "ROLLBACK");
  t("canary passes when candidate better", E.canaryMonitor(Array.from({ length: 60 }, (_, i) => -1 - (i % 5) * 0.1)).verdict === "PASS");
  t("eight hard gates declared", E.HARD_GATES.length === 8);
}

/* ---------------------------------------------------------------- full run */
console.log("# slim transport + shadow veto");
{
  const b = makeBatches({ seed: "slim", n: 70 });
  b.forEach((x, i) => { x.fixtureMeta = { huge: "x".repeat(500) }; if (i % 2) x.markets[0].features = { bbBrShadowVeto: "validated trap Team|x|ft|OVER", other: 1 }; });
  const slim = b.map(E.slimBatch);
  const a = E.runAll(b, { nowMs: 1 }), c = E.runAll(slim, { nowMs: 1 });
  a.runtimeMs = c.runtimeMs = 0;
  t("runAll(slim) === runAll(full)", JSON.stringify(a) === JSON.stringify(c));
  t("slim drops unused heavy fields", !("fixtureMeta" in slim[0]) && JSON.stringify(slim[0]).length < JSON.stringify(b[0]).length);
  t("shadow veto lab counts flagged picks", c.shadowVeto.flagged === 35 && c.shadowVeto.settledDecisive > 30 && typeof c.shadowVeto.verdict === "string", c.shadowVeto);
  t("threshold map accepted", E.runAll(b, { nowMs: 1, currentThreshold: { "nba|ft": 6 } }).experiments.find(e => e.experiment === "edge_threshold" && e.scope === "nba|ft").currentThreshold === 6);
}

console.log("# runAll");
{
  const batches = makeBatches({ seed: "all", n: 150 }).concat(makeBatches({ seed: "all2", n: 90, league: "germany_bbl" }));
  const a = E.runAll(batches, { nowMs: 1 }), b = E.runAll(batches, { nowMs: 1 });
  a.runtimeMs = b.runtimeMs = 0;
  t("runAll deterministic", JSON.stringify(a) === JSON.stringify(b));
  t("runAll has every section", ["coverage", "replayParity", "experiments", "calibration", "noPlay", "residuals", "teamMarketMemory", "forensics"].every(k => k in a));
  t("runAll experiments cover league scopes", a.experiments.some(e => e.scope === "nba|ft") && a.experiments.some(e => e.scope === "germany_bbl|ft"));
  t("runAll states the only live path is the promotion registry", /ONLY through the promotion registry/.test(a.liveEffect) && a.promotions && a.promotions.v === 1);
}

console.log("# live promotion (CANARY -> CHAMPION / ROLLED_BACK)");
{
  /* Planted real effect: L5 flat 70/30 beats the live L10 blend. */
  const truth = { window: 5, wOff: 0.7, hCap: 0.35, lam: 0 };
  const hist = makeBatches({ seed: "promo-hist", n: 420, truth });
  const t0 = hist[hist.length - 1].eventDateMs + 3600e3;
  const r1 = E.runAll(hist, { nowMs: t0 });
  const canary = r1.promotions.entries["projection:nba|ft"];
  t("VALIDATED evidence becomes a CANARY", canary && canary.state === "CANARY" && canary.cfg.window === 5 && canary.canaryShare === 0.2, canary && canary.state);
  t("promotion carries a plain-language explanation", canary && /cut absolute error by/.test(canary.explanation) && r1.promotionChanges.some(c => c.to === "CANARY"));
  /* deterministic arms: ~20% canary, identical on every call */
  let arms = 0; for (let i = 0; i < 2000; i++) if (E.canaryArm("ev" + i) === "CANARY") arms++;
  t("canary arm is ~20% and deterministic", arms > 340 && arms < 460 && E.canaryArm("ev7") === E.canaryArm("ev7"), arms);
  const lp = E.livePromotionFor(r1.promotions, "nba", "ft", "E-some-event");
  t("live lookup returns the canary cfg or null (control, no previous champion)", lp === null || (lp.arm === "CANARY" && lp.cfg.window === 5));
  t("other leagues are untouched", E.livePromotionFor(r1.promotions, "euroleague", "ft", "x") === null || r1.promotions.entries["projection:ALL|ft"]);
  /* Fresh games keep confirming -> CHAMPION */
  const fresh = makeBatches({ seed: "promo-fresh", n: 120, truth }).map((b, i) => Object.assign(b, { id: "F" + i, eventId: "F" + i, eventDateMs: t0 + (i + 1) * 3600e3, capturedAtMs: t0 + (i + 1) * 3600e3 - 600e3 }));
  const r2 = E.runAll(hist.concat(fresh), { nowMs: t0 + 200 * 3600e3, promotions: r1.promotions });
  const champ = r2.promotions.entries["projection:nba|ft"];
  t("canary confirmed on >= 40 fresh games becomes CHAMPION", champ.state === "CHAMPION" && champ.monitor && champ.monitor.verdict === "PASS", champ && { s: champ.state, m: champ.monitor });
  const r2b = E.runAll(hist.concat(fresh), { nowMs: t0 + 201 * 3600e3, promotions: r2.promotions });
  t("the next run compares candidates against the champion, which stays champion", r2b.experiments.find(e => e.scope === "nba|ft" && e.experiment === "projection_blend").baseline === E.cfgId(champ.cfg) && r2b.promotions.entries["projection:nba|ft"].state === "CHAMPION");
  /* The world reverts (old live formula is right again) -> rollback */
  const worse = makeBatches({ seed: "promo-worse", n: 160, truth: E.LIVE_BASELINE }).map((b, i) => Object.assign(b, { id: "W" + i, eventId: "W" + i, eventDateMs: t0 + 300 * 3600e3 + (i + 1) * 3600e3, capturedAtMs: t0 + 300 * 3600e3 + (i + 1) * 3600e3 - 600e3 }));
  const r3 = E.runAll(hist.concat(fresh, worse), { nowMs: t0 + 600 * 3600e3, promotions: r2.promotions });
  const rb = r3.promotions.entries["projection:nba|ft"];
  t("champion significantly worse on fresh games is ROLLED_BACK", rb.state === "ROLLED_BACK", rb && { s: rb.state, m: rb.monitor });
  t("a rolled-back scope is no longer applied live", E.livePromotionFor(r3.promotions, "nba", "ft", "any") === null);
  /* Noise never reaches live */
  let noisePromoted = 0;
  for (let k = 0; k < 4; k++) {
    const rn = E.runAll(makeBatches({ seed: "promo-noise" + k, n: 300 }), { nowMs: Date.UTC(2027, 0, 1) });
    if (Object.keys(rn.promotions.entries).length) noisePromoted++;
  }
  t("pure noise never creates a live promotion (4 datasets)", noisePromoted === 0, noisePromoted);
  /* Replay honours the setting that was live for a pick */
  const row = E.flatten([hist[0]])[0];
  const cfg = { window: 5, wOff: 0.7, hCap: 0.35, lam: 0 };
  const applied = Object.assign({}, row, { baseProjection: row.baseProjection + E.coreProjection(row.series, "ft", cfg) - E.coreProjection(row.series, "ft", E.LIVE_BASELINE), liveCfg: cfg });
  t("replay of a promoted pick subtracts the live setting it used", near(E.deltaReplay(applied, E.LIVE_BASELINE), row.baseProjection, 1e-9) && near(E.deltaReplay(applied, cfg), applied.baseProjection, 1e-9));
}

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
