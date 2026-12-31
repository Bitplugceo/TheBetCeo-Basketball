/* Browser regression: the rule counts the very meetings that stand in the boxes, the last five only (owner's last-5 order, superseding the ten of 24 Dec 2026), in every league.
   The numbers are the public results of the game the owner asked about: of the last five meetings 4 of 5 and 3 of 5 pass, so those picks stay; the sixth and older meetings must not count. Nothing leaves the page. */
import { createRequire } from "module"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), file = "file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 900))); } };
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} });
await page.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.request().url().includes("/lock/v1/") ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"configured":true,"valid":true}' }) : r.abort()));
await page.goto(file); await page.waitForFunction(() => typeof bbLast5ApplyGate === "function" && !!window.engineRule, null, { timeout: 60000 });
const R = await page.evaluate(() => {
  const day = 864e5, now = Date.now(), hS = [90, 96, 84, 94, 112, 102, 101, 123, 110, 106], hA = [85, 68, 79, 88, 96, 83, 115, 116, 100, 96], aS = [120, 87, 88, 82, 89, 90, 105, 89, 87, 98], aA = [91, 72, 88, 76, 75, 85, 92, 91, 99, 98], bS = [80, 92, 98, 84, 94, 85, 101, 101, 78, 87], bA = [85, 65, 92, 81, 63, 90, 94, 99, 99, 87];
  bbLast5CutoffMs = () => now; getLeagueMarketEligibility = () => ({ playable: true, reason: "" }); bbH2HTargetPair = () => ({ teamAId: "1", teamBId: "2", verified: true, namespace: "" });
  /* five meetings of this season and the last one, five from 2024 and early 2025, and one of 2023 that never counts; every second one was played at the other team's place */
  const first = Date.UTC(2024, 0, 20), when = (i) => (i < 5 ? now - (20 + i * 25) * day : first + (9 - i) * 60 * day), cut = (x) => { const q = Math.floor(x / 4); return [q, q, q, x - 3 * q]; };
  const row = (t, a, b, i) => { const home = i % 2 === 0, m = home ? [a, b] : [b, a], p = m.map(cut); return { eventId: "m" + i, id: "m" + i, date: new Date(t).toISOString(), startTimestamp: Math.floor(t / 1000), teamAId: home ? "1" : "2", teamBId: home ? "2" : "1", scoreA: m[0], scoreB: m[1], fullScoreA: m[0], fullScoreB: m[1], h1A: p[0][0] + p[0][1], h1B: p[1][0] + p[1][1], h2A: p[0][2] + p[0][3], h2B: p[1][2] + p[1][3], qA: p[0], qB: p[1], status: "finished", competitionId: "1566", uniqueTournamentId: "1566" }; };
  const ten = hS.map((x, i) => row(when(i), x, hA[i], i)), old = row(Date.UTC(2023, 10, 3), 60, 60, 11), games = ten.concat([old]);
  const own = (s, o, t) => ({ overall: { overallGameRows5: s.map((x, i) => ({ eventId: t + i, date: new Date(now - (i + 1) * 3 * day).toISOString(), regulationScoreVerified: true, myFT: x, oppFT: o[i] })) } });
  const run = (lk, games) => {
    const el = document.getElementById("leagueSelect"); el.value = lk; bbLast5LeagueKey = () => lk; getCurrentCompetitionIdentity = () => ({ competitionId: "1566", seasonType: null }); AppState.context = Object.assign({}, AppState.context, { data: { league: lk, A: own(aS, aA, "A"), B: own(bS, bA, "B") } });
    const filled = bbApplyAutoH2HToBoxes(games, "1", {}), box = (id) => String(document.getElementById(id).value).split(",").map(Number), a = box("aFTH2H"), b = box("bFTH2H"), l = bbLast5H2H("ft") || [], ta = bbLast5H2H("team_a") || [], mar = bbLast5H2HMargins() || [], pro = bbValidatedH2HFallback("ft"), last = bbH2HFinalMeetings() || [];
    const gate = (k, line) => { const p = { league: lk, marketKey: k, line, pick: "UNDER " + line }; bbLast5ApplyGate(p, {}); return [p.pick, p.lastFive && p.lastFive.code, p.lastFive && p.lastFive.h2h && [p.lastFive.h2h.hits, p.lastFive.h2h.used]]; };
    return { lk, el: el.value, ok: filled.ok, msg: filled.message, box: [a, b], rule: l.map((x) => x.value), ruleA: ta.map((x) => x.value), margins: mar, pro: [pro.A, pro.B], last: last.length, ft: gate("ft", 182.5), ta: gate("team_a", 95.5), high: gate("ft", 215.5) };
  };
  return { list: ["cba", "nba", "wnba", "ncaaw", "ausnbl", "cba"].map((lk) => run(lk, games)), nine: run("cba", ten.slice(0, 9).concat([old])), eleven: run("cba", ten.concat([row(Date.UTC(2024, 0, 5), 60, 60, 12)])) };
});
const hS = [90, 96, 84, 94, 112, 102, 101, 123, 110, 106], hA = [85, 68, 79, 88, 96, 83, 115, 116, 100, 96], same = (x, y) => JSON.stringify(x) === JSON.stringify(y), T = hS.map((x, i) => x + hA[i]);
const all = (r, n) => same(r.box, [hS.slice(0, n), hA.slice(0, n)]) && same(r.rule, T.slice(0, n)) && same(r.ruleA, hS.slice(0, n)) && same(r.margins, hS.slice(0, n).map((x, i) => x - hA[i])) && same(r.pro, [hS.slice(0, n), hA.slice(0, n)]) && r.last === n;
ok("nine meetings and one of 2023: only the last five count, the one of 2023 does not", all(R.nine, 5), R.nine); ok("an eleventh meeting of 2024 does not count: only the last five count", all(R.eleven, 5), R.eleven);
for (const r of R.list) {
  ok(r.lk + ": the boxes show the last five meetings since 2024", r.ok && same(r.box, [hS.slice(0, 5), hA.slice(0, 5)]) && /H2H: 5 2024\+/.test(r.msg), r); ok(r.lk + ": the rule counts the very same five", same(r.rule, T.slice(0, 5)) && same(r.ruleA, hS.slice(0, 5)) && same(r.margins, hS.slice(0, 5).map((x, i) => x - hA[i])) && r.last === 5, [r.rule, r.ruleA, r.margins, r.last]);
  ok(r.lk + ": and so does the projection", same(r.pro, [hS.slice(0, 5), hA.slice(0, 5)]), r.pro); ok(r.lk + ": UNDER 182.5 has 4 of 5 behind it: the pick stays", r.ft[0] === "UNDER 182.5" && same(r.ft[2], [4, 5]), r.ft); ok(r.lk + ": UNDER 95.5 of team A has 3 of 5 behind it: the pick stays", r.ta[0] === "UNDER 95.5" && same(r.ta[2], [3, 5]), r.ta);
  ok(r.lk + ": a pick that five meetings back stays", /^UNDER/.test(r.high[0]) && same(r.high[2], [5, 5]), r.high);
}
ok("no page errors", errors.length === 0, errors.slice(0, 3)); await browser.close();
console.log((fail ? "FAIL" : "PASS") + " the five meetings in the boxes are the five that count: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
