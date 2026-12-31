/* Browser regression: in Hard, in every market, a pick stays only when the meetings AND the last five games back it (owner's order of 23 Dec 2026); without two meetings the form decides alone; Normal only shows both.
   Synthetic data only, nothing leaves the page. */
import { createRequire } from "module"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), file = "file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 900))); } };
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} });
await page.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.request().url().includes("/lock/v1/") ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"configured":true,"valid":true}' }) : r.abort()));
await page.goto(file); await page.waitForFunction(() => typeof bbLast5ApplyGate === "function" && !!window.engineRule, null, { timeout: 60000 });
const R = await page.evaluate(() => {
  const day = 864e5, now = Date.now(); let met = [], mar = [];
  bbLast5CutoffMs = () => now; getLeagueMarketEligibility = () => ({ playable: true, reason: "" }); bbLast5H2HMargins = () => mar; bbLast5H2H = () => met.map((v, i) => ({ fixtureId: "f" + i, timestamp: 9 - i, value: v }));
  /* games of a team, more than the last-five window holds, so the window itself is what is tested: own points, the other's points */
  const games = (l) => ({ overall: { overallGameRows5: l.map((x, i) => ({ eventId: "g" + i, date: new Date(now - (i + 1) * day).toISOString(), myFT: x[0], oppFT: x[1], regulationScoreVerified: true })) } }), n = (k, a, b) => Array.from({ length: 10 }, (_, i) => (i < k ? a : b));
  const run = (p, A, B, m) => { AppState.context = Object.assign({}, AppState.context, { data: { A: games(A), B: games(B) } }); met = mar = m; const o = Object.assign({ league: "nba" }, p), hit = bbLast5ApplyGate(o, {}); return [hit, o.pick, o.lastFive.code || "", bbShortWhyFactors(o).filter((t) => /check/.test(t)).join(" | ")]; };
  const over = [115, 110], under = [100, 99], ft = { marketKey: "ft", pick: "OVER 210.5", line: 210.5 }, ta = { marketKey: "team_a", pick: "UNDER 108.5", line: 108.5 }, hc = { marketKey: "handicap", pick: "TEAM A -5.5", line: -5.5 }, hb = { marketKey: "handicap", pick: "TEAM B +5.5", line: -5.5 }, w = { marketKey: "winner", pick: "TEAM B", line: null };
  const M = [220, 221, 222, 200, 200], big = [115, 100], lost = [100, 115], out = {
    both: run(ft, n(4, over, under), n(3, over, under), M), noForm: run(ft, n(2, over, under), n(5, over, under), M), noMet: run(ft, n(5, over, under), n(5, over, under), [220, 221, 200, 200, 200]), ten: run(ft, n(5, over, under), n(5, over, under), n(2, 220, 200)), six: run(ft, n(5, over, under), n(5, over, under), n(3, 220, 200)),
    never: run(ft, n(3, over, under), n(3, over, under), []), neverNo: run(ft, n(2, over, under), n(3, over, under), []), once: run(ft, n(5, over, under), n(5, over, under), [220, 210.5]), few: run(ft, n(2, over, under).slice(0, 4), n(5, over, under), M),
    team: run(ta, n(3, under, over), n(0, [120, 100], [120, 115]), [100, 101]), teamNo: run(ta, n(2, under, over), n(5, [120, 100], [120, 115]), [100, 101]),
    hcp: run(hc, n(3, big, lost), n(3, lost, big), [10, 12]), hcpForm: run(hc, n(3, big, lost), n(2, lost, big), [10, 12]), hcpMet: run(hc, n(3, big, lost), n(3, lost, big), [-3, 12]), plus: run(hb, n(3, lost, big), n(3, big, lost), [-3, 2]), win: run(w, n(3, lost, big), n(3, big, lost), [-3, -2]), winNo: run(w, n(2, lost, big), n(3, big, lost), [-3, -2]) };
  /* a pick that came past the first check */
  AppState.context.data = { A: games(n(2, over, under)), B: games(n(5, over, under)) }; met = M; const late = Object.assign({ league: "nba" }, ft); bbH2HFinalGate([late], "nba"); out.late = [late.pick, late.note];
  AppState.context.data = { A: games(n(4, over, under)), B: games(n(5, over, under)) }; met = []; const lf = Object.assign({ league: "nba" }, ft); bbH2HFinalGate([lf], "nba"); out.lateFew = [lf.pick, lf.note];
  out.hides = BB_MARKET_KEYS.map((k) => bbH2HHides({ marketKey: k, h2hStatus: "FAIL" })); out.gone = ["bbStrictQualificationDisabled", "bbStrongModeEnabled", "bbSetStrictQualificationMode", "appSettings"].filter((k) => k in window); 
  const b = document.getElementById("engineMode"), AP = window.BBAutoParlay._state(), g = () => ({ key: "x", league: "nba", value: "1", dayKey: "29990101", eventDate: new Date(now + day).toISOString(), status: "play", best: { pick: "x" }, alts: [], projections: [] }); out.start = [b.textContent, engineRule.tag()];
  AP.games.x = g(); b.click(); out.normal = [b.textContent, engineRule.tag(), AP.games.x.status, ...run(ft, n(2, over, under), n(2, over, under), [220, 200, 200, 200, 200]), bbH2HHides({ marketKey: "ft", h2hStatus: "FAIL" })];
  const nl = Object.assign({ league: "nba" }, ft); bbH2HFinalGate([nl], "nba"); out.normalLate = nl.pick;
  AP.games.x = g(); b.click(); out.back = [b.textContent, engineRule.tag(), AP.games.x.status]; delete AP.games.x; out.stored = Object.keys(localStorage).filter((k) => /MODE|STRICT|STRONG/i.test(k));
  return out;
});
const stays = (x) => !x[0] && x[1] !== "NO PLAY", stops = (x, code) => x[0] && x[1] === "NO PLAY" && x[2] === code;
ok("the meetings and both teams' form agree: the pick stays, and it says why", stays(R.both) && /3\/5 .*passed/.test(R.both[3]) && /A 4\/5 .*B 3\/5 .*passed/.test(R.both[3]), R.both);
ok("only the meetings agree: no play", stops(R.noForm, "FORM_FAIL") && stops(R.few, "FORM_FAIL"), [R.noForm, R.few]);
ok("only the form agrees: no play", stops(R.noMet, "H2H_SUPPORT_FAIL"), R.noMet);
ok("five meetings: 2 of 5 are not enough, 3 of 5 are", stops(R.ten, "H2H_SUPPORT_FAIL") && stays(R.six), [R.ten, R.six]);
ok("never met, or only once: the form decides alone", stays(R.never) && stays(R.once) && stops(R.neverNo, "FORM_FAIL") && /decides alone/.test(R.never[3]), [R.never, R.once, R.neverNo]);
ok("the last check lets the form decide alone too", R.lateFew[0] === "OVER 210.5", R.lateFew);
ok("a team total asks that team's own points only", stays(R.team) && stops(R.teamNo, "FORM_FAIL"), [R.team, R.teamNo]);
ok("a handicap and a winner follow the same rule, on the right side", stays(R.hcp) && stops(R.hcpForm, "FORM_FAIL") && stops(R.hcpMet, "H2H_SUPPORT_FAIL") && stays(R.plus) && stays(R.win) && stops(R.winNo, "FORM_FAIL"), [R.hcp, R.hcpForm, R.hcpMet, R.plus, R.win, R.winNo]);
ok("a pick that came past the first check is caught by the last one", R.late[0] === "NO PLAY" && /RECENT FORM/.test(R.late[1]), R.late);
ok("Auto Parlay leaves out what the meetings failed, in every market", R.hides.length > 16 && R.hides.every(Boolean), R.hides);
ok("the old modes are gone", !R.gone.length, R.gone);
ok("the page starts in Hard; Normal stops nothing and only marks it", R.start.join() === "Hard,meetings-form-last5-1" && R.normal[0] === "Normal" && R.normal[1] === "meetings-form-last5-1-n" && R.normal[3] === false && R.normal[4] === "OVER 210.5" && /3?\D*check:?.*failed/i.test(R.normal[6]) && /H2H check:.*failed/.test(R.normal[6]) && /Form check:.*failed/.test(R.normal[6]) && R.normal[7] === false && R.normalLate === "OVER 210.5", [R.start, R.normal, R.normalLate]);
ok("a game filled in one mode is filled again in the other, and the choice is not stored", R.normal[2] === "pending" && R.back.join() === "Hard,meetings-form-last5-1,pending" && !R.stored.length, [R.normal, R.back, R.stored]);
ok("no page errors", errors.length === 0, errors.slice(0, 3)); await browser.close();
console.log((fail ? "FAIL" : "PASS") + " bb page meetings: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
