/* No buffer (owner's order of 22 Dec 2026): every pick stands on the bookmaker's main line and what is NO PLAY there stays NO PLAY. A whole-number line (Cloudbet's UNDER 225) is
   never used: it becomes a .5 line, wherever it comes from. What was saved beside the main line (tracked picks, automatic picks, ready predictions) goes back to it. Synthetic data only. */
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
  const pO = mkPick(9, "OVER 160.5"), pU = mkPick(-9, "UNDER 160.5"), pN = mkPick(3, "NO PLAY"), pH = mkPick(9, "OVER 160.5"); pN.noPlayReason = "edge +3.0 pts below required 4.0 pts"; pH.marketKey = "handicap";
  out.half = bbApplyMainLines([pO, pU, pN, pH], "acb"); out.stay = [pO, pU, pN, pH].map((p) => [p.pick, p.line, p.edge, p.bbBufV || null, p.bbBufSteps == null ? null : p.bbBufSteps]);
  /* main line made from a whole number: UNDER keeps it, OVER takes the .5 line below; where the list holds the .5 line itself both stay */
  const list = (l) => { window.__bbLineStash = { k: { at: Date.now(), eventId: "123", fixture: "fx1", league: "acb", lines: { ftMarket: { line: 160.5, ladder: l.map(L) } } } }; };
  const go = (l, e, t) => { list(l); const p = mkPick(e, t), before = bbEvalForPick(mkPick(e, t), "acb").p; bbApplyMainLines([p], "acb"); return { pick: p.pick, line: p.line, edge: p.edge, steps: p.bbBufSteps, more: p.winProbability > before, grade: p.confidence, mid: "midLine" in p || "bbBufMidLine" in p }; };
  out.oneO = go([160], 9, "OVER 160.5"); out.oneU = go([160], -9, "UNDER 160.5"); out.manyO = go([158, 159, 160, 161, 162], 9, "OVER 160.5"); out.bothO = go([159.5, 160, 160.5, 161], 9, "OVER 160.5");
  list([160]); window.__bbSportyVerifiedEvent.fixture = "other"; const pX = mkPick(9, "OVER 160.5"); bbApplyMainLines([pX], "acb"); out.pX = pX.line; window.__bbSportyVerifiedEvent.fixture = "fx1";
  window.__bbLineStash = { k: { at: Date.now(), eventId: "123", fixture: "fx1", league: "acb", lines: { ftMarket: { line: 160.5, marketId: "225", specifier: "total=160.5", ladder: [L(160)] } } } };
  const cfg = BB_UNIFIED_SIM_CONFIG, N = Number(cfg.simulations), ft = [];
  for (let i = 0; i < N; i++) { const u = (i + 0.5) / N; ft.push(Math.round(169.5 + 12 * Math.sqrt(2) * (function erfinv(x) { const a = 0.147, l = Math.log(1 - x * x), t = 2 / (Math.PI * a) + l / 2; return Math.sign(x) * Math.sqrt(Math.sqrt(t * t - l / a) - t); })(2 * u - 1))); }
  const sim = { ok: true, version: cfg.version, simulations: N, samples: { ft }, marketSamples: { ft }, markets: {}, meta: { validSimulations: N, uncertaintySource: "synthetic test spread", overtimeModel: { formatKnown: true } } };
  window.__bbUnifiedMarketSimulation = sim;
  const pM = mkPick(9, "OVER 160.5"); pM.marketSettlementScope = "overtime_included";
  bbApplyUnifiedSimulationToPick(pM, sim);
  out.simMainOk = bbVerifyUnifiedSimulationProvenance(pM).ok; out.simMainWp = pM.winProbability;
  bbApplyMainLines([pM], "acb");
  const below = ft.filter((x) => x > pM.line).length / N;
  out.pM = { line: pM.line, wp: pM.winProbability, raw: pM.winProbabilityRaw, simLine: below, prov: bbVerifyUnifiedSimulationProvenance(pM), selected: pM.fullMarketSimulation && pM.fullMarketSimulation.selectedWin, model: pM.modelType };
  delete window.__bbUnifiedMarketSimulation;
  /* a whole-number handicap: the pick takes the half point on its own side, also with the teams the other way round; a list with the .5 line itself changes nothing */
  const hp = (side, L, margin) => { const own = side === "home" ? L : -L; return { marketKey: "handicap", name: "FT Handicap", league: "acb", line: L, edge: margin + L, rawEdge: margin + L, side, pick: "TEAM " + (side === "home" ? "A " : "B ") + (own > 0 ? "+" : "") + own, winProbability: 0.6, fullModel: true, whyPick: "x." }; };
  window.getFixtureSideRole = (s) => (s === "A" ? "home" : "away");
  const hm = (l) => l.map((x) => hc(x, 1.9, 1.9)), h1 = (l, side, L, margin) => { bbAutoInventory(hm(l)); const p = hp(side, L, margin), before = bbSignalOutcomeProbabilities(selectedSideEdgeForProbability(p.edge, side), "acb", "handicap", L, side).win; bbApplyMainLines([p], "acb"); return [p.pick, p.line, p.edge, p.line !== L ? p.winProbability > before : null]; };
  out.hcp = [h1([-4], "away", -3.5, -9), h1([-4], "home", -3.5, 14), h1([4], "home", -4.5, 15), h1([4], "away", -4.5, -9), h1([-4, -3.5], "away", -3.5, -9), h1([-3.5], "away", -3.5, -9)];
  type("hcpMarket", "-4"); { const p = hp("away", -3.5, -9); bbApplyMainLines([p], "acb"); out.hcpHand = [p.pick, p.line]; } { bbAutoInventory(hm([-4])); fs.value = ""; const p = hp("away", -3.5, -9); bbApplyMainLines([p], "acb"); out.hcpOther = p.pick; fs.value = "fx1"; } type("hcpMarket", "");
  /* saved before the order */
  const C = window.BBCompact, m = (pick, line, edge, win, mid, midPick, midEdge) => ({ id: "x", marketKey: "ft", pick, side: pick.split(" ")[0], line, edge, rawEdge: edge, winProbability: win, pushProbability: 0, confidence: "A", projection: 169.5, reason: "", features: mid == null ? { bbBufSteps: 0 } : { bbBufSteps: 3, bbBufMidLine: mid, bbBufMidPick: midPick, bbBufMidEdge: midEdge, isLock: true } });
  const was = m("OVER 157.5", 157.5, 12, 0.8413, 160.5, "OVER 160.5", 9), forced = m("OVER 157.5", 157.5, 6, 0.69, 160.5, "NO PLAY", 3), plain = m("OVER 160.5", 160.5, 9, 0.7), keep = JSON.stringify(was);
  const v = C.onMain(was), w = C.onMain(forced); out.view = [v.pick, v.line, v.edge, v.winProbability, v.confidence, C.offMain(v)]; out.none = [w.pick, w.line, w.edge, w.winProbability, w.reason]; out.untouched = C.onMain(plain) === plain && JSON.stringify(was) === keep;
  const rec = (id, x, o) => Object.assign({ id, eventId: id, rule: "meetings-form-1", shadowSlate: true, eventDateMs: Date.now() + 36e5, capturedAtMs: Date.now(), markets: [x] }, o || {});
  C.FIXED_AT_MS = 0; out.again = [C.again(C.light(rec("1", was)), Date.now(), {}), C.again(C.light(rec("1", plain)), Date.now(), {})];
  window.__data = { was, forced, plain, rec: null }; window.__rec = rec;
  return out;
});
/* the tracker's table */
const T = await page.evaluate(async () => {
  const D = window.__data, rec = window.__rec, S = AppState.tracker.state, H = 36e5, t0 = Date.now();
  const pk = (id, line, x) => ensureTrackedPickKeys(Object.assign({ pickId: "old-" + id + "-" + line, eventId: id, eventDate: new Date(t0 + H).toISOString(), league: "nba", homeTeam: "Home " + id, awayTeam: "Away " + id, marketKey: "ft", marketName: "FT Total", side: "over", line, lineAtPick: line, predictionText: "OVER " + line, edge: 12, winProbability: 0.84, confidenceGrade: "A", resultStatus: "pending", createdAt: new Date(t0 - 3 * H).toISOString(), autoPick: true }, x || {}));
  const st = window.__bbALState; st.batches = [rec("e1", D.was), rec("e2", D.forced), rec("e3", D.plain), rec("e4", D.was), rec("e5", Object.assign({}, D.plain, { line: 162.5, pick: "OVER 162.5" })), rec("e6", D.was), rec("e7", Object.assign({}, D.plain, { pick: "NO PLAY" }))];
  S.archivedPicks = []; S.activePicks = [pk("e1", 157.5, { isLock: true, sportyBook: { x: 1 } }), pk("e2", 157.5, { autoPick: false }), pk("e3", 160.5), pk("e4", 157.5, { eventDate: new Date(t0 - H).toISOString() }), pk("e5", 159.5), pk("e6", 157.5), pk("e6", 160.5, { autoPick: false }), pk("e7", 157.5), pk("e5", 150.5, { autoPick: false, marketKey: "ft" })];
  const did = await window.bbAutoPicks.toMainLine(), row = (p) => [p.eventId, p.line, p.predictionText, p.confidenceGrade, p.edge, !!p.isLock, p.lineCorrected ? p.lineCorrected.from : null].join("|");
  const out = { did, rows: S.activePicks.map(row), first: S.activePicks[0], shown: (document.getElementById("trackedPicksBody") || document.body).textContent.includes("160.5") };
  const again = await window.bbAutoPicks.toMainLine(); out.again = again.moved + again.out + again.twice; out.same = JSON.stringify(S.activePicks.map(row)) === JSON.stringify(out.rows);
  out.back = isPickDeleted(pk("e1", 157.5), S.deletedSignatures) && !isPickDeleted(S.activePicks[0], S.deletedSignatures);
  const auto = (x, lock) => ({ eventId: "a", marketKey: "ft", side: "over", line: 157.5, pick: "OVER 157.5", winProbability: 0.84, isLock: lock }), c = window.bbAutoPicks.collect([rec("a", D.was, { autoTrackedPicks: [auto(0, true)] }), rec("b", D.forced, { autoTrackedPicks: [Object.assign(auto(0, true), { eventId: "b" })] })], [], {}, t0);
  out.collect = c.picks.map((p) => [p.eventId, p.line, p.pick, p.isLock, p.autoPick].join("|")); return out;
});
ok("a whole-number handicap gives the half point to the side that is picked", JSON.stringify(R.hcp) === JSON.stringify([["TEAM B +4.5", -4.5, -13.5, true], ["TEAM A -3.5", -3.5, 10.5, null], ["TEAM A -3.5", -3.5, 11.5, true], ["TEAM B +4.5", -4.5, -13.5, null], ["TEAM B +3.5", -3.5, -12.5, null], ["TEAM B +3.5", -3.5, -12.5, null]]), JSON.stringify(R.hcp));
ok("typed by hand the same; another game's number never counts", R.hcpHand.join() === "TEAM B +4.5,-4.5" && R.hcpOther === "TEAM B +3.5", JSON.stringify([R.hcpHand, R.hcpOther]));
ok("Cloudbet's only line 225 is used as 225.5", JSON.stringify(R.wMain) === '["225.5|total=225.5","225.5|total=225.5"]', JSON.stringify(R.wMain));
ok("a .5 line made from a whole number keeps its market's own list", JSON.stringify(R.wLadder) === "[224,225,226]", JSON.stringify(R.wLadder));
ok("handicap -4 is used as -3.5, a .5 handicap stays", JSON.stringify(R.wHcp) === "[-3.5,-3.5]", JSON.stringify(R.wHcp));
ok("a whole number typed by hand turns into its .5 line; everything else stays", JSON.stringify(R.wTyped) === JSON.stringify(["225.5", "225.5", "225.5", "111.5", "56.5", "-3.5", "+4.5", "+0.5", "-3.5", "", "220-230", "0"]), JSON.stringify(R.wTyped));
ok("and the engine reads it the same way, even without leaving the box", JSON.stringify(R.wParsed) === "[225.5,225.5,null,225.5]" && R.wHand === -3.5, JSON.stringify([R.wParsed, R.wHand]));
ok("ladder: same market only, suspended excluded", JSON.stringify(R.ladder) === JSON.stringify(["line+specifier:159.5", "line+specifier:160.5", "line+specifier:161.5"]), JSON.stringify(R.ladder));
ok("no pick moves to a safer line, NO PLAY stays NO PLAY", R.half === 0 && JSON.stringify(R.stay) === JSON.stringify([["OVER 160.5", 160.5, 9, "BB-BUFFER-LINE-V1", 0], ["UNDER 160.5", 160.5, -9, "BB-BUFFER-LINE-V1", 0], ["NO PLAY", 160.5, 3, "BB-BUFFER-LINE-V1", 0], ["OVER 160.5", 160.5, 9, null, null]]), JSON.stringify([R.half, R.stay]));
ok("whole-number main line 160: OVER 159.5, UNDER 160.5", R.oneO.pick === "OVER 159.5" && R.oneO.line === 159.5 && R.oneO.edge === 10 && R.oneO.more && /^[ABC]$/.test(R.oneO.grade) && R.oneU.pick === "UNDER 160.5" && R.manyO.line === 159.5, JSON.stringify([R.oneO, R.oneU, R.manyO]));
ok("and it still counts as the main line", R.oneO.steps === 0 && !R.oneO.mid, JSON.stringify(R.oneO));
ok("a list that holds the .5 line itself: both sides stay there", R.bothO.line === 160.5, JSON.stringify(R.bothO));
ok("other fixture: untouched", R.pX === 160.5);
ok("simulation pick valid on the main line", R.simMainOk === true && R.simMainWp > 0.5, JSON.stringify(R.simMainWp));
ok("simulation pick takes the .5 line below the whole number", R.pM.line === 159.5, JSON.stringify(R.pM));
ok("the simulation pick passes the integrity check", R.pM.prov && R.pM.prov.ok === true, JSON.stringify(R.pM.prov));
ok("its win chance comes from the simulation at the new line", Math.abs((R.pM.raw != null ? R.pM.raw : R.pM.wp) - R.pM.simLine) < 1e-9 && R.pM.selected === R.pM.wp && R.pM.model === "unified_full_market_simulation", JSON.stringify(R.pM));
ok("a saved market reads as it was on the main line", R.view[0] === "OVER 160.5" && R.view[1] === 160.5 && R.view[2] === 9 && Math.abs(R.view[3] - 0.7734) < 2e-3 && R.view[4] === "A" && R.view[5] === false, JSON.stringify(R.view));
ok("one that was forced reads NO PLAY, with the reason", R.none[0] === "NO PLAY" && R.none[1] === 160.5 && R.none[3] === null && /below required at 160\.5/.test(R.none[4]) && !/line/i.test(R.none[4]), JSON.stringify(R.none));
ok("the record itself and markets on the main line stay as they are", R.untouched);
ok("the background run predicts such a game again", R.again[0] === "main line" && R.again[1] === "", JSON.stringify(R.again));
ok("tracked picks: on the main line, forced ones gone, started game untouched, no doubles, also not beside a pick made by hand (one row for a game and market); a newer prediction takes the open pick along", JSON.stringify(T.rows) === JSON.stringify(["e1|160.5|OVER 160.5|A|9|true|157.5", "e3|160.5|OVER 160.5|A|12|false|", "e4|157.5|OVER 157.5|A|12|false|", "e5|162.5|OVER 162.5|A|9|false|", "e6|160.5|OVER 160.5|A|12|false|", "e7|157.5|OVER 157.5|A|12|false|"]) && T.did.moved === 1 && T.did.out === 1 && T.did.twice === 1, JSON.stringify([T.did, T.rows]));
ok("the old booking and number are gone, the table shows the new line", !T.first.sportyBook && T.first.pickId !== "old-e1-157.5" && T.shown, JSON.stringify(T.first).slice(0, 300));
ok("a second pass changes nothing and the old copy stays out", T.again === 0 && T.same && T.back, JSON.stringify([T.again, T.same, T.back]));
ok("automatic picks come in on the main line, forced ones not at all", JSON.stringify(T.collect) === '["a|160.5|OVER 160.5|true|true"]', JSON.stringify(T.collect));
ok("no page errors", errors.length === 0, errors.join(" | "));
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " bb-buffer-line: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
