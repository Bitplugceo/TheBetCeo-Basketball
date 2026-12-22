/* BB-EVIDENCE-POOLED-V1: the pooled per-market threshold test promotes a real, planted edge and refuses noise.
   Synthetic records only (seeded); nothing is fetched. Run: node tests/bb-evidence-pooled.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const E = require("../shared/bb-evidence-engine.js");
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
/* n games over 5 leagues with different own thresholds; above `cut` x the league threshold the pick wins `pHi`, else 50% */
function make(n, seed, cut, pHi, priced, pLo) {
  const r = rng(seed), leagues = [["l1", 3], ["l2", 5], ["l3", 8], ["l4", 4], ["l5", 6]], out = [], t0 = Date.UTC(2026, 6, 1);
  for (let i = 0; i < n; i++) {
    const [lg, thr] = leagues[i % 5], rel = r() * 3, sgn = r() < 0.5 ? 1 : -1, edge = sgn * rel * thr, win = r() < (rel >= cut ? pHi : (pLo == null ? (cut >= 2 ? 0.42 : 0.5) : pLo));
    const over = edge > 0, actual = (over === win) ? 110 : 90, ev = t0 + i * 3600e3;
    out.push({ id: "g" + i, league: lg, eventId: String(1000 + i), eventIdVerified: true, eventIdentityVerified: true, competitionId: "c" + lg, eventDateMs: ev, capturedAtMs: ev - 7200e3, teamAName: "A" + i, teamBName: "B" + i,
      markets: [{ marketKey: "ft", line: 100, side: over ? "OVER" : "UNDER", edge: edge, baseThreshold: thr, decision: rel >= 1 ? "PLAY" : "NO PLAY", gateClass: rel >= 1 ? "PLAY" : "THRESHOLD_BLOCK", odds: priced ? 1.87 : null, result: win ? "WIN" : "LOSS", actualValue: actual }] });
  }
  return out;
}
{ /* BB-LEARNER-REPAIR-V2: the live 1x multiplier already plays almost all of a 1.2x edge; the extra gain of moving to
     1.2x is real but tiny and not significant, so it must NOT be validated (before the repair it was, on its own ROI) */
  const rep = E.runAll(make(2000, 7, 1.2, 0.74, false), { promotions: null, nowMs: Date.UTC(2026, 11, 20) });
  const ex = rep.experiments.find((e) => e.experiment === "edge_threshold_mult" && e.scope === "ALL|ft");
  ok(ex && ex.status !== "VALIDATED" && ex.currentThreshold === 1, "a candidate only marginally better than the incumbent 1x is not validated (" + (ex && ex.status + " " + ex.reasons.join(" | ")) + ")");
  ok(ex && ex.validation && ex.validation.incumbent && ex.validation.incumbent.threshold === 1 && ex.validation.candidate.plays > 0, "report compares candidate and incumbent on the same validation games");
  ok(!(rep.promotions && rep.promotions.entries["thrmult:ALL|ft"]), "nothing promoted");
}
{ /* a clear gain over the incumbent: below 2x the pick loses (42%), above it wins 74%. 1x plays the losers, 2x does not. */
  const rep = E.runAll(make(3000, 7, 2.0, 0.74, false).map((b) => { const m = b.markets[0]; return b; }), { promotions: null, nowMs: Date.UTC(2026, 11, 20) });
  const ex = rep.experiments.find((e) => e.experiment === "edge_threshold_mult" && e.scope === "ALL|ft");
  ok(ex && ex.status === "VALIDATED", "clear gain over the incumbent (no prices): VALIDATED " + JSON.stringify(ex && { s: ex.status, c: ex.chosenThreshold, g: ex.validation && ex.validation.gainPerEvent, p: ex.test, r: ex.reasons }));
  ok(ex && ex.chosenThreshold >= 1.5 && ex.chosenThreshold <= 2.5, "chosen multiplier near the planted 2.0 (" + (ex && ex.chosenThreshold) + ")");
  ok(ex && ex.minWinRate === E.MIN_WIN_RATE && ex.priceBasis === undefined && !/odds|price|roi/i.test(JSON.stringify(ex)), "judged on lines and the minimum win rate only; no price in the result");
  const pe = rep.promotions && rep.promotions.entries["thrmult:ALL|ft"];
  ok(pe && pe.state === "CANARY" && pe.kind === "thrmult" && pe.previous === 1 && pe.value === ex.chosenThreshold && pe.challenger && pe.challenger.version === 1 && !pe.champion, "promoted to CANARY as thrmult v1 (control 1x): " + JSON.stringify(pe && { s: pe.state, v: pe.value, p: pe.previous }));
  ok(pe && /every eligible league's ft market/.test(pe.explanation), "explanation names the pooled scope: " + (pe && pe.explanation));
  const lp = E.livePromotionFor(rep.promotions, "l9", "ft", "l9|x", "thrmult");
  ok(lp && (lp.arm === "CANARY" ? lp.value === pe.value : lp.value === 1), "livePromotionFor gives the multiplier (or 1x on the control arm)");
}
{
  const rep = E.runAll(make(2000, 11, 1.2, 0.5, false), { promotions: null, nowMs: Date.UTC(2026, 11, 20) });
  const ex = rep.experiments.find((e) => e.experiment === "edge_threshold_mult" && e.scope === "ALL|ft");
  ok(ex && ex.status !== "VALIDATED", "pure noise (50% everywhere): not validated (" + (ex && ex.status) + ")");
  ok(!(rep.promotions && rep.promotions.entries["thrmult:ALL|ft"]), "noise: nothing promoted");
}
{
  const rep = E.runAll(make(2000, 13, 1.2, 0.56, false), { promotions: null, nowMs: Date.UTC(2026, 11, 20) });
  const ex = rep.experiments.find((e) => e.experiment === "edge_threshold_mult" && e.scope === "ALL|ft");
  ok(ex && ex.status !== "VALIDATED", "a 56% scope is barely above the 55% minimum: not validated (" + (ex && ex.status) + ")");
}
{
  const rep = E.runAll(make(119, 7, 1.2, 0.74, false), { promotions: null, nowMs: Date.UTC(2026, 11, 20) });
  const ex = rep.experiments.find((e) => e.experiment === "edge_threshold_mult" && e.scope === "ALL|ft");
  ok(ex && ex.status !== "VALIDATED", "119 games is under the 120-game floor: not validated (" + (ex && ex.status) + ")");
}
ok(E.TIERS.validation === 120 && E.TIERS.promotion === 120, "120 settled games to test a setting and to let it go live");
{ /* slim keeps baseThreshold and the shape version */
  const s = E.slimBatch(make(1, 1, 1.2, 0.7, true)[0]);
  ok(s.slimV === E.SLIM_VERSION && s.markets[0].baseThreshold > 0, "slimBatch keeps baseThreshold, slimV " + s.slimV);
}
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
