// LOCKED #105
// LOCKED NOTE #105: old saved/tracked/shadow predictions corrected to the
// 1 Jan 2027 rules (odds/Superbet deleted, SportyBet market-level check,
// percentage edges, centre original, grade preserved). Settlement history
// (win/loss/push, score, settled time) is never rewritten.
import fs from "node:fs";
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log("FAIL", m); };
const read = p => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const body = p => read(p).split("\n").slice(1).join("\n");

// Load the real percentage-edge helper with its real league bases.
const win = { localStorage: null };
const store = new Map();
win.localStorage = {
  getItem: k => store.has(k) ? store.get(k) : null,
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
};
const ctx = { window: win, localStorage: win.localStorage, console };
const load = src => new Function(...Object.keys(ctx), src + "\nreturn { bbEdgePointsFor: typeof bbEdgePointsFor==='function'?bbEdgePointsFor:undefined, bbRegradeSavedPick: typeof bbRegradeSavedPick==='function'?bbRegradeSavedPick:undefined, bbRegradeShadowBlocked: typeof bbRegradeShadowBlocked==='function'?bbRegradeShadowBlocked:undefined, bbRegradeLearnerBatches: typeof bbRegradeLearnerBatches==='function'?bbRegradeLearnerBatches:undefined, BB_REGRADE_VERSION: typeof BB_REGRADE_VERSION!=='undefined'?BB_REGRADE_VERSION:undefined };")(...Object.values(ctx));
// normalizeLeagueKey + LEAGUE_BASES + bbEdgePointsFor, in page order pieces.
let api = {};
try {
  api = load("function normalizeLeagueKey(l){return String(l||'').trim().toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');}\n" +
    body("parts/03-leagues-and-teams/22-league-bases-02.js") + "\n" +
    body("parts/03-leagues-and-teams/22-league-bases-03.js") + "\n" +
    body("parts/03-leagues-and-teams/22-league-bases-04.js") + "\n" +
    body("parts/03-leagues-and-teams/22-league-bases.js") + "\n" +
    body("parts/10-tracked-picks/08b-regrade-saved-picks.js"));
} catch (e) { console.log("LOAD FAIL", e.message); }
const { bbEdgePointsFor, bbRegradeSavedPick, bbRegradeShadowBlocked, bbRegradeLearnerBatches, BB_REGRADE_VERSION } = api;
ok(typeof bbRegradeSavedPick === "function", "bbRegradeSavedPick exists");
ok(typeof bbRegradeShadowBlocked === "function", "bbRegradeShadowBlocked exists");
ok(typeof bbRegradeLearnerBatches === "function", "bbRegradeLearnerBatches exists");
if (typeof bbRegradeSavedPick !== "function") { console.log("FAIL bb-regrade-saved: " + pass + " passed, " + fail + " failed"); process.exit(1); }

const NOW = "2027-01-01T19:31:00.000Z";
const ftThr = bbEdgePointsFor("nba", "ft"); // real base, capped 4..7.5
ok(ftThr >= 4 && ftThr <= 7.5, "FT threshold from league base: " + ftThr);
const priced = () => ({ paidAtPick: 1.9, paid: 1.9, priceReceipt: { status: "PRICED", book: "bangbet", price: 1.9 }, closingReceipt: { status: "PRICED", book: "bangbet", price: 1.8 }, shadowPrice: { status: "PRICED", book: "superbet", price: 2.0 }, closingPrice: 1.8, closingOppPrice: 1.9, priceClvPct: 5, clv: 1.5, evPerUnit: 0.1, noVigProb: 0.52 });
const noPrice = p => ["paidAtPick","paid","priceReceipt","closingReceipt","shadowPrice","closingPrice","closingOppPrice","priceClvPct","clv","evPerUnit","noVigProb"].every(k => !(k in p));

