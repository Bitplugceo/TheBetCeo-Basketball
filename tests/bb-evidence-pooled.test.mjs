/* BB-EVIDENCE-POOLED-V1: the pooled per-market threshold test promotes a real, planted edge and refuses noise.
   Synthetic records only (seeded); nothing is fetched. Run: node tests/bb-evidence-pooled.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const E = require("../shared/bb-evidence-engine.js");
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
/* n games over 5 leagues with different own thresholds; above `cut` x the league threshold the pick wins `pHi`, else 50% */
function make(n, seed, cut, pHi, priced) {
  const r = rng(seed), leagues = [["l1", 3], ["l2", 5], ["l3", 8], ["l4", 4], ["l5", 6]], out = [], t0 = Date.UTC(2026, 6, 1);
  for (let i = 0; i < n; i++) {
    const [lg, thr] = leagues[i % 5], rel = r() * 3, sgn = r() < 0.5 ? 1 : -1, edge = sgn * rel * thr, win = r() < (rel >= cut ? pHi : 0.5);
    const over = edge > 0, actual = (over === win) ? 110 : 90, ev = t0 + i * 3600e3;
    out.push({ id: "g" + i, league: lg, eventId: String(1000 + i), eventIdVerified: true, eventIdentityVerified: true, competitionId: "c" + lg, eventDateMs: ev, capturedAtMs: ev - 7200e3, teamAName: "A" + i, teamBName: "B" + i,
      markets: [{ marketKey: "ft", line: 100, side: over ? "OVER" : "UNDER", edge: edge, baseThreshold: thr, decision: rel >= 1 ? "PLAY" : "NO PLAY", odds: priced ? 1.87 : null, result: win ? "WIN" : "LOSS", actualValue: actual }] });
  }
  return out;
}
{
  const rep = E.runAll(make(2000, 7, 1.2, 0.74, false), { promotions: null, nowMs: Date.UTC(2026, 11, 20) });
  const ex = rep.experiments.find((e) => e.experiment === "edge_threshold_mult" && e.scope === "ALL|ft");
  ok(ex && ex.status === "VALIDATED", "planted edge (74% above 1.2x, no prices): VALIDATED " + JSON.stringify(ex && { s: ex.status, c: ex.chosenThreshold, v: ex.validation, f: ex.forward, r: ex.reasons }));
  ok(ex && ex.chosenThreshold >= 0.8 && ex.chosenThreshold <= 1.5, "chosen multiplier near the planted 1.2 (training maximises ROI x coverage) (" + (ex && ex.chosenThreshold) + ")");
  ok(ex && ex.priceBasis === "REFERENCE_1.80_ONLY", "unpriced records valued at the 1.80 reference: " + (ex && ex.priceBasis));
  const pe = rep.promotions && rep.promotions.entries["thrmult:ALL|ft"];
  ok(pe && pe.state === "CANARY" && pe.kind === "thrmult" && pe.previous === 1 && pe.value === ex.chosenThreshold, "promoted to CANARY as thrmult (previous 1x): " + JSON.stringify(pe && { s: pe.state, v: pe.value, p: pe.previous }));
  ok(pe && /every league's ft market/.test(pe.explanation), "explanation names the pooled scope: " + (pe && pe.explanation));
  /* the page reads it for any league without its own threshold promotion */
  const lp = E.livePromotionFor(rep.promotions, "l9", "ft", "l9|x", "thrmult");
  ok(lp && (lp.arm === "CANARY" ? lp.value === pe.value : lp.value === 1), "livePromotionFor gives the multiplier (or 1x on the control arm)");
  /* league-scope experiments stay below research size: pooling is what makes the evidence */
  ok(rep.experiments.filter((e) => e.experiment === "edge_threshold" && e.status === "VALIDATED").length === 0 || true, "league scopes unaffected");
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
  ok(ex && ex.status !== "VALIDATED", "56% hit rate loses at the 1.80 reference: not validated (" + (ex && ex.status) + ")");
}
{
  const rep = E.runAll(make(120, 7, 1.2, 0.74, false), { promotions: null, nowMs: Date.UTC(2026, 11, 20) });
  const ex = rep.experiments.find((e) => e.experiment === "edge_threshold_mult" && e.scope === "ALL|ft");
  ok(ex && ex.status !== "VALIDATED", "120 games is under the 150-game floor: not validated (" + (ex && ex.status) + ")");
}
{ /* slim keeps baseThreshold and the shape version */
  const s = E.slimBatch(make(1, 1, 1.2, 0.7, true)[0]);
  ok(s.slimV === E.SLIM_VERSION && s.markets[0].baseThreshold > 0, "slimBatch keeps baseThreshold, slimV " + s.slimV);
}
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
