/* LOCKED NOTES of the second round: LOCKED #2333 (issue 796), LOCKED #2334 (issue 797) */
/* The honest win chance on the page: saved with every pick while it is tested, used for chance, grade and lock only once it
   is live, off with the emergency switch, and the same number the learner works out from the saved record. Test data
   only; the network is blocked. Run: node tests/bb-page-honest.test.mjs [folder for screenshots] */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url)), E = require("../shared/bb-evidence-engine.js"), shots = process.argv[2] || "";
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const now = Date.now(), test = { n: 640, games: 212, called: 0.5312, won: 0.5406, score: 0.24871, fairScore: 0.24963, vsFair: -0.00092, oldN: 640, oldCalled: 0.6874, oldScore: 0.26803 };
const honest = (state) => ({ v: E.HONEST_VERSION, state, sinceMs: now - 9 * 864e5, liveSinceMs: state === "LIVE" ? now - 864e5 : null, needs: state === "LIVE" ? [] : ["212 of 300 new games"], test,
  params: { v: E.HONEST_VERSION, atMs: now, trust: { "*": 0.2, ft: 0.1, h1: 0.3, q1: 0.4, "h1|acb": 0.5, handicap: 0.2 }, lean: { ft: 1, h1: 0 }, spread: { ft: 16.5, h1: 10.5, q1: 7.2, handicap: 11.7 }, cap: 0 },
  history: [{ atMs: now, from: "TESTING", to: state, why: state === "LIVE" ? "passed on 312 new games: called 53.1%, won 54.1%" : "first run of " + E.HONEST_VERSION }] });
