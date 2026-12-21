/* BB-ADV-V1: the advanced-stats blend experiment promotes a real, planted gain and refuses noise or harm.
   Synthetic records only (seeded); nothing is fetched. Run: node tests/bb-evidence-advanced.test.mjs */
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const E = require("../shared/bb-evidence-engine.js");
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
function rng(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
/* n games: truth T; the current projection misses by sdCur, the advanced one by sdAdv (independent errors). */
function make(n, seed, sdCur, sdAdv, opts) {
  opts = opts || {};
  const r = rng(seed), out = [], t0 = Date.UTC(2026, 6, 1);
  for (let i = 0; i < n; i++) {
    const T = 160 + 20 * r(), cur = T + sdCur * gauss(r), adv = T + sdAdv * gauss(r), actual = Math.round(T + 8 * gauss(r)), ev = t0 + i * 3600e3;
    const corr = opts.liveW ? opts.liveW * (adv - cur) : 0;
    const features = { bbAdvProjection: adv, bbAdvBase: cur };
    if (corr) { features.bbAdvCorrection = corr; features.bbAdvW = opts.liveW; }
    out.push({ id: "g" + i, league: ["nba", "ncaa", "euroleague"][i % 3], eventId: String(5000 + i), eventIdVerified: true, eventIdentityVerified: true, competitionId: "c" + (i % 3),
      eventDateMs: ev, capturedAtMs: ev - 7200e3, teamAName: "A" + i, teamBName: "B" + i,
      markets: [{ marketKey: "ft", line: 170.5, projection: cur + corr, baseProjection: cur, edge: cur - 170.5, decision: "NO PLAY", result: "OBSERVED", actualValue: actual, features }] });
  }
  return out;
}
const NOW = Date.UTC(2026, 11, 21);
{
  const rep = E.runAll(make(600, 3, 10, 5), { promotions: null, nowMs: NOW });
  const ex = rep.experiments.find((e) => e.experiment === "advanced_blend" && e.scope === "ALL|ft");
  ok(ex && ex.status === "VALIDATED", "advanced projection twice as accurate: VALIDATED " + JSON.stringify(ex && { s: ex.status, w: ex.chosenW, r: ex.reasons, v: ex.validation, f: ex.forward }));
  ok(ex && ex.chosenW >= 0.5, "blend weight leans to the better projection (" + (ex && ex.chosenW) + ")");
  const pe = rep.promotions && rep.promotions.entries["advanced:ALL|ft"];
  ok(pe && pe.state === "CANARY" && pe.kind === "advanced" && pe.value === ex.chosenW && pe.previous === null, "promoted to a 20% canary as kind advanced: " + JSON.stringify(pe && { s: pe.state, v: pe.value, p: pe.previous }));
  ok(pe && /Advanced stats/.test(pe.explanation) && /every eligible league's ft/.test(pe.explanation), "plain explanation: " + (pe && pe.explanation));
  let can = 0, ctl = 0;
  for (let i = 0; i < 400; i++) { const lp = E.livePromotionFor(rep.promotions, "nba", "ft", "nba|" + i, "advanced"); if (lp.arm === "CANARY" && lp.value === pe.value) can++; else if (lp.arm === "CONTROL" && lp.value === 0) ctl++; }
  ok(can > 40 && can < 130 && can + ctl === 400, "about 20% of games on the canary arm, the rest unchanged (" + can + "/400)");
  /* fresh games where the advanced projection keeps winning: the canary graduates */
  const fresh = make(200, 99, 10, 5).map((b) => Object.assign(b, { eventDateMs: b.eventDateMs + 200 * 86400e3, capturedAtMs: b.capturedAtMs + 200 * 86400e3 }));
  const rows = E.flatten(fresh);
  const adv2 = E.advancePromotions(rep.promotions, [], rows, { nowMs: NOW + 300 * 86400e3 });
  ok(adv2.registry.entries["advanced:ALL|ft"].state === "CHAMPION", "canary passes on fresh games -> CHAMPION (" + adv2.registry.entries["advanced:ALL|ft"].state + ")");
  /* fresh games where it got worse: rolled back */
  const bad = make(200, 98, 4, 40).map((b) => Object.assign(b, { eventDateMs: b.eventDateMs + 200 * 86400e3, capturedAtMs: b.capturedAtMs + 200 * 86400e3 }));
  const adv3 = E.advancePromotions(rep.promotions, [], E.flatten(bad), { nowMs: NOW + 300 * 86400e3 });
  ok(adv3.registry.entries["advanced:ALL|ft"].state === "ROLLED_BACK", "canary worse on fresh games -> ROLLED_BACK (" + JSON.stringify(adv3.registry.entries["advanced:ALL|ft"].monitor) + " w=" + pe.value + ")");
}
{
  const rep = E.runAll(make(600, 5, 6, 6), { promotions: null, nowMs: NOW });
  const ex = rep.experiments.find((e) => e.experiment === "advanced_blend" && e.scope === "ALL|ft");
  /* equal, independent errors: a 50/50 blend genuinely helps (averaging), so this may validate at w=0.5; it must never pick w=1 */
  ok(ex && (ex.status !== "VALIDATED" || ex.chosenW <= 0.75), "equal accuracy: never replaced outright (" + (ex && ex.status) + " w=" + (ex && ex.chosenW) + ")");
}
{
  const rep = E.runAll(make(600, 7, 4, 14), { promotions: null, nowMs: NOW });
  const ex = rep.experiments.find((e) => e.experiment === "advanced_blend" && e.scope === "ALL|ft");
  ok(ex && ex.status === "REJECTED", "advanced projection much worse: REJECTED (" + (ex && ex.status) + ")");
  ok(!(rep.promotions && rep.promotions.entries["advanced:ALL|ft"]), "worse: nothing promoted");
}
{
  const rep = E.runAll(make(40, 3, 10, 5), { promotions: null, nowMs: NOW });
  const ex = rep.experiments.find((e) => e.experiment === "advanced_blend" && e.scope === "ALL|ft");
  ok(ex && ex.status === "INSUFFICIENT_EVIDENCE" && /needs >= 60/.test(ex.reasons[0]), "40 games: insufficient evidence (" + (ex && ex.status) + ")");
}
{ /* a live blend is taken out before replay: records made while w=0.5 was live give the same verdict */
  const rep = E.runAll(make(600, 3, 10, 5, { liveW: 0.5 }), { promotions: null, nowMs: NOW });
  const ex = rep.experiments.find((e) => e.experiment === "advanced_blend" && e.scope === "ALL|ft");
  ok(ex && ex.status === "VALIDATED", "records with a live blend replay correctly (" + (ex && ex.status) + ")");
}
{ /* slim copy and row intake keep the fields */
  const b = make(1, 1, 10, 5, { liveW: 0.5 })[0], s = E.slimBatch(b);
  const f = s.markets[0].features || {};
  ok(f.bbAdvProjection === b.markets[0].features.bbAdvProjection && f.bbAdvBase === b.markets[0].features.bbAdvBase && f.bbAdvW === 0.5, "slimBatch keeps the advanced fields");
  const r = E.flatten([s])[0];
  ok(r.advProjection !== null && r.advBase !== null && r.advCorrection !== 0 && r.advW === 0.5, "flatten reads them");
  ok(Math.abs(E.advReplay(r, 0) - r.advBase) < 1e-9, "replay at w=0 gives the projection without the blend");
}
{ /* records without an advanced projection are ignored, not counted as zero */
  const recs = make(600, 3, 10, 5); recs.forEach((b) => { delete b.markets[0].features; });
  const ex = E.runAll(recs, { promotions: null, nowMs: NOW }).experiments.find((e) => e.experiment === "advanced_blend" && e.scope === "ALL|ft");
  ok(ex && ex.events === 0 && ex.status === "INSUFFICIENT_EVIDENCE", "no advanced data: nothing tested (" + (ex && ex.events) + ")");
}
console.log(pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
