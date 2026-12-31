/* BB-LEARNER-COMPLETION-V3 regression tests (Operation Godfather, post-repair completion, 21 Dec 2026).
   Each block guards one defect confirmed after the v2 repair (docs/learner-completion-2026-12-21.md). Synthetic, seeded
   records only; nothing is fetched. Run: node tests/bb-learner-completion.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url);
import path from "path";
import { fileURLToPath } from "url";
const E = require("../shared/bb-evidence-engine.js");
const AP = require("../tools/autopause-sim.js");
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(2 * Math.PI * r()); }
const DAY = 864e5, T0 = Date.UTC(2026, 2, 1);
/* a per-game loss-difference stream: n games, 3 a day, mean mu, +-0.45 noise */
function stream(n, mu, seed) { const r = rng(seed); return Array.from({ length: n }, (_, i) => ({ v: mu + (r() < 0.5 ? -1 : 1) * 0.45, t: T0 + Math.floor(i / 3) * DAY + (i % 3) * 3 * 3600e3 })); }

/* ---------- D1: repeated harm looks no longer inflate false rollbacks (canary and champion) ---------- */
{
  let falseRb = 0, betterRb = 0, harmCaught = 0; const R = 200;
  for (let s = 0; s < R; s++) {
    const eq = stream(1500, 0, 100 + s), bt = stream(1500, -0.02, 900 + s), hm = stream(1500, 0.08, 1700 + s);
    let a = false, b = false, c = false;
    for (let n = 20; n <= 1500; n += 20) {
      if (!a && E.championMonitor(eq.slice(0, n), { sinceMs: T0 }).verdict === "ROLLBACK") a = true;
      if (!b && E.championMonitor(bt.slice(0, n), { sinceMs: T0 }).verdict === "ROLLBACK") b = true;
      if (!c && E.championMonitor(hm.slice(0, n), { sinceMs: T0 }).verdict === "ROLLBACK") c = true;
    }
    falseRb += a; betterRb += b; harmCaught += c;
  }
  ok(falseRb / R <= 0.05, "an EQUAL champion checked 75 times over 1,500 games is rolled back in <= 5% of runs (" + falseRb + "/" + R + "; v2: ~37%)");
  ok(betterRb / R <= 0.02, "a BETTER champion is (almost) never rolled back (" + betterRb + "/" + R + "; v2: ~15%)");
  ok(harmCaught / R >= 0.95, "a materially worse champion is still rolled back (" + harmCaught + "/" + R + ")");
  let canRb = 0;
  for (let s = 0; s < R; s++) { const d = stream(300, 0, 5000 + s); let used = [], rb = false; for (let n = 10; n <= 300 && !rb; n += 10) { const m = E.canaryMonitor(d.slice(0, n), { practical: 0.005, looksUsed: used }); used = m.looksUsed; if (m.verdict === "ROLLBACK") rb = true; } canRb += rb; }
  ok(canRb / R <= 0.05, "an equal canary checked every 10 games is rolled back in <= 5% (" + canRb + "/" + R + "; v2: ~25%)");
  const m = E.harmSequence(stream(400, 0.3, 3), {});
  ok(m.harm === true && m.lower > 0, "a clearly harmful stream is flagged by the always-valid bound");
}
/* ---------- D1b: dependence: same-day games share a shock -> the bound widens ---------- */
{
  const r = rng(9), iid = [], clustered = [];
  for (let d = 0; d < 60; d++) { const shock = gauss(r) * 0.4; for (let g = 0; g < 5; g++) { const e = gauss(r) * 0.2; iid.push({ v: e, t: T0 + d * DAY + g * 3600e3 }); clustered.push({ v: shock + e, t: T0 + d * DAY + g * 3600e3 }); } }
  const plain = clustered.map((o, i) => ({ v: o.v, t: T0 + i * DAY })); /* same values, every game its own day */
  const a = E.harmSequence(clustered, {}), b = E.harmSequence(plain, {});
  ok(a.radius > b.radius * 1.3, "day-clustered variance widens the bound when same-day games move together (" + a.radius + " vs " + b.radius + ")");
  ok(E.harmSequence(iid, {}).clusters === 60, "clusters are UTC days");
}
/* ---------- D2: planned PASS looks are used once; delayed runs and repeated checks are handled ---------- */
{
  const d = stream(100, -0.05, 11);
  const m1 = E.canaryMonitor(d.slice(0, 45), { practical: 0.005, looksUsed: [] });
  ok(JSON.stringify(m1.looksUsed) === "[40]", "first run past 40 games uses look 40 only: " + JSON.stringify(m1.looksUsed));
  const m2 = E.canaryMonitor(d.slice(0, 45), { practical: 0.005, looksUsed: m1.looksUsed });
  ok(JSON.stringify(m2.looksUsed) === "[40]" && m2.verdict === m1.verdict && !m2.lastLook, "the same evidence checked again spends no new look and gives the same verdict");
  const m3 = E.canaryMonitor(d.slice(0, 95), { practical: 0.005, looksUsed: [] });
  ok(m3.verdict === "PASS" ? m3.alpha === 0.02 : (m3.lastLook && m3.lastLook.alpha === 0.02), "a delayed run reaching looks 40 and 80 at once tests once with their summed alpha 2 x 0.05/5");
  const m4 = E.canaryMonitor(stream(120, 0, 12), { practical: 0.005, looksUsed: [40, 80], ageMs: 121 * DAY });
  ok(m4.verdict === "EXPIRE" && JSON.stringify(m4.looksUsed) === "[40,80,150,300,600]", "an expiring canary spends its unused looks on one final test, then expires: " + m4.verdict + " " + JSON.stringify(m4.looksUsed));
  /* stateless call (no ledger) replays every planned look on its own prefix, as before */
  ok(E.canaryMonitor(stream(120, -0.4, 13), { practical: 0.005 }).verdict === "PASS", "stateless call still passes a clearly better canary");
}
/* ---------- D2b: through the registry: looks persist between runs; first promotion and replacement ---------- */
function thrRec(i, edge, win, start, league) {
  const ev = start + (i + 1) * 6 * 3600e3, lg = league || "l1";
  return { id: lg + "f" + i, league: lg, eventId: String(800000 + i), eventIdVerified: true, eventIdentityVerified: true, competitionId: "c" + lg, eventDateMs: ev, capturedAtMs: ev - 7200e3, teamAName: lg + "A" + i, teamBName: lg + "B" + i,
    markets: [{ marketKey: "ft", line: 100, side: "OVER", edge: edge, baseThreshold: 4, decision: edge >= 4 ? "PLAY" : "NO PLAY", gateClass: edge >= 4 ? "PLAY" : "THRESHOLD_BLOCK", odds: 1.8, result: win ? "WIN" : "LOSS", actualValue: win ? 110 : 90 }] };
}
{
  const r = rng(21), recs = [];
  for (let i = 0; i < 200; i++) { const e = 2 + r() * 8; recs.push(thrRec(i, e, r() < (e >= 6 ? 0.56 : 0.556), T0)); }
  const rows = E.flatten(recs);
  let reg = { v: 2, updatedAtMs: T0, entries: { "threshold:l1|ft": { key: "threshold:l1|ft", kind: "threshold", scope: "l1|ft", v: 2, champion: null, challenger: { version: 1, fingerprint: E.settingFp("threshold", "l1|ft", { value: 6 }), value: 6, sinceMs: T0 }, championHistory: [], rejected: [], history: [], nextVersion: 2, canaryShare: 0.2, defaultValue: 4 } } };
  const r1 = E.advancePromotions(reg, [], rows.slice(0, 50), { nowMs: T0 + 13 * DAY }).registry;
  const used1 = r1.entries["threshold:l1|ft"].challenger && r1.entries["threshold:l1|ft"].challenger.passLooksUsed;
  const r2 = E.advancePromotions(r1, [], rows.slice(0, 50), { nowMs: T0 + 13.25 * DAY }).registry;
  const used2 = r2.entries["threshold:l1|ft"].challenger && r2.entries["threshold:l1|ft"].challenger.passLooksUsed;
  ok(JSON.stringify(used1) === "[40]" && JSON.stringify(used2) === "[40]", "the look ledger is stored on the challenger and a re-run on the same games does not re-spend it");
  ok(E.validateRegistry(r2).ok, "the registry with the new monitor state still validates");
  /* first-ever promotion: a clearly better challenger becomes champion with the default as its predecessor */
  const good = []; for (let i = 0; i < 200; i++) { const e = 2 + r() * 8; good.push(thrRec(i, e, r() < (e >= 6 ? 0.6 : e >= 4 ? 0.3 : 0.5), T0)); }
  let g = reg; for (let k = 1; k <= 60; k++) { g = E.advancePromotions(g, [], E.flatten(good.filter((x) => x.eventDateMs <= T0 + k * DAY)), { nowMs: T0 + k * DAY + 3600e3 }).registry; if (!g.entries["threshold:l1|ft"].challenger) break; }
  const ge = g.entries["threshold:l1|ft"];
  ok(ge.champion && ge.champion.value === 6 && ge.champion.predecessor && ge.champion.predecessor.setting.value === 4, "first-time promotion: v1 becomes champion, default 4 recorded as predecessor");
  /* replacement of an established champion: champion 5 (pred 4), challenger 6 proven better -> 6 champion, 5 archived */
  const est = JSON.parse(JSON.stringify(reg)); const ee = est.entries["threshold:l1|ft"];
  ee.champion = { version: 1, fingerprint: E.settingFp("threshold", "l1|ft", { value: 5 }), value: 5, sinceMs: T0 - 90 * DAY, predecessor: { version: null, fingerprint: null, setting: { value: 4 } } };
  ee.challenger.version = 2; ee.nextVersion = 3;
  let h = est; for (let k = 1; k <= 60; k++) { h = E.advancePromotions(h, [], E.flatten(good.filter((x) => x.eventDateMs <= T0 + k * DAY)), { nowMs: T0 + k * DAY + 3600e3 }).registry; if (!h.entries["threshold:l1|ft"].challenger) break; }
  const he = h.entries["threshold:l1|ft"];
  ok(he.champion && he.champion.version === 2 && he.championHistory.some((x) => x.version === 1 && x.ended === "REPLACED") && he.champion.predecessor.version === 1, "replacement: established champion v1 archived exactly, v2 champion with v1 as predecessor");
}
/* ---------- D3: one game is never counted twice ---------- */
{
  const base = thrRec(1, 7, true, T0);
  const dupUnverified = Object.assign({}, base, { id: "dup", eventId: "other-key-1", eventIdVerified: false, eventKey: "l1|A-B-2026", capturedAtMs: base.capturedAtMs - 3600e3 });
  const rows = E.flatten([base, dupUnverified]);
  ok(rows.length === 1 && rows[0].eventKey === "l1|800001", "the same game under two event keys (same league, teams, day) is one row: " + rows.map((x) => x.eventKey).join(","));
  const alias = Object.assign(JSON.parse(JSON.stringify(base)), { id: "alias", league: "l1-alias", eventId: "999" });
  ok(E.flatten([base, alias]).length === 1, "a league alias with the same final for the same game is merged");
  const women = JSON.parse(JSON.stringify(alias)); women.markets[0].actualValue = 90; women.markets[0].result = "LOSS";
  ok(E.flatten([base, women]).length === 2, "same-named teams in another league with a different final are two games");
  const two = JSON.parse(JSON.stringify(base)); two.markets.push(Object.assign({}, two.markets[0], { marketKey: "h1", line: 50, actualValue: 55 }));
  const d = E.freshDiffs(E.flatten([two]), "threshold", "l1|ft", { value: 6 }, { value: 4 }, 0);
  ok(d.length === 1, "monitoring takes one value per game");
}
/* ---------- D4: Last-5 only; no other window exists or can be judged ---------- */
{
  ok(E.candidateGrid().every((c) => c.window === 5) && new Set(E.candidateGrid().map((c) => c.window)).size === 1 && E.WINDOW === 5 && E.LIVE_BASELINE.window === 5, "the search has exactly one window: 5");
  const six = { series: { aS: [1, 2, 3, 4, 5, 6], aA: [1, 2, 3, 4, 5, 6], bS: [1, 2, 3, 4, 5, 6], bA: [1, 2, 3, 4, 5, 6], aH: [], bH: [] }, seriesDepth: 6 };
  ok(E.windowOk(six, { window: 5 }) && !E.windowOk(six, { window: 10 }) && !E.windowOk(six, { window: 15 }) && !E.windowOk({ series: six.series, seriesDepth: 20 }, { window: 10 }), "Last-5 can be judged; any other window is refused however deep the history");
  const rep = E.runAll([], { promotions: null, nowMs: T0 });
  ok(JSON.stringify(rep.governance.windows.allowed) === "[5]" && !/last[- ]?(10|15|20)/i.test(JSON.stringify(rep.governance)), "the report names only Last-5");
  /* a league where the last five games carry the truth (teams changed level five games ago): the
     candidate, if any, is still a Last-5 setting; a stable league can never learn another window. */
  function lg(name, shift, n, seed) {
    const r = rng(seed), out = [];
    for (let i = 0; i < n; i++) {
      const lvlA = 100 + 10 * gauss(r), lvlB = 100 + 10 * gauss(r), oldA = shift ? lvlA - shift * (r() < 0.5 ? 1 : -1) : lvlA, oldB = shift ? lvlB - shift * (r() < 0.5 ? 1 : -1) : lvlB;
      const ser = (now, old) => Array.from({ length: 10 }, (_, j) => Math.round((j < 5 ? now : old) + 9 * gauss(r)));
      const s = { aS: ser(lvlA, oldA), aA: ser(lvlB, oldB), bS: ser(lvlB, oldB), bA: ser(lvlA, oldA), aH: [], bH: [] };
      const ev = T0 + Math.floor(i / 3) * DAY + (i % 3) * 3 * 3600e3, base = E.coreProjection(s, "ft", E.LIVE_BASELINE), act = Math.round(lvlA + lvlB + 12 * gauss(r));
      out.push({ id: name + i, league: name, eventId: name + i, eventIdVerified: true, eventIdentityVerified: true, competitionId: "c" + name, eventDateMs: ev, capturedAtMs: ev - 7200e3, teamAName: name + "A" + i, teamBName: name + "B" + i,
        omegaCtx: { series: { ft: s } }, markets: [{ marketKey: "ft", line: null, projection: base, baseProjection: base, decision: "NO PLAY", result: "OBSERVED", actualValue: act }] });
    }
    return out;
  }
  const grid = E.candidateGrid().filter((c) => c.wOff === 0.5 && c.hCap === 0.35);
  const shifted = E.projectionExperiment(E.flatten(lg("ls", 25, 500, 3)), "ls|ft", { grid: grid, baseline: { window: 5, wOff: 0.5, hCap: 0.35, lam: 0 } });
  ok(!(shifted.candidateCfg && shifted.candidateCfg.window !== 5) && !(shifted.validation || []).some((v) => v.cfg.window !== 5), "league whose older games are stale: no candidate outside Last-5 (" + shifted.status + " " + shifted.candidate + ")");
  const stable = E.flatten(lg("lt", 0, 500, 4));
  const st = E.projectionExperiment(stable, "lt|ft", { grid: grid, baseline: { window: 5, wOff: 0.5, hCap: 0.35, lam: 0.8 } });
  ok(!(st.candidateCfg && st.candidateCfg.window !== 5) && !(st.validation || []).some((v) => v.cfg.window !== 5), "stable league: no candidate outside Last-5 (" + st.status + " " + st.candidate + ")");
  /* a league where every team has only six games: the full Last-5 window is judged on all of them */
  const short = E.flatten(lg("lu", 0, 300, 5).map((b) => { const s = b.omegaCtx.series.ft; ["aS", "aA", "bS", "bA"].forEach((k) => (s[k] = s[k].slice(0, 6))); return b; }));
  const sx = E.projectionExperiment(short, "lu|ft", { grid: grid, baseline: { window: 5, wOff: 0.5, hCap: 0.35, lam: 0.8 } });
  ok(sx.windowEvidence.last5Events === 300 && sx.windowEvidence.last5OnlyEvents === 0 && !(sx.candidateCfg && sx.candidateCfg.window !== 5) && !(sx.validation || []).some((v) => v.cfg.window !== 5), "six-game histories: full Last-5 evidence and no candidate outside Last-5 (" + JSON.stringify(sx.windowEvidence) + ")");
}
/* ---------- D5: partial pooling is real, training-only, format-aware ---------- */
{
  function lgRows(name, n, seed, scale, startDay) {
    const r = rng(seed), out = [];
    for (let i = 0; i < n; i++) {
      const lvlA = scale * (1 + 0.08 * gauss(r)), lvlB = scale * (1 + 0.08 * gauss(r));
      const ser = (o, d) => Array.from({ length: 10 }, () => Math.round(o + 0.12 * scale * gauss(r)));
      const s = { aS: ser(lvlA), aA: ser(lvlB), bS: ser(lvlB), bA: ser(lvlA), aH: [], bH: [] };
      const ev = T0 + (startDay + Math.floor(i / 3)) * DAY + (i % 3) * 3 * 3600e3, base = E.coreProjection(s, "ft", E.LIVE_BASELINE);
      const act = Math.round(lvlA + lvlB + 0.1 * scale * gauss(r));
      out.push({ id: name + i, league: name, eventId: name + i, eventIdVerified: true, eventIdentityVerified: true, competitionId: "c" + name, eventDateMs: ev, capturedAtMs: ev - 7200e3, teamAName: name + "A" + i, teamBName: name + "B" + i,
        omegaCtx: { series: { ft: s } }, markets: [{ marketKey: "ft", line: null, projection: base, baseProjection: base, decision: "NO PLAY", result: "OBSERVED", actualValue: act }] });
    }
    return out;
  }
  const rows = E.flatten([].concat(lgRows("p1", 300, 1, 110, 0), lgRows("p2", 300, 2, 110, 0), lgRows("x1", 300, 3, 70, 0), lgRows("tg", 90, 4, 110, 20)));
  const parent = rows.filter((r) => r.market === "ft"), local = rows.filter((r) => r.league === "tg");
  const grid = E.candidateGrid().filter((c) => c.hCap === 0.35 && c.lam === 0.8);
  const ex = E.projectionExperiment(local, "tg|ft", { league: "tg", parentRows: parent, grid: grid });
  ok(ex.pooling && ex.pooling.used === true && ex.pooling.parentLeagues === 2, "small league: pooling used with the two compatible leagues (" + JSON.stringify(ex.pooling && { used: ex.pooling.used, n: ex.pooling.parentLeagues }) + ")");
  ok(ex.pooling && /format differs/.test(ex.pooling.excludedLeagues.x1 || ""), "a league with a different game format (mean final ~140 vs ~220) is never pooled: " + JSON.stringify(ex.pooling && ex.pooling.excludedLeagues));
  ok(!ex.validation || ex.validation.every((v) => v.localWeight > 0 && v.localWeight < 1), "shortlisted candidates carry a local weight between 0 and 1");
  /* no evidence after the league's training cut-off may shape the prior */
  const cut = ex.pooling.cutoffMs, champion = E.LIVE_BASELINE;
  const p1 = E.projectionPrior(parent, "tg", cut, 220, 10, champion, grid, (r) => r.observed && r.gateOk && r.series && r.seriesDepth >= 5);
  const later = parent.filter((r) => r.league !== "tg").map((r) => Object.assign(Object.create(Object.getPrototypeOf(r)), r, { eventMs: cut + 30 * DAY + r.eventMs - T0, actual: r.actual + 300, eventKey: r.eventKey + "-later" }));
  const p2 = E.projectionPrior(parent.concat(later), "tg", cut, 220, 10, champion, grid, (r) => r.observed && r.gateOk && r.series && r.seriesDepth >= 5);
  ok(JSON.stringify(p1.deltas) === JSON.stringify(p2.deltas) && p1.events === p2.events, "games after the training cut-off (even wildly different ones) leave the prior unchanged");
  const expectEv = new Set(parent.filter((r) => (r.league === "p1" || r.league === "p2") && r.eventMs < cut).map((r) => r.eventKey)).size;
  const twice = parent.concat(parent.filter((r) => r.league === "p1"));
  const p3 = E.projectionPrior(twice, "tg", cut, 220, 10, champion, grid, (r) => r.observed && r.gateOk && r.series && r.seriesDepth >= 5);
  ok(p1.events === expectEv && p3.events === expectEv, "the prior counts each parent game once, before the cut-off only (" + p1.events + " = " + expectEv + ", rows given twice: " + p3.events + ")");
  /* shrinkage fades as local evidence grows */
  ok(E.shrink(-1, 10, 0, E.POOLING.priorEvents) > E.shrink(-1, 1000, 0, E.POOLING.priorEvents) - 1 && Math.abs(E.shrink(-1, 1000, 0, 40) + 1) < 0.05 && Math.abs(E.shrink(-1, 10, 0, 40) + 0.2) < 1e-9, "local weight n/(n+k): 10 games -> 20% local, 1,000 games -> 96% local");
  /* pooled ALL scope and opts.pooling === false never pool */
  const rep = E.runAll([].concat(lgRows("p1", 300, 1, 110, 0), lgRows("tg", 90, 4, 110, 20)), { promotions: null, nowMs: T0 + 200 * DAY, pooling: false });
  ok(rep.experiments.filter((e) => e.experiment === "projection_blend" && e.scope === "tg|ft").every((e) => !e.pooling || e.pooling.used === false), "pooling can be switched off for comparison");
}
/* ---------- D6: threshold reports keep played picks apart from unplayed (counterfactual) opportunities ---------- */
{
  const recs = [];
  for (let i = 0; i < 30; i++) { const b = thrRec(i, 7, i % 2 === 0, T0); if (i < 10) { b.markets[0].gateClass = "AUTO_PAUSE"; b.markets[0].decision = "NO PLAY"; } recs.push(b); }
  for (let i = 30; i < 40; i++) recs.push(thrRec(i, 3, i % 2 === 0, T0));
  const m = E.policyMetrics(E.flatten(recs), 2);
  ok(m.recordedPlays.n === 20 && m.counterfactualOpportunities.n === 20 && m.counterfactualOpportunities.autoPaused === 10, "auto-paused and threshold-blocked opportunities are reported as counterfactual, not as bets: " + JSON.stringify([m.recordedPlays, m.counterfactualOpportunities]));
  ok(/counterfactual/.test(m.basis), "the metrics state their basis");
}
/* ---------- D7: threshold pooling works in multiples of each league's own threshold and respects the cut-off ---------- */
{
  const recs = [], r = rng(31);
  [["a", 4], ["b", 8], ["c", 6]].forEach(([lg, thr], li) => {
    for (let i = 0; i < 400; i++) {
      const rel = r() * 3, e = rel * thr, win = r() < (rel >= 1.5 ? 0.62 : 0.45), ev = T0 + i * 8 * 3600e3 + li * 60e3;
      recs.push({ id: lg + i, league: lg, eventId: lg + i, eventIdVerified: true, eventIdentityVerified: true, competitionId: "c" + lg, eventDateMs: ev, capturedAtMs: ev - 7200e3, teamAName: lg + "A" + i, teamBName: lg + "B" + i,
        markets: [{ marketKey: "ft", line: 100, side: "OVER", edge: e, baseThreshold: thr, decision: e >= thr ? "PLAY" : "NO PLAY", gateClass: e >= thr ? "PLAY" : "THRESHOLD_BLOCK", odds: 1.8, result: win ? "WIN" : "LOSS", actualValue: win ? 110 : 90 }] });
    }
  });
  const small = recs.filter((b) => b.league !== "c" || Number(b.id.slice(1)) < 120);
  const rep = E.runAll(small, { promotions: null, nowMs: T0 + 200 * DAY, currentThreshold: { "a|ft": 4, "b|ft": 8, "c|ft": 6 } });
  const ex = rep.experiments.filter((x) => x.scope === "c|ft" && x.experiment === "edge_threshold")[0];
  ok(ex && ex.pooling && ex.pooling.used === true && ex.pooling.reference === 6 && ex.pooling.parentLeagues === 2, "league c (120 games) borrows from a and b in multiples of its own threshold 6: " + JSON.stringify(ex && ex.pooling));
  ok(ex && ex.selection && ex.selection.t >= 8, "the pooled evidence (play from 1.5x the threshold) steers c toward >= 9 pts: " + JSON.stringify(ex && ex.selection));
}
/* ---------- D8: auto-pause: a sparse losing scope does not keep reopening without recovery evidence ---------- */
{
  const EL = AP.loadEdgeLab(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html"));
  let reo = 0, played = 0, goodPlayed = 0; const R = 300;
  for (let s = 0; s < R; s++) { const o = AP.oneRun(EL, 0.40, 200, 0.2, 7000 + s); reo += o.reopens; played += o.played; const g = AP.oneRun(EL, 0.60, 200, 0.2, 9000 + s); goodPlayed += g.played; }
  ok(reo / R <= 1.5, "a 40% scope settling one pick every 5 days reopens <= 1.5 times in 200 picks (v2: 5.4): " + (reo / R).toFixed(2));
  ok(played / R <= 80, "and plays <= 80 of 200 picks (v2: 173): " + (played / R).toFixed(1));
  ok(goodPlayed / R >= 185, "a 60% scope still plays >= 185 of 200: " + (goodPlayed / R).toFixed(1));
  ok(EL.CFG.lm && EL.CFG.resumeMin === 20 && EL.CFG.cooldownDays === 28, "pause trigger settings unchanged (owner lock #249)");
}
console.log(`bb learner-completion tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