const report = E.runAll([], { nowMs: now, promotions: null, currentThreshold: {}, advancePromotions: false }); report.source = { runner: "server" }; report.honest = Object.assign(honest("TESTING"), { before: Object.assign({}, test, { n: 170, games: 118 }), bars: [{ bar: 0.5, n: 900, games: 500, won: 0.541 }, { bar: 0.54, n: 210, games: 180, won: 0.572 }, { bar: 0.56, n: 0, games: 0, won: null }] });
const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: 412, height: 900 }, deviceScaleFactor: 2 });
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.addInitScript((r) => { try { localStorage.setItem("BB_EVIDENCE_REPORT_V1", JSON.stringify(r)); } catch (_e) {} }, report);
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(3000);
const R = await page.evaluate(({ testing, live }) => {
  const out = {}, P = window.bbEvPromotions, B = window.BBEvidence, reg = (h) => ({ v: 2, entries: {}, honest: h });
  const cfg = BB_UNIFIED_SIM_CONFIG, N = Number(cfg.simulations), ft = []; for (let i = 0; i < N; i++) ft.push(Math.round(169.5 + 24 * ((i + 0.5) / N - 0.5) * 2));
  const sim = { ok: true, version: cfg.version, simulations: N, samples: { ft }, marketSamples: { ft }, markets: {}, meta: { validSimulations: N, uncertaintySource: "synthetic test spread", overtimeModel: { formatKnown: true } } };
  const mk = (marketKey, line, edge, pick, x) => Object.assign({ marketKey, name: marketKey, league: "acb", line, displayLineUsed: line, proj: line + edge, edge, rawEdge: edge, displayEdge: edge, pick, displayPick: pick, fullModel: true, winProbability: 0.7, pushProbability: 0, lossProbability: 0.3, confidence: "A", confidenceGrade: "A", finalConfidenceGrade: "A", confidenceFinalized: true, marketIntegrity: { status: "CLEAR" } }, x || {});
  const make = () => { const s = mk("ft", 160.5, 9, "OVER 160.5", { marketSettlementScope: "overtime_included", bbBufV: "BB-BUFFER-LINE-V1", bbBufSteps: 0 }); bbApplyUnifiedSimulationToPick(s, sim); bbSetFinalConfidenceGrade(s, "A");
    return [s, mk("h1", 77, 8, "OVER 77", { bbBufV: "BB-BUFFER-LINE-V1", bbBufSteps: 3, bbBufMidLine: 80, bbBufMidEdge: 5 }), mk("q1", 40.5, -1, "NO PLAY", { bbBufV: "BB-BUFFER-LINE-V1", bbBufSteps: 0, winProbability: null, noPlayReason: "edge -1.0 pts below required", confidence: null }), mk("handicap", -4.5, -6, "AWAY", { proj: -1.5, marginProjection: -1.5 }), mk("winner", null, 5, "HOME", { winProbability: 0.8, odds: 1.91, marketPrice: 1.91 }), mk("w_ou", 160.5, 9, "TEAM A & OVER", { winProbability: 0.78, side: "home", wouDir: "over" })]; };
  const show = (p) => ({ w: p.winProbability, push: p.pushProbability, loss: p.lossProbability, dec: p.decisiveWinProbability, g: p.confidence, h: p.bbEvHonest, v: p.bbEvHonestV, old: p.bbEvOldWin, raw: p.winProbabilityRaw, pick: p.pick });
  const run = (r, off) => { P.state.fetchedAtMs = Date.now(); P.state.registry = r; if (off) P.kill(true); const l = make(), before = l.map(show); P.postSim(l, "acb", { eventId: "e1" }); if (off) P.kill(false); return { l, before, after: l.map(show) }; };
  const a = run(reg(testing)); out.testing = { before: a.before, after: a.after, live: P.state.honestLive };
  const b = run(reg(live)); out.live = { before: b.before, after: b.after, live: P.state.honestLive, prov: bbVerifyUnifiedSimulationProvenance(b.l[0]), trace: b.l[0].confidenceTrace && b.l[0].confidenceTrace.finalWinProbability };
  out.expect = b.l.map((p, i) => [["ft", 1, 160.5, 160.5, 9], ["h1", 1, 80, 77, 5], ["q1", -1, 40.5, 40.5, -1], ["handicap", -1, -4.5, -4.5, -6]][i]).filter(Boolean).map((x) => { const c = B.honestChance(live.params, { league: "acb", market: x[0], side: x[1], main: x[2], line: x[3], edge: x[4] }); return { chance: c.chance, win: c.win, push: c.push, grade: c.chance >= 0.65 ? "A" : c.chance >= 0.58 ? "B" : "C" }; });
  const pair = B.honestPair(live.params, { league: "acb", over: 1, line: 160.5, edge: 9, teamA: 1, hcpLine: -4.5, hcpEdge: -6 }); out.pair = { chance: pair.chance, win: pair.win, push: pair.push };
  P.state.registry = reg(live); const solo = make().filter((p) => p.marketKey === "w_ou"); P.postSim(solo, "acb", { eventId: "e1" }); out.soloWou = show(solo[0]);
  out.none = run(null).after; out.off = run(reg(live), true).after; out.otherVersion = run(reg(Object.assign({}, live, { v: "BB-HONEST-V0" }))).after;
  /* the lock follows the honest chance, and its record is read in the same kind of chance */
  P.state.registry = reg(live); const keep = window.getCanonicalTrackedPicksPool, t = new Date(Date.now() - 5 * 864e5).toISOString();
  window.getCanonicalTrackedPicksPool = () => [{ league: "acb", eventId: "o1", eventDate: t, marketKey: "ft", winProbability: 0.7, pushProbability: 0, resultStatus: "loss", isLock: true }, { league: "acb", eventId: "o2", eventDate: t, marketKey: "ft", winProbability: 0.7, pushProbability: 0, bbEvHonest: 0.52, resultStatus: "win", isLock: true }];
  out.history = [bbLockHistory(false).rows.map((r) => r.p), bbLockHistory(true).rows.map((r) => isFinite(r.p) ? r.p : null)];
  LockRankV1.resetCache(); const lp = b.l.slice(0, 2).concat(b.l[3]), li = selectLock(lp.map((p) => bbLockSelectorCandidateFromPick(p, "acb"))); out.lock = { li, key: lp[bbLockRankChoose(lp, li, "acb")].marketKey, best: lp.slice().sort((x, y) => y.decisiveWinProbability - x.decisiveWinProbability)[0].marketKey };
  window.getCanonicalTrackedPicksPool = keep;
  /* the learner's own answer from the saved record */
  const start = Date.now() + 5 * 36e5, meta = { eventId: "e1", eventDate: new Date(start).toISOString(), homeTeam: "Home FC", awayTeam: "Away FC", competitionId: "c1" };
  document.getElementById("teamAName").value = "Home FC"; document.getElementById("teamBName").value = "Away FC";
  const batch = bbALCapturePredictionBatch({ finalPicks: b.l, fixtureMeta: meta, league: "acb" });
  out.batch = !!batch; const slim = B.slimBatch(JSON.parse(JSON.stringify(batch || {}))), rows = slim ? B.flatten([slim]) : [];
  out.parity = rows.map((r) => { r.gateOk = true; const q = B.honestRow(r); if (!q) return [r.market, null]; const c = B.honestChance(live.params, q), m = slim.markets.find((x) => x.marketKey === r.market); return [r.market, Math.round(c.chance * 1e4) / 1e4, m.features && m.features.bbEvHonest, q.old]; });
  /* LOCKED NOTE #2334: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  out.batchAll = []; (function walk(o) { if (o && typeof o === "object") Object.keys(o).forEach((k) => { if (o[k] !== null && o[k] !== undefined) out.batchAll.push([k, typeof o[k] === "object" ? null : o[k]]); walk(o[k]); }); })(slim);
  /* the Learning page */
  const text = (h) => { P.state.registry = reg(h); if (typeof setTrackerModalView === "function") setTrackerModalView("configs"); window.renderConfigsPanel(); const el = document.getElementById("bbEvidenceHost"); return el ? el.textContent : ""; };
  out.pageLive = text(live); out.pageTesting = text(testing); P.state.registry = null;
  return out;
}, { testing: honest("TESTING"), live: honest("LIVE") });
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y), core = (l) => l.map((p) => [p.w, p.push, p.loss, p.dec, p.g, p.raw, p.pick]), near = (a, b) => Math.abs(a - b) < 1e-9, r4 = (v) => Math.round(v * 1e4) / 1e4;
/* LOCKED NOTE #2333: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* by hand: mean and spread of the made-up settings, the chance above and on the line from the normal curve. A winner has no level score: 0.594570 / (1 - 0.032758) = 0.614706, times 0.519335 */
const HAND = [[0.519335, 0, 0.519335], [0.683031, 0.033115, 0.706424], [0.522152, 0, 0.522152], [0.540846, 0, 0.540846], [0.319239, 0, 0.319239]];
ok("the honest chances are the ones worked out by hand", R.expect.concat(R.pair).length === 5 && R.expect.concat(R.pair).every((e, i) => [e.win, e.push, e.chance].every((v, k) => Math.abs(v - HAND[i][k]) < 1e-6)), JSON.stringify([R.expect, R.pair]));
ok("being tested: chance, grade and pick stay as they were", same(core(R.testing.before), core(R.testing.after)) && R.testing.live === 0, JSON.stringify(R.testing.after));
ok("being tested: the honest chance is saved with every pick that has a line", R.expect.every((e, i) => R.testing.after[i].h === r4(e.chance) && R.testing.after[i].v === E.HONEST_VERSION) && R.testing.after[4].h === undefined && R.testing.after.every((p) => p.old === undefined), JSON.stringify([R.expect, R.testing.after]));
ok("live: every played pick takes the honest chance, and it adds up to 1", [0, 1, 3].every((i) => near(R.live.after[i].w, R.expect[i].win) && near(R.live.after[i].push, R.expect[i].push) && near(R.live.after[i].w + R.live.after[i].push + R.live.after[i].loss, 1) && near(R.live.after[i].dec, R.expect[i].chance)) && R.live.live === 4, JSON.stringify(R.live.after));
ok("live: Winner & Total takes the honest chance of its two parts", near(R.live.after[5].w, R.pair.win) && near(R.live.after[5].dec, R.pair.chance) && R.live.after[5].h === r4(R.pair.chance) && R.live.after[5].old === 0.78 && R.live.after[5].g === "C" && R.pair.chance < 0.5, JSON.stringify([R.pair, R.live.after[5]]));
ok("live: Winner & Total without a handicap line keeps what it had", R.soloWou.w === 0.78 && R.soloWou.h === undefined, JSON.stringify(R.soloWou));
ok("live: the grade follows the honest chance with the owner's limits, A from 65% and B from 58%", [0, 1, 3].every((i) => R.live.after[i].g === R.expect[i].grade) && new Set(R.expect.map((e) => e.grade)).size > 1, JSON.stringify([R.expect.map((e) => e.grade), R.live.after.map((p) => p.g)]));
ok("live: the old chance is kept beside it", R.live.after[1].old === 0.7 && R.live.after[1].raw === 0.7 && R.live.after[0].old > 0.6, JSON.stringify(R.live.after));
ok("live: a pick without a line and a NO PLAY keep what they had", R.live.after[4].w === 0.8 && R.live.after[2].w === null && R.live.after[2].pick === "NO PLAY");
ok("live: a pick of the simulation still passes its own check", R.live.prov.ok === true && near(R.live.trace, R.expect[0].win), JSON.stringify(R.live.prov));
ok("no settings, the emergency switch or another version: nothing happens", [R.none, R.off, R.otherVersion].every((l) => same(core(l), core(R.testing.before)) && l.every((p) => p.h === undefined)));
ok("the lock's record never mixes old and honest chances", same(R.history, [[0.7, 0.7], [null, 0.52]]), JSON.stringify(R.history));
ok("the lock takes the best honest chance", R.lock.li >= 0 && R.lock.key === R.lock.best, JSON.stringify(R.lock));
ok("the learner works out the same chance from the saved record", R.batch && ["ft", "h1", "q1", "handicap"].every((k) => { const x = R.parity.find((y) => y[0] === k); return x && x[1] !== null && x[1] === x[2]; }), JSON.stringify(R.parity));
ok("the learner keeps comparing with the old chance", R.parity.find((x) => x[0] === "h1")[3] === 0.7, JSON.stringify(R.parity));
ok("no price field in the record", R.batchAll.length > 40 && !R.batchAll.some(([k, v]) => /odds|price|decimal|payout|stake|^roi$|^ev$|expectedvalue|bookmaker|bookvalue/i.test(k) || v === 1.91), JSON.stringify(R.batchAll.filter(([k, v]) => /odds|price|decimal|payout|stake|^roi$|^ev$|expectedvalue|bookmaker|bookvalue/i.test(k) || v === 1.91)));
ok("Learning page while it is tested", /Honest win chance BEING TESTED/.test(R.pageTesting) && /640 picks in 212 games\): won 54\.1%\. The honest chance said 53\.1%, the old one 68\.7%/.test(R.pageTesting) && /Still missing: 212 of 300 new games/.test(R.pageTesting) && /Older games \(170 picks/.test(R.pageTesting) && /honest 0\.249, the bookmaker's own chance 0\.250, old 0\.268/.test(R.pageTesting) && /From 54%: 210 picks, won 57\.2%/.test(R.pageTesting) && !/From 56%/.test(R.pageTesting), R.pageTesting.slice(0, 1200));
ok("Learning page once it is live", /Honest win chance LIVE/.test(R.pageLive) && /grades and lock use it since/.test(R.pageLive) && !/Still missing/.test(R.pageLive), R.pageLive.slice(0, 900));
ok("no page errors", errors.length === 0, errors.join(" | "));
if (shots) {
  for (const s of ["TESTING", "LIVE"]) {
    await page.evaluate(({ h }) => {
      window.bbEvPromotions.state.registry = { v: 2, entries: {}, honest: h }; window.renderConfigsPanel();
      const b = Array.from(document.querySelectorAll("#bbEvidenceHost b")).find((x) => x.textContent === "Honest win chance"), old = document.getElementById("honestShot"); if (old) old.remove();
      const box = document.createElement("div"); box.id = "honestShot"; box.style.cssText = "position:fixed;left:0;top:0;width:392px;padding:10px;z-index:2147483647;background:#0d1626;color:#eaf0f8;font:13px/1.45 system-ui,sans-serif"; box.innerHTML = b.parentElement.outerHTML; const d = box.querySelector("details"); if (d) d.open = true; document.body.appendChild(box);
    }, { h: honest(s) });
    await page.locator("#honestShot").screenshot({ path: path.join(shots, "honest-" + s.toLowerCase() + ".png") });
  }
}
await browser.close();
console.log((fail ? "FAIL" : "PASS") + " bb-page-honest: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