// 1. Pending play below the new percentage edge -> NO PLAY, grade preserved, price gone.
{
  const p = { league: "nba", marketKey: "ft", predictionText: "OVER 220.5", originalPredictionText: "OVER 220.5", side: "over", line: 220.5, lineAtPick: 220.5, projection: 222, edge: 1.5, confidence: "B", confidenceGrade: "B", resultStatus: "pending", isLock: true, sportyMarketListed: true, ...priced() };
  const r = bbRegradeSavedPick(p, NOW);
  ok(p.predictionText === "NO PLAY" && p.regradedPlayStatus === "NO PLAY", "pending below % edge flips NO PLAY");
  ok(p.blockedPick === "OVER 220.5", "original pick kept as blockedPick");
  ok(p.confidenceGrade === "B" && p.confidence === "B", "grade preserved on NO PLAY");
  ok(noPrice(p), "price fields removed");
  ok(p.regradeVersion === BB_REGRADE_VERSION && p.regradedAt === NOW && p.corrected === true, "marked corrected/regraded with date");
  ok(p.nowOff === true && p.isLock === false, "pending NO PLAY never settles as a play, lock off");
  ok(r && r.changed === true && r.verdict === "NO PLAY", "result reports change");
  const again = JSON.stringify(p);
  bbRegradeSavedPick(p, "2027-01-02T00:00:00.000Z");
  ok(JSON.stringify(p) === again, "idempotent: second regrade changes nothing");
}
// 2. Pending play clearing the edge stands; exact SportyBet line missing but market offered stands.
{
  const p = { league: "nba", marketKey: "h1", predictionText: "UNDER 110.5", side: "under", line: 110.5, projection: 100, edge: -10.5, confidenceGrade: "A", resultStatus: "pending", sportyListed: false, sportyMarketListed: true, ...priced() };
  bbRegradeSavedPick(p, NOW);
  ok(p.predictionText === "UNDER 110.5" && p.regradedPlayStatus === "PLAY", "market offered on SportyBet (other line) still plays");
  ok(noPrice(p) && p.confidenceGrade === "A", "price gone, grade kept");
}
// 3. Market not offered on SportyBet -> NO PLAY that market only.
{
  const p = { league: "nba", marketKey: "q1", predictionText: "OVER 55.5", side: "over", line: 55.5, edge: 9, confidenceGrade: "A", resultStatus: "pending", sportyMarketListed: false };
  bbRegradeSavedPick(p, NOW);
  ok(p.regradedPlayStatus === "NO PLAY" && /SportyBet/.test(p.regradeReason), "market not offered = NO PLAY");
}
// 4. Settled win below new edge: verdict NO PLAY, history untouched.
{
  const p = { league: "nba", marketKey: "ft", predictionText: "OVER 220.5", side: "over", line: 220.5, edge: 1, confidenceGrade: "C", resultStatus: "win", engineResultStatus: "win", actualScore: "230", settledAt: "2026-12-20T00:00:00.000Z", ...priced() };
  bbRegradeSavedPick(p, NOW);
  ok(p.resultStatus === "win" && p.engineResultStatus === "win" && p.actualScore === "230" && p.settledAt === "2026-12-20T00:00:00.000Z", "settled win/score/time preserved");
  ok(p.predictionText === "OVER 220.5", "settled prediction text not rewritten");
  ok(p.regradedPlayStatus === "NO PLAY" && p.regradeChanged === true, "settled verdict corrected to NO PLAY");
  ok(noPrice(p), "settled price fields removed");
}
// 5. Settled loss that clears new edge stays PLAY verdict, loss preserved.
{
  const p = { league: "nba", marketKey: "team_a", predictionText: "OVER 110.5", side: "over", line: 110.5, edge: 12, confidenceGrade: "A", resultStatus: "loss", actualScore: "100" };
  bbRegradeSavedPick(p, NOW);
  ok(p.resultStatus === "loss" && p.regradedPlayStatus === "PLAY" && p.regradeChanged === false, "settled loss preserved, verdict PLAY");
}
// 6. NO PLAY only because of the old price/value door, edge clears -> play restored, grade restored from modelGrade.
{
  const p = { league: "nba", marketKey: "ft", predictionText: "NO PLAY", blockedPick: "OVER 220.5", originalPredictionText: "OVER 220.5", side: "over", line: 220.5, edge: 12, confidence: "UNRATED", confidenceGrade: "UNRATED", modelGrade: "B", resultStatus: "pending", noPlayReason: "The bookmaker pays too little for this pick: at its own win chance it would not earn money over time.", sportyMarketListed: true, ...priced() };
  bbRegradeSavedPick(p, NOW);
  ok(p.predictionText === "OVER 220.5" && p.regradedPlayStatus === "PLAY", "value-door NO PLAY restored");
  ok(p.confidenceGrade === "B", "grade preserved/restored from modelGrade");
  ok(!p.nowOff && noPrice(p), "restored pick settles normally, price gone");
}
// 7. NO PLAY for a still-valid reason (last-five) is not resurrected by edge alone.
{
  const p = { league: "nba", marketKey: "ft", predictionText: "NO PLAY", blockedPick: "OVER 220.5", side: "over", line: 220.5, edge: 12, confidenceGrade: "A", resultStatus: "pending", noPlayReason: "The last five games do not back OVER 220.5." };
  bbRegradeSavedPick(p, NOW);
  ok(p.predictionText === "NO PLAY" && p.regradedPlayStatus === "NO PLAY", "other-gate NO PLAY stays NO PLAY");
}
// 8. Winner never; handicap judged on FT percentage threshold.
{
  const w = { league: "nba", marketKey: "winner", predictionText: "HOME", side: "home", edge: 20, confidenceGrade: "A", resultStatus: "pending" };
  bbRegradeSavedPick(w, NOW);
  ok(w.regradedPlayStatus === "NO PLAY", "winner NO PLAY");
  const h = { league: "nba", marketKey: "handicap", predictionText: "HOME -5.5", side: "home", line: -5.5, edge: ftThr - 1, confidenceGrade: "B", resultStatus: "pending" };
  bbRegradeSavedPick(h, NOW);
  ok(h.regradedPlayStatus === "NO PLAY" && Math.abs(h.regradeThreshold - ftThr) < 1e-9, "handicap below FT% threshold NO PLAY");
  const h2 = { league: "nba", marketKey: "handicap", predictionText: "HOME -5.5", side: "home", line: -5.5, edge: ftThr + 1, confidenceGrade: "B", resultStatus: "pending" };
  bbRegradeSavedPick(h2, NOW);
  ok(h2.regradedPlayStatus === "PLAY", "handicap clearing FT% threshold plays");
}
// 9. Superbet-only saved pick -> NO PLAY; unknown SportyBet flag does not kill.
{
  const s = { league: "nba", marketKey: "ft", predictionText: "OVER 220.5", side: "over", line: 220.5, edge: 12, confidenceGrade: "A", resultStatus: "pending", priceReceipt: { status: "PRICED", book: "superbet", price: 1.9 } };
  bbRegradeSavedPick(s, NOW);
  ok(s.regradedPlayStatus === "NO PLAY" && noPrice(s), "Superbet-only pick NO PLAY, receipt gone");
  const u = { league: "nba", marketKey: "ft", predictionText: "OVER 220.5", side: "over", line: 220.5, edge: 12, confidenceGrade: "A", resultStatus: "pending" };
  bbRegradeSavedPick(u, NOW);
  ok(u.regradedPlayStatus === "PLAY", "unknown SportyBet flag does not kill saved pick");
}
// 10. Quarter / q1-team / h1-team percentage buckets.
{
  const q = { league: "nba", marketKey: "q3", predictionText: "OVER 55.5", side: "over", line: 55.5, edge: bbEdgePointsFor("nba", "q") - 0.5, confidenceGrade: "B", resultStatus: "pending" };
  bbRegradeSavedPick(q, NOW);
  ok(q.regradedPlayStatus === "NO PLAY", "quarter below 6% bucket NO PLAY");
  const t = { league: "nba", marketKey: "q1_team_a", predictionText: "OVER 27.5", side: "over", line: 27.5, edge: bbEdgePointsFor("nba", "q1t") + 0.5, confidenceGrade: "B", resultStatus: "pending" };
  bbRegradeSavedPick(t, NOW);
  ok(t.regradedPlayStatus === "PLAY", "q1 team clearing 8% bucket plays");
}
// 11. Shadow blocked log: verdict annotated, would-win result preserved, price gone.
{
  store.set("BB_SHADOW_BLOCKED", JSON.stringify([
    { eventId: "1", league: "nba", marketKey: "ft", side: "OVER", line: 220.5, proj: 233, reason: "price", result: "WOULD_WIN", actual: 230, paid: 1.9 },
    { eventId: "2", league: "nba", marketKey: "ft", side: "OVER", line: 220.5, proj: 221, reason: "volatility", result: "WOULD_LOSE", actual: 210 }
  ]));
  const out = bbRegradeShadowBlocked(NOW);
  const arr = JSON.parse(store.get("BB_SHADOW_BLOCKED"));
  ok(arr[0].regradedPlayStatus === "PLAY" && arr[0].result === "WOULD_WIN" && !("paid" in arr[0]), "shadow price-blocked now plays, result kept");
  ok(arr[1].regradedPlayStatus === "NO PLAY" && arr[1].result === "WOULD_LOSE", "shadow below edge stays NO PLAY, result kept");
  ok(out && out.total === 2, "shadow counts reported");
}
// 12. Learner/shadow batches: decision+result preserved, regradedDecision set, price gone.
{
  const batches = [{ id: "b1", league: "nba", shadowSlate: true, markets: [
    { marketKey: "ft", pick: "OVER 220.5", decision: "PLAY", side: "over", line: 220.5, edge: 1, confidence: "B", result: "WIN", paid: 1.9, priceReceipt: { price: 1.9 }, shadowPrice: { price: 2 } },
    { marketKey: "h1", pick: "NO PLAY", originalPick: "UNDER 110.5", decision: "NO PLAY", side: "under", line: 110.5, edge: -12, confidence: "A", result: null, reason: "No bookmaker shows a price for this pick now, so it is no pick." }
  ], autoTrackedPicks: [{ league: "nba", marketKey: "ft", predictionText: "OVER 220.5", side: "over", line: 220.5, edge: 1, confidenceGrade: "B", resultStatus: "pending", paidAtPick: 1.9 }] }];
  const out = bbRegradeLearnerBatches(batches, NOW);
  const m = batches[0].markets;
  ok(m[0].decision === "PLAY" && m[0].result === "WIN" && m[0].regradedDecision === "NO PLAY", "learner settled decision/result preserved, verdict corrected");
  ok(!("paid" in m[0]) && !("priceReceipt" in m[0]) && !("shadowPrice" in m[0]), "learner price fields removed");
  ok(m[1].decision === "NO PLAY" && m[1].regradedDecision === "PLAY", "learner price-door NO PLAY verdict PLAY");
  ok(batches[0].autoTrackedPicks[0].predictionText === "NO PLAY" && !("paidAtPick" in batches[0].autoTrackedPicks[0]), "shadow auto pick corrected");
  ok(out && out.markets === 2 && out.changed >= 2, "learner counts reported");
}
// 13. Wiring: load/normalize, worker sync, learner load/put, repair guard.
{
  ok(/bbRegradeSavedPick/.test(read("parts/10-tracked-picks/08-ensure-tracked-pick-keys-02.js")), "ensureTrackedPickKeys regrades on load/sync");
  ok(/bbRegradeShadowBlocked/.test(read("parts/10-tracked-picks/09-normalize-tracker-state-03.js")), "normalize regrades shadow log on load");
  ok(/regradedPlayStatus/.test(read("parts/10-tracked-picks/09-normalize-tracker-state.js")), "repair sweep cannot undo regrade NO PLAY");
  const worker = read("parts/19-server/12-sporty-route-02.js") + read("parts/19-server/13-write-tracker-state-02.js") + read("parts/19-server/12-sporty-route.js");
  ok(/priceReceipt/.test(worker) && /tk3Lean/.test(worker) && /regradeVersion/.test(worker), "worker strips price fields and prefers regraded copy");
  ok(/bbRegradeLearnerBatches/.test(read("parts/12-learner/25-learner-9-al-init-02.js")), "learner batches regraded on load");
  ok(/bbRegradeLearnerBatches/.test(read("parts/12-learner/21-learner-5-al-put-batch.js")), "learner batches regraded on save/vault sync");
  ok(read("parts/ORDER-index.html").includes("08b-regrade-saved-picks.js"), "regrade part joined into page");
}
console.log((fail ? "FAIL" : "PASS") + " bb-regrade-saved: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
