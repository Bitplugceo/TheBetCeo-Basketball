/* LOCKED NOTES of the second round: LOCKED #1542 (issue 1061) */
/* BB-ADV-V1 (page side): every full-game / first-half candidate records its advanced projection; a promoted
   "advanced" blend moves the projection by w x (advanced - current) on its canary arm only; the pick carries the
   fields the learner record keeps. Synthetic values only; the network is blocked. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(3000);
const R = await page.evaluate(() => {
  const out = {}, P = window.bbEvPromotions, E = window.BBEvidence;
  const cands = () => [
    { marketKey: "ft", proj: 160, bbAdvProjection: 170 },
    { marketKey: "team_a", proj: 80, bbAdvProjection: 86 },
    { marketKey: "h1", proj: 80, bbP10Correction: 1, bbAdvProjection: 85 },
    { marketKey: "q1", proj: 40 }
  ];
  /* 1. no promotion: recorded, nothing moved */
  P.state.registry = null;
  let c = cands(); P.preSim(c, "nba", { eventId: "e1" });
  out.none = { corr: c.map((o) => o.bbAdvCorrection || 0), rec: Object.keys(window.__bbEvPreSimulationAdv || {}).sort(), h1Base: window.__bbEvPreSimulationAdv.h1 && window.__bbEvPreSimulationAdv.h1.base };
  const picks = [{ marketKey: "ft", pick: "OVER 165.5" }, { marketKey: "q1", pick: "NO PLAY" }];
  P.postSim(picks, "nba", { eventId: "e1" });
  out.stamped = { adv: picks[0].bbAdvProjection, base: picks[0].bbAdvBase, w: picks[0].bbAdvW, q1: picks[1].bbAdvProjection === undefined };
  /* 2. an "advanced" CANARY at w = 0.5: canary arm moves, control arm does not */
  P.state.fetchedAtMs = Date.now(); P.state.registry = { v: 1, entries: { "advanced:ALL|ft": { key: "advanced:ALL|ft", kind: "advanced", scope: "ALL|ft", state: "CANARY", canaryShare: 0.2, value: 0.5, previous: null, explanation: "test" } } };
  let canaryKey = null, controlKey = null;
  for (let i = 0; i < 200 && (!canaryKey || !controlKey); i++) { const a = E.canaryArm("nba|ev" + i, 0.2); if (a === "CANARY" && !canaryKey) canaryKey = "ev" + i; if (a !== "CANARY" && !controlKey) controlKey = "ev" + i; }
  c = cands(); P.preSim(c, "nba", { eventId: canaryKey });
  out.canary = { ft: c[0].bbAdvCorrection, teamA: c[1].bbAdvCorrection || 0 };
  const pk = [{ marketKey: "ft", pick: "OVER 165.5" }]; P.postSim(pk, "nba", { eventId: canaryKey });
  out.canaryPick = { w: pk[0].bbAdvW, arm: pk[0].bbAdvArm, corr: pk[0].bbAdvCorrection, prom: !!pk[0].advancedStatsPromotion };
  pk[0].bbAdvWhy = "test reason"; { const b = bbALCapturePredictionBatch({ finalPicks: pk, league: "nba", fixtureMeta: { eventId: canaryKey, teamAName: "Alpha", teamBName: "Beta", eventDate: new Date(Date.now() + 36e5).toISOString() }, finalLines: { ft: 165.5 } }), f = b && b.markets[0].features || {}; out.record = ["bbAdvProjection", "bbAdvBase", "bbAdvCorrection", "bbAdvW", "bbAdvArm", "bbAdvWhy"].map((k) => f[k]); }
  c = cands(); P.preSim(c, "nba", { eventId: controlKey });
  out.control = c[0].bbAdvCorrection || 0;
  /* 3. kill switch stops the blend but still records */
  P.kill(true); c = cands(); P.preSim(c, "nba", { eventId: canaryKey }); out.killed = { corr: c[0].bbAdvCorrection || 0, rec: !!window.__bbEvPreSimulationAdv.ft }; P.kill(false);
  /* 4. the learner record keeps the fields */
  P.state.registry = null;
  return out;
});
ok("no promotion: nothing moves", R.none.corr.every((x) => x === 0), JSON.stringify(R.none));
ok("no promotion: advanced projection recorded for every market that has one", JSON.stringify(R.none.rec) === JSON.stringify(["ft", "h1", "team_a"]), JSON.stringify(R.none.rec));
ok("base includes earlier pre-simulation corrections", R.none.h1Base === 81, String(R.none.h1Base));
ok("final pick carries the advanced fields", R.stamped.adv === 170 && R.stamped.base === 160 && R.stamped.w === 0 && R.stamped.q1, JSON.stringify(R.stamped));
ok("canary arm: ft moves by w x (advanced - current) = 5", R.canary.ft === 5, JSON.stringify(R.canary));
ok("canary arm: other markets need their own promotion", R.canary.teamA === 0, JSON.stringify(R.canary));
ok("canary pick labelled", R.canaryPick.w === 0.5 && R.canaryPick.arm === "CANARY" && R.canaryPick.corr === 5 && R.canaryPick.prom, JSON.stringify(R.canaryPick));
ok("control arm unchanged", R.control === 0, String(R.control));
ok("kill switch: no blend, still recorded", R.killed.corr === 0 && R.killed.rec, JSON.stringify(R.killed));
ok("learner record keeps the advanced fields", JSON.stringify(R.record) === '[170,160,5,0.5,"CANARY","test reason"]', JSON.stringify(R.record));
ok("no page errors", errors.length === 0, errors.join(" | "));
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " bb-page-adv: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
