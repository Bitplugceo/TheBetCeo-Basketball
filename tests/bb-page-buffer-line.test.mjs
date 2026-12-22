/* BB-BUFFER-LINE-V1: a totals pick moves up to 3 listed ladder lines toward its safe side, by steps only (no price), and is graded
   on the adjusted line. A whole-number line (Cloudbet's UNDER 225) is never used: it becomes a .5 line, wherever it comes from.
   Test data only (synthetic ladders), never stored. */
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
  const out = {};
  const L = (ln) => ({ line: ln, specifier: "total=" + ln });
  const lad = [L(155.5), L(156.5), L(157.5), L(158.5), L(159.5), L(160.5), L(161.5), L(162.5), L(163.5), L(164.5)];
  out.cOver = bbBufferCandidates(lad, 160.5, "OVER", 3).map((x) => x.line);
  out.cUnder = bbBufferCandidates(lad, 160.5, "UNDER", 3).map((x) => x.line);
  out.cEnd = bbBufferCandidates(lad, 156.5, "OVER", 3).map((x) => x.line);
  out.cSingle = bbBufferCandidates([L(160.5)], 160.5, "OVER", 3).length;
  out.cGap = bbBufferCandidates([L(158.5), L(159.5), L(160.5)], 160.5, "OVER", 3).map((x) => x.line);
  /* whole-number lines: Cloudbet lists every half point, and sometimes only one line */
  const all = []; for (let x = 150; x <= 170; x += 0.5) all.push(L(x));
  const show = (l) => l.map((x) => x.line + "|" + x.specifier + "|" + x.steps).join(" ");
  out.wUnder = show(bbBufferCandidates(all, 160.5, "UNDER", 3)); out.wOver = show(bbBufferCandidates(all, 160.5, "OVER", 3));
  out.wOnly = show(bbBufferCandidates([L(159), L(160), L(161), L(162)], 160.5, "UNDER", 3)); out.wOnlyOver = show(bbBufferCandidates([L(159), L(160), L(161), L(162)], 160.5, "OVER", 3));
  out.wFar = bbBufferCandidates([L(170), L(171)], 160.5, "UNDER", 3).length;
  const one = (id, ln, x) => Object.assign({ id, specifier: "total=" + ln, status: 0, cbMain: true, cbKey: "basketball.totals", outcomes: [{ id: "12", desc: "Over", odds: 1.9, status: 0, isActive: 1 }, { id: "13", desc: "Under", odds: 1.9, status: 0, isActive: 1 }] }, x || {});
  out.wMain = [bbSportyPickLine([one("225", 225)], "225"), bbSportyPickLine([one("225", 224), one("225", 225), one("225", 226)], "225")].map((x) => x.line + "|" + x.specifier);
  out.wLadder = bbBufferLadderOf([one("225", 224, { suspended: true }), one("225", 225, { suspended: true }), one("225", 226, { suspended: true })], { mid: "225", line: 225.5, specifier: "total=225.5" }).map((x) => x.line);
  const hc = (ln, h, a) => ({ id: "16", desc: "Spread", specifier: "hcp=" + ln, status: 0, outcomes: [{ id: "1714", desc: "Home", odds: h, status: 0, isActive: 1 }, { id: "1715", desc: "Away", odds: a, status: 0, isActive: 1 }] });
  out.wHcp = [bbAutoHandicapFallback([hc(-4, 1.9, 1.9)], "Home", "Away").line, bbAutoHandicapFallback([hc(-3.5, 1.9, 1.9)], "Home", "Away").line];
  /* typed by hand */
  const type = (id, v) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event("change", { bubbles: true })); const r = el.value; return r; };
  out.wTyped = [type("ftMarket", "225"), type("ftMarket", "225.5"), type("ftMarket", "225,"), type("teamAMarket", "111"), type("q1Market", "56"), type("hcpMarket", "-4"), type("hcpMarket", "+4"), type("hcpMarket", "0"), type("hcpMarket", "-3.5"), type("ftMarket", ""), type("ftMarket", "220-230"), type("ftMarket", "0")];
  out.wParsed = [parseMarketLine("225"), parseMarketLine("225.5"), parseMarketLine("0"), parseMarketRangeMeta("225").low]; type("ftMarket", ""); type("teamAMarket", ""); type("q1Market", "");
  document.getElementById("hcpMarket").value = "-4"; out.wHand = bbMmHandicapLineFromInput(); type("hcpMarket", "");
  const mkt = (ln, o, u, extra) => Object.assign({ id: "225", specifier: "total=" + ln, status: 0, outcomes: [{ id: "12", desc: "Over " + ln, odds: String(o), isActive: 1 }, { id: "13", desc: "Under " + ln, odds: String(u), isActive: 1 }] }, extra || {});
  const markets = [mkt(159.5, 1.78, 2.0), mkt(160.5, 1.87, 1.93), mkt(161.5, 1.95, 1.8), mkt(158.5, 1.7, 2.1, { suspended: true }), Object.assign(mkt(80.5, 1.9, 1.9), { id: "68" })];
  out.ladder = bbBufferLadderOf(markets, { mid: "225", specifier: "total=160.5" }).map((x) => Object.keys(x).sort().join("+") + ":" + x.line);
  const fs = document.getElementById("fixtureSelect");
  const o = document.createElement("option"); o.value = "fx1"; o.textContent = "fx1"; fs.appendChild(o); fs.value = "fx1";
  window.__bbSportyVerifiedEvent = { eventId: "123", fixture: "fx1", league: "acb", at: Date.now() };
  window.__bbLineStash = { k: { at: Date.now(), eventId: "123", fixture: "fx1", league: "acb", lines: { ftMarket: { line: 160.5, marketId: "225", specifier: "total=160.5", ladder: lad } } } };
  const mkPick = (edge, pick) => ({ marketKey: "ft", name: "Full Game Total", league: "acb", line: 160.5, displayLineUsed: 160.5, proj: 160.5 + edge, edge, rawEdge: edge, displayEdge: edge, pick, displayPick: pick, fullModel: true });
  const pO = mkPick(9, "OVER 160.5"), pU = mkPick(-9, "UNDER 160.5"), pOff = mkPick(9, "OVER 160.5"); pOff.marketKey = "handicap";
  const before = bbEvalForPick(mkPick(9, "OVER 160.5"), "acb");
  out.moved = bbApplyBufferLines([pO, pU, pOff], "acb");
  out.pO = { line: pO.line, pick: pO.pick, edge: pO.edge, steps: pO.bufferSteps, mid: pO.midLine, wp: pO.winProbability, g: pO.confidence, before: before.p };
  /* BB-LEARNER-REPAIR-V2 (B5): the main-line decision is stamped on the pick for the learner */
  out.prov = { v: pO.bbBufV, steps: pO.bbBufSteps, ml: pO.bbBufMidLine, me: pO.bbBufMidEdge, mp: pO.bbBufMidPick, noPrice: !/price|odds/i.test(Object.keys(pO).join(" ")), offV: pOff.bbBufV || null };
  out.pU = { line: pU.line, pick: pU.pick, edge: pU.edge, steps: pU.bufferSteps };
  out.pOff = { line: pOff.line, steps: pOff.bufferSteps };
  window.__bbSportyVerifiedEvent.fixture = "other";
  const pX = mkPick(9, "OVER 160.5"); bbApplyBufferLines([pX], "acb"); out.pX = pX.line;
  window.__bbSportyVerifiedEvent.fixture = "fx1";
  window.__bbLineStash = { k: { at: Date.now(), eventId: "123", fixture: "fx1", league: "acb", lines: { ftMarket: { line: 160.5, ladder: [L(160.5)] } } } };
  const pS = mkPick(9, "OVER 160.5"); bbApplyBufferLines([pS], "acb"); out.pS = pS.line;
  /* BB-BUFFER-SIM-V1: a simulation pick moved to a safer line is priced by the same simulation and keeps a valid record */
  window.__bbLineStash = { k: { at: Date.now(), eventId: "123", fixture: "fx1", league: "acb", lines: { ftMarket: { line: 160.5, marketId: "225", specifier: "total=160.5", ladder: lad } } } };
  const cfg = BB_UNIFIED_SIM_CONFIG, N = Number(cfg.simulations), ft = [];
  for (let i = 0; i < N; i++) { const u = (i + 0.5) / N; ft.push(Math.round(169.5 + 12 * Math.sqrt(2) * (function erfinv(x) { const a = 0.147, l = Math.log(1 - x * x), t = 2 / (Math.PI * a) + l / 2; return Math.sign(x) * Math.sqrt(Math.sqrt(t * t - l / a) - t); })(2 * u - 1))); }
  const sim = { ok: true, version: cfg.version, simulations: N, samples: { ft }, marketSamples: { ft }, markets: {}, meta: { validSimulations: N, uncertaintySource: "synthetic test spread", overtimeModel: { formatKnown: true } } };
  window.__bbUnifiedMarketSimulation = sim;
  const pM = mkPick(9, "OVER 160.5"); pM.marketSettlementScope = "overtime_included";
  bbApplyUnifiedSimulationToPick(pM, sim);
  out.simMainOk = bbVerifyUnifiedSimulationProvenance(pM).ok; out.simMainWp = pM.winProbability;
  bbApplyBufferLines([pM], "acb");
  const below = ft.filter((x) => x > pM.line).length / N;
  out.pM = { line: pM.line, steps: pM.bufferSteps, wp: pM.winProbability, raw: pM.winProbabilityRaw, simLine: below, prov: bbVerifyUnifiedSimulationProvenance(pM), selected: pM.fullMarketSimulation && pM.fullMarketSimulation.selectedWin, model: pM.modelType };
  /* the edge-only NO PLAY case also gets the simulation's probability (it used to have no model type at all) */
  const pE = mkPick(9, "NO PLAY"); pE.noPlayReason = "edge +9.0 pts below required"; pE.marketSettlementScope = "overtime_included";
  bbApplyBufferLines([pE], "acb");
  out.pE = { line: pE.line, pick: pE.pick, prov: pE.pick === "NO PLAY" ? null : bbVerifyUnifiedSimulationProvenance(pE).ok };
  delete window.__bbUnifiedMarketSimulation;
  return out;
});
ok("OVER walks down 3 lines", JSON.stringify(R.cOver) === "[159.5,158.5,157.5]", JSON.stringify(R.cOver));
ok("UNDER walks up 3 lines", JSON.stringify(R.cUnder) === "[161.5,162.5,163.5]", JSON.stringify(R.cUnder));
ok("the end of the ladder stops the walk", JSON.stringify(R.cEnd) === "[155.5]", JSON.stringify(R.cEnd));
ok("single line: no move", R.cSingle === 0);
ok("a listed line without a price is still used", JSON.stringify(R.cGap) === "[159.5,158.5]", JSON.stringify(R.cGap));
ok("whole numbers: UNDER takes the .5 line above, 162 -> 162.5", R.wUnder === "161.5|total=161.5|2 162.5|total=162.5|3", R.wUnder);
ok("whole numbers: OVER takes the .5 line below, 159 -> 158.5", R.wOver === "159.5|total=159.5|2 158.5|total=158.5|3", R.wOver);
ok("a list with whole numbers only still gives .5 lines", R.wOnly === "161.5|total=161.5|1 162.5|total=162.5|2" && R.wOnlyOver === "159.5|total=159.5|1 158.5|total=158.5|2", R.wOnly + " / " + R.wOnlyOver);
ok("a list that does not belong to the line is not used", R.wFar === 0);
ok("Cloudbet's only line 225 is used as 225.5", JSON.stringify(R.wMain) === '["225.5|total=225.5","225.5|total=225.5"]', JSON.stringify(R.wMain));
ok("a .5 line made from a whole number keeps its market's own list", JSON.stringify(R.wLadder) === "[224,225,226]", JSON.stringify(R.wLadder));
ok("handicap -4 is used as -3.5, a .5 handicap stays", JSON.stringify(R.wHcp) === "[-3.5,-3.5]", JSON.stringify(R.wHcp));
ok("a whole number typed by hand turns into its .5 line; everything else stays", JSON.stringify(R.wTyped) === JSON.stringify(["225.5", "225.5", "225.5", "111.5", "56.5", "-3.5", "+4.5", "+0.5", "-3.5", "", "220-230", "0"]), JSON.stringify(R.wTyped));
ok("and the engine reads it the same way, even without leaving the box", JSON.stringify(R.wParsed) === "[225.5,225.5,null,225.5]" && R.wHand === -3.5, JSON.stringify([R.wParsed, R.wHand]));
ok("ladder: same market only, suspended excluded", JSON.stringify(R.ladder) === JSON.stringify(["line+specifier:159.5", "line+specifier:160.5", "line+specifier:161.5"]), JSON.stringify(R.ladder));
ok("OVER pick buffered to 157.5", R.pO.line === 157.5 && R.pO.pick === "OVER 157.5" && R.pO.steps === 3 && R.pO.mid === 160.5 && R.pO.edge === 12, JSON.stringify(R.pO));
ok("buffered win probability higher than main line", R.pO.wp > R.pO.before, JSON.stringify(R.pO));
ok("buffered pick graded", /^[ABC]$/.test(String(R.pO.g)), JSON.stringify(R.pO));
ok("UNDER pick buffered up", R.pU.line === 163.5 && R.pU.pick === "UNDER 163.5" && R.pU.steps === 3, JSON.stringify(R.pU));
ok("non-totals market untouched", R.pOff.line === 160.5 && !R.pOff.steps);
ok("other fixture: untouched", R.pX === 160.5);
ok("single listed line: untouched", R.pS === 160.5);
ok("simulation pick valid on the main line", R.simMainOk === true && R.simMainWp > 0.5, JSON.stringify(R.simMainWp));
ok("simulation pick buffered", R.pM.line < 160.5 && R.pM.steps >= 1, JSON.stringify(R.pM));
ok("buffered simulation pick passes the integrity check", R.pM.prov && R.pM.prov.ok === true, JSON.stringify(R.pM.prov));
ok("buffered win chance comes from the simulation at the new line", Math.abs((R.pM.raw != null ? R.pM.raw : R.pM.wp) - R.pM.simLine) < 1e-9 && R.pM.selected === R.pM.wp && R.pM.model === "unified_full_market_simulation", JSON.stringify(R.pM));
ok("edge-only pick buffered with a valid simulation record", R.pE.pick === "NO PLAY" || R.pE.prov === true, JSON.stringify(R.pE));
ok("buffer provenance stamped (main line, edge, pick) and no price on the pick", R.prov && R.prov.v === "BB-BUFFER-LINE-V1" && R.prov.steps === R.pO.steps && R.prov.ml === 160.5 && R.prov.me === 9 && R.prov.mp === "OVER 160.5" && R.prov.noPrice, JSON.stringify(R.prov));
ok("no page errors", errors.length === 0, errors.join(" | "));
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " bb-buffer-line: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
