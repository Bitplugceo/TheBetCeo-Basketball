/* LOCKED NOTES of the second round: LOCKED #1503 (issue 805) */
/* The engine works from market lines alone: grades come from the win chance, a saved record holds no bookmaker price,
   the learners score plays x (win rate - minimum win rate) / minimum win rate, and a suspended market still gives the buffer its lines.
   Synthetic data only; every network request is blocked. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const E = require("../shared/bb-evidence-engine.js");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x))); } };
const browser = await chromium.launch(), page = await browser.newPage(), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(root, "index.html")); await page.waitForTimeout(2500);
const R = await page.evaluate(async () => {
  const out = { grades: {} };
  for (let e = 1; e <= 40; e += 1) { const q = { pick: "OVER 160.5", line: 160.5, edge: e, league: "acb", marketKey: "ft" }; const g = _bbGetConfidenceGradeRaw(q); (out.grades[g] = out.grades[g] || []).push(q.winProbability); }
  out.capA = applyD13EceGradeCap("A", "acb", "ft", { probabilityFittedN: 0 }); out.capB = applyD13EceGradeCap("B", "acb", "ft", { probabilityFittedN: 0 });
  out.cuts = [getParam("gradeCutB", "acb", "ft"), getParam("gradeCutA", "acb", "ft")];
  out.score = ["WIN", "LOSS", "PUSH", "VOID"].map(bbLineScore); out.min = BB_MIN_WIN_RATE;
  const mk = (ln, sus) => ({ id: "225", specifier: "total=" + ln, suspended: sus, outcomes: [{ id: "12", desc: "Over " + ln, odds: null }, { id: "13", desc: "Under " + ln, odds: null }] });
  const q = { mid: "225", specifier: "total=160.5" };
  out.susp = bbBufferLadderOf([mk(159.5, true), mk(160.5, true), mk(161.5, true)], q).map((x) => x.line);
  out.live = bbBufferLadderOf([mk(159.5, true), mk(160.5), mk(161.5)], q).map((x) => x.line);
  const ko = Date.now() + 5 * 36e5;
  const pick = { marketKey: "ft", pick: "OVER 160.5", displayPick: "OVER 160.5", line: 160.5, displayLineUsed: 160.5, proj: 168, edge: 7.5, winProbability: .61, pushProbability: 0, confidence: "B", odds: 1.91, marketPrice: 1.91, priceDecimal: 1.91, bufferPrice: 1.7, ev: .1 };
  window.bbALCapturePredictionBatch({ finalPicks: [pick], league: "acb", finalLines: { ft: 160.5 }, fixtureMeta: { eventId: "987654", eventDate: new Date(ko).toISOString(), homeTeam: "Home Test", awayTeam: "Away Test" } });
  await new Promise((r) => setTimeout(r, 500));
  const st = window.bbALGetState(), list = st && (st.batches || st.records || []), b = (Array.isArray(list) ? list : Object.values(list)).find((x) => x && String(x.eventId) === "987654");
  const keys = []; (function walk(o) { if (o && typeof o === "object") Object.keys(o).forEach((k) => { if (o[k] != null) keys.push([k, typeof o[k] === "object" ? null : o[k]]); walk(o[k]); }); })(b);
  out.saved = !!b; out.savedLine = b && b.markets && b.markets[0] && b.markets[0].line; out.priceKeys = keys.filter(([k, v]) => /odds|price|decimal|payout|stake|^roi$|^ev$|expectedvalue|bookmaker|bookvalue/i.test(k) || v === 1.91 || v === 1.7 || typeof v === "string" && !/^\d{4}-\d\d-\d\dT/.test(v) && v.includes("1.91") /* the thousandths of a clock time are no price */);
  return out;
});
ok("at least two of the three grades are reachable without any price, B among them", ["A", "B", "C"].filter((g) => R.grades[g]).length >= 2 && R.grades.B, Object.keys(R.grades));
ok("grade B starts at the win-chance cut", R.cuts[0] === .58 && R.cuts[1] === .65 && Math.min(...R.grades.B) >= .58 && (!R.grades.C || Math.max(...R.grades.C) < .58), [R.cuts, R.grades]);
ok("missing calibration holds an A at B and never turns a B into a C", R.capA === "B" && R.capB === "B", [R.capA, R.capB]);
ok("line score: win (1-m)/m, loss -1, push 0, void nothing", R.min === E.MIN_WIN_RATE && Math.abs(R.score[0] - .45 / .55) < 1e-12 && R.score[1] === -1 && R.score[2] === 0 && R.score[3] === null, R.score);
ok("a suspended market gives the buffer its own lines", JSON.stringify(R.susp) === "[159.5,160.5,161.5]", R.susp);
ok("a live market never steps onto a suspended line", JSON.stringify(R.live) === "[160.5,161.5]", R.live);
ok("a prediction is saved with its line", R.saved && R.savedLine === 160.5, [R.saved, R.savedLine]);
ok("the saved prediction holds no bookmaker price", R.saved && R.priceKeys.length === 0, R.priceKeys);
ok("no page errors", errors.length === 0, errors);
await browser.close();
/* learner choice: many plays at a good rate beat a few at a higher rate, and volume below the minimum rate never wins */
{
  const rows = (n, wins, edge, tag) => Array.from({ length: n }, (_, i) => ({ league: "l", market: "ft", eventKey: tag + i, key: tag + i, eventMs: i, edge, line: 100, actual: i < wins ? 110 : 90, decision: "PLAY", gateOk: true }));
  const good = rows(300, 180, 5, "g"), few = rows(20, 14, 9, "f"), bad = rows(400, 208, 2, "b"), all = good.concat(few, bad);
  const s = (t) => E.policyMetrics(all, t).score;
  ok("300 plays at 60% beat 20 plays at 70%", s(5) > s(9), [s(5), s(9)]);
  ok("the three scores themselves", Math.abs(s(5) - 32.73) < 1e-9 && Math.abs(s(9) - 5.45) < 1e-9 && Math.abs(s(2) - 10.91) < 1e-9, [s(5), s(9), s(2)]);
  ok("adding 400 plays at 52% lowers the score", s(2) < s(5), [s(2), s(5)]);
}
console.log((fail ? "FAIL" : "PASS") + " bb-page-line-only: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
