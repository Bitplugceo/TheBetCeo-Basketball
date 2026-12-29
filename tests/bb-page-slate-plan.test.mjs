/* LOCKED NOTES of the second round: LOCKED #1556 (issue 1076) */
/* The shadow slate opens only leagues that have an unpredicted game with lines on Cloudbet's list, and it asks once more for saved records whose
   download failed. A game is predicted again when its line moved, when its answer was only "not checked", and its new record takes the place of the older one; a game that
   gave nothing is not tried every hour. Games without an answer go first, a large league and leagues on hold do not keep the others waiting. Synthetic data; no real network. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x))); } };
const H = 36e5, now = Date.now(), CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const g = (id, tn, cat, home, away, inMs) => ({ eventId: id, cloudbetEventId: id, homeTeamName: home, awayTeamName: away, estimateStartTime: now + inMs, status: "TRADING", __tid: "b-" + tn, __tn: tn, __tcat: cat });
const GAMES = [g("c1", "NBA", "USA", "Boston Celtics", "Miami Heat", 3 * H), g("c2", "NBA", "USA", "Chicago Bulls", "New York Knicks", 4 * H), g("c3", "Euroleague", "International", "Real Madrid", "Olympiacos", 2 * H), g("c4", "Euroleague", "International", "Monaco", "Partizan", 90 * H)];
const tour = (evs) => { const by = {}; evs.forEach((e) => { (by[e.__tn] = by[e.__tn] || { id: e.__tid, name: e.__tn, categoryName: e.__tcat, events: [] }).events.push(e); }); return Object.values(by); };
async function open(query, vault, GAMES_ = GAMES, act, fixedAt = 0) {
  const b = await chromium.launch(), p = await b.newPage(), hits = {}, errors = [], logs = [];
  p.on("pageerror", (e) => errors.push(String(e))); p.on("console", (m) => { if (/^\[shadow-slate\]/.test(m.text())) logs.push(m.text().slice(15)); });
  await p.addInitScript(() => localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })));
  await p.route("**/*", (r) => {
    const u = r.request().url(); if (u.startsWith("file:")) return r.continue();
    const j = (o, s) => r.fulfill({ status: s || 200, contentType: "application/json", headers: CORS, body: JSON.stringify(o) });
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    const k = u.replace(/^https?:\/\/[^/]+/, "").split("?")[0]; hits[k] = (hits[k] || 0) + 1;
    if (u.includes("/lock/v1/")) return j({ ok: true, configured: true, valid: true });
    if (u.includes("/sporty/list")) return j({ bizCode: 10000, ok: true, provider: "cloudbet", page: 1, pageSize: 100, totalNum: GAMES_.length, eventCount: GAMES_.length, hasMore: false, endOfData: true, data: { tournaments: tour(GAMES_) } });
    const v = vault(u, j, r.request()); if (v) return v;
    if (/sportradar|espn|incrowd/i.test(decodeURIComponent(u))) hits.schedule = (hits.schedule || 0) + 1;
    return r.abort();
  });
  await p.goto("file://" + path.join(root, "index.html") + "?" + query); await p.evaluate((t) => { window.BBCompact.FIXED_AT_MS = t; }, fixedAt);
  if (act) { await p.waitForFunction(() => window.__bbALState && !/opening|not started/.test(window.__bbALState.dbStatus || "opening"), null, { timeout: 60000 }).catch(() => {}); await p.evaluate(act); }
  await p.waitForFunction(() => window.__bbShadowSlateStatus && window.__bbShadowSlateStatus.done, null, { timeout: 90000 }).catch(() => {});
  const st = await p.evaluate(() => { const s = window.__bbShadowSlateStatus; return s && { ids: ((window.__bbALState || {}).batches || []).map((b) => String(b && b.id)), done: s.done, games: s.games, tried: s.skippedJustTried || 0, captured: s.captured, skipped: s.skippedAlreadyCaptured, inWindow: s.gamesInWindow, leagues: Object.keys(s.leagues), errors: s.errors, missed: window.__bbALState.vault.lastMissedCount, n: window.__bbALState.batches.length }; });
  await b.close(); return { st, hits, errors, logs };
}
const rec = (i, extra) => Object.assign({ id: "BBAL-LEGACY-TRACKER-t" + i, rule: "meetings-form-1", source: "legacy-tracker-import", league: "nba", eventId: "e" + i, eventKey: "e" + i, eventDateMs: now - (30 + i) * H, capturedAtMs: now - (31 + i) * H, homeTeam: "H" + i, awayTeam: "A" + i, teamAName: "H" + i, teamBName: "A" + i, markets: [{ id: "m" + i, marketKey: "ft", line: 220.5, pick: "OVER 220.5", decision: "PLAY", side: "OVER", result: "WIN", actualValue: 230 }] }, extra || {});
/* a slate with stored predictions of every kind. x7 stands twice, the older one of the two is fine, the newer one is named by the list */
const NAMES = ["Boston Celtics", "Miami Heat", "Chicago Bulls", "New York Knicks", "Dallas Mavericks", "Denver Nuggets", "Phoenix Suns", "Utah Jazz", "Atlanta Hawks", "Orlando Magic", "Detroit Pistons", "Indiana Pacers", "Milwaukee Bucks", "Toronto Raptors", "Brooklyn Nets", "Sacramento Kings"];
const SLATE = Array.from({ length: 8 }, (_, i) => g("x" + (i + 1), "NBA", "USA", NAMES[2 * i], NAMES[2 * i + 1], (5 + i) * H)), stored = (i, id, ageH, extra) => Object.assign({ id, rule: "meetings-form-1", eventId: "espn" + i, league: "nba", homeTeam: NAMES[2 * i - 2], awayTeam: NAMES[2 * i - 1], eventDateMs: now + (4 + i) * H, capturedAtMs: now - ageH * H, hasLine: true, broken: false }, extra || {});
const ENTRIES = [stored(1, "R1", 2), stored(2, "R2", 9), stored(3, "R3", 3, { broken: true }), stored(4, "R4", 1, { broken: true }), stored(7, "R7a", 20), stored(7, "R7b", 9)];
const AGAIN = { ok: true, v: 1, at: now, ids: { R2: ["line moved", now - 9 * H], R7b: ["new result", now - 9 * H], R1: ["line moved", now - 30 * H] }, tried: { x5: [now - 1 * H, "NO_STATS", now + 7 * H], x6: [now - 7 * H, "NO_STATS", now + 8 * H] } };
/* the page's own way with made-up statistics: the older record of game y1 is a real answer, that of y2 only a fault; the new answer for y1 is a fault, for y2 and y3 a real one */
const RUN = [g("y1", "NBA", "USA", NAMES[0], NAMES[1], 5 * H), g("y2", "NBA", "USA", NAMES[2], NAMES[3], 6 * H), g("y3", "NBA", "USA", NAMES[4], NAMES[5], 7 * H), g("y4", "NBA", "USA", NAMES[6], NAMES[7], 8 * H)], FAULT = "NO PLAY — INCOMPLETE VERIFIED L10: Miami Heat: BBLast10 store read-back failed";
const act = `(() => {
  const FAULT = ${JSON.stringify(FAULT)}, sel = document.getElementById("fixtureSelect"), games = ${JSON.stringify(RUN)}.map((x, i) => ({ id: "ev" + (i + 1), cloud: x.eventId, home: x.homeTeamName, away: x.awayTeamName, at: x.estimateStartTime }));
  const capture = (g, line, reason) => window.bbALCapturePredictionBatch({ league: "nba", fixtureMeta: { eventId: g.id, eventDate: new Date(g.at).toISOString(), homeTeam: g.home, awayTeam: g.away, competitionId: "c", homeId: "h", awayId: "a" }, finalLines: {}, diagnostics: {},
    finalPicks: [{ marketKey: "ft", name: "FT Total", pick: reason ? "NO PLAY" : "UNDER " + line, displayPick: reason ? "NO PLAY" : "UNDER " + line, line, displayLineUsed: line, proj: line - 8, projection: line - 8, edge: -8, winProbability: 0.6, pushProbability: 0, confidence: "A", modelVersion: "m", noPlayReason: reason || "", reason: reason || "" }] });
  const names = (g) => { document.getElementById("teamAName").value = g.home; document.getElementById("teamBName").value = g.away; };
  /* what earlier runs left behind */
  window.__made = [0, 1].map((i) => { names(games[i]); const run = window.__bbShadowSlateRunId; window.__bbShadowSlateRunId = "SS-earlier"; const b = capture(games[i], 220.5, i ? FAULT : ""); window.__bbShadowSlateRunId = run; b.capturedAtMs = Date.now() - (i ? 9 : 2) * 36e5; return [b.id, b.capturedAtMs]; });
  window.loadFixtures = async () => { while (sel.options.length > 1) sel.remove(1); games.forEach((g) => { const o = document.createElement("option"); o.value = g.id; Object.assign(o.dataset, { home: g.home, away: g.away, homeId: "h", awayId: "a", eventDate: new Date(g.at).toISOString(), cloudbetEventId: g.cloud }); sel.appendChild(o); }); };
  window.onFixtureSelect = () => { const g = games.find((x) => x.id === sel.value); names(g); ["aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed"].forEach((id) => { document.getElementById(id).value = g.id === "ev4" ? "" : "100 101 102"; }); window.__bbFixtureFetchP = Promise.resolve(); };
  window.runEngine = async () => { const g = games.find((x) => x.id === sel.value); window.__ran = (window.__ran || []).concat(g.id); capture(g, 225.5, g.id === "ev1" ? FAULT : ""); window.__bbShadowAutoPicks = [{ eventId: g.id, pick: "UNDER 225.5", marketKey: "ft" }]; };
})()`;
/* a large college league whose games start first, four small leagues, one of them on hold as a whole; some of the games have an answer already and their line moved since */
const crowd = (first) => [["NCAA", "USA", [["Duke Blue Devils", "Kansas Jayhawks"], ["Purdue Boilermakers", "Houston Cougars"], ["Auburn Tigers", "Gonzaga Bulldogs"], ["Baylor Bears", "Arizona Wildcats"]], first], ["NBA", "USA", [[NAMES[0], NAMES[1]], [NAMES[2], NAMES[3]], [NAMES[4], NAMES[5]]], 9], ["Euroleague", "International", [["Real Madrid", "Olympiacos"], ["Monaco", "Partizan"]], 12], ["Eurocup", "International", [["Hapoel Jerusalem", "Besiktas"], ["Buducnost", "Turk Telekom"]], 6]]
  .flatMap(([tn, cat, teams, from], l) => teams.map(([h, a], i) => g("w" + l + i, tn, cat, h, a, (from + i / 4) * H)));
const CROWD = crowd(5), CROWD_NEAR = crowd(1); /* the same games, but men's college starts within four hours */
const HAD = ["w03", "w12", "w20", "w31"], CROWD_HAD = CROWD.filter((x) => HAD.includes(x.eventId)).map((x) => ({ id: "R" + x.eventId, rule: "meetings-form-1", eventId: x.eventId, league: { NCAA: "ncaa", NBA: "nba", Euroleague: "euroleague", Eurocup: "eurocup" }[x.__tn], homeTeam: x.homeTeamName, awayTeam: x.awayTeamName, eventDateMs: x.estimateStartTime, capturedAtMs: now - 9 * H, hasLine: true, broken: false }));
const CROWD_AGAIN = { ok: true, v: 1, at: now, ids: Object.fromEntries(CROWD_HAD.map((x) => [x.id, [x.eventId === "w31" ? "new result" : "line moved", now - 9 * H]])), tried: {} }, holdOf = (l) => `(() => { const real = window.bbEdgeLab.scopes; window.bbEdgeLab.scopes = (f) => { const m = new Map(real(f)); m.set("lg|${l}|", { type: "lg", league: "${l}", status: "PAUSED" }); return m; }; })()`;
const sent = [], tell = (u, j, again, entries) => {
  if (u.includes("shadow?fields=index")) return j({ ok: true, v: 1, count: entries.length, entries });
  if (u.includes("ready?again=1")) return again ? j(again) : j({ ok: false, error: "nothing_ready" }, 404);
  if (u.includes("batches?list=part")) return j({ ok: true, v: 1, ids: [], up: {}, next: null, tombs: [] });
  if (u.includes("/learn-sync/v1/meta")) return j({ ok: true, v: 1, meta: null });
};
const [A, B, C, D, E, F, G, N] = await Promise.all([
  open("bbShadowSlate=1&dryRun=1&horizonH=36&budgetMin=5", (u, j) => {
    if (u.includes("shadow?fields=index")) return j({ ok: true, v: 1, count: 1, entries: [{ id: "x", rule: "meetings-form-1", eventId: "sr1", league: "nba", homeTeam: "Boston Celtics", awayTeam: "Miami Heat", eventDateMs: now + 3 * H, capturedAtMs: now - H, hasLine: true }] });
    if (u.includes("batches?list=part")) return j({ ok: true, v: 1, ids: [], up: {}, next: null, tombs: [] });
    if (u.includes("/learn-sync/v1/meta")) return j({ ok: true, v: 1, meta: null });
  }),
  (() => {
    const rows = Array.from({ length: 90 }, (_, i) => rec(i)), ids = rows.map((r) => r.id).concat(["gone1", "gone2"]); let failed = 0;
    return open("bbShadowSlate=1&dryRun=1&horizonH=1&max=5&budgetMin=5", (u, j) => {
      if (u.includes("batches?list=part")) return j({ ok: true, v: 1, ids, up: {}, next: null, tombs: [] });
      if (u.includes("/learn-sync/v1/meta")) return j({ ok: true, v: 1, meta: null });
      if (u.includes("/learn-sync/v1/batches?")) {
        const want = new URL(u).searchParams.get("ids").split(",");
        if (!failed++) return j({ ok: false }, 503); /* one failed part */
        return j({ ok: true, v: 1, rows: rows.filter((r) => want.includes(r.id)) }); /* two are listed but never arrive */
      }
    });
  })(),
  open("bbShadowSlate=1&dryRun=1&horizonH=36&budgetMin=5", (u, j) => tell(u, j, AGAIN, ENTRIES), SLATE),
  open("bbShadowSlate=1&horizonH=36&budgetMin=5&verifyFast=0&settle=0", (u, j, q) => {
    if (u.includes("/learn-sync/v1/batches") && q.method() === "POST") { sent.push(...JSON.parse(q.postData()).rows); return j({ ok: true, v: 1, stored: 1 }); }
    return tell(u, j, null, []);
  }, RUN, act),
  open("bbShadowSlate=1&dryRun=1&horizonH=36&budgetMin=5", (u, j) => tell(u, j, CROWD_AGAIN, CROWD_HAD), CROWD, holdOf("eurocup")),
  open("bbShadowSlate=1&dryRun=1&horizonH=36&budgetMin=5", (u, j) => tell(u, j, CROWD_AGAIN, CROWD_HAD), CROWD, holdOf("ncaa")),
  open("bbShadowSlate=1&dryRun=1&horizonH=36&budgetMin=5", (u, j) => tell(u, j, AGAIN, ENTRIES), SLATE, null, now - 0.5 * H),
  open("bbShadowSlate=1&dryRun=1&horizonH=36&budgetMin=5", (u, j) => tell(u, j, CROWD_AGAIN, CROWD_HAD), CROWD_NEAR, holdOf("eurocup"))
]);
ok("slate finished", A.st && A.st.done, A);
ok("only the two unpredicted games inside the window are due, the NBA first", A.st && JSON.stringify(A.st.games.map((x) => x.id)) === '["c2","c3"]', A.st && A.st.games);
ok("the game already in the vault is skipped", A.st && A.st.skipped === 1 && A.st.inWindow === 3, A.st);
ok("no schedule feed was searched to find them", !A.hits.schedule, A.hits);
ok("a failed download is asked for again: every reachable record arrived", B.st && new Set(B.st.ids).size === B.st.ids.length && B.st.ids.length === B.st.n && B.st.n === 90 && B.st.missed === 2, B.st && [B.st.n, B.st.missed]);
ok("due: an old fault, a game never predicted, one that gave nothing seven hours ago; after them a moved line and a new result", C.st && C.st.games.map((x) => x.id + " " + x.why).join() === "x3 not checked,x6 new,x8 new,x2 line moved,x7 new result", C.st && C.st.games);
ok("not due: a prediction newer than the list's word, a fresh fault; and one tried an hour ago waits", C.st && C.st.skipped === 2 && C.st.tried === 1, C.st);
ok("the log says how many games are due and why", C.logs.some((l) => /2 already predicted, 1 tried a short time ago/.test(l) && /"line moved":1/.test(l) && /server's list holds 6/.test(l) && /again list holds 3/.test(l)), C.logs);
ok("without the lists the page's own records decide: the fault and the new games, not the real answer", D.st && D.st.games.map((x) => x.id + " " + x.why + " " + x.outcome).join() === "ev2 not checked CAPTURED,ev3 new CAPTURED,ev4 new NO_STATS", D.st && D.st.games);
const up = sent.filter((r) => r.eventId === "ev2"); ok("the new answer takes the place of the fault: same record name, sealed anew", up.length === 1 && up.every((r) => r.id === up[0].id && r.originalPredictionSnapshot.batchId === r.id && r.originalPredictionIntegrity === "VERIFIED" && r.markets[0].line === 225.5 && r.markets[0].id.startsWith(r.id + "|") && r.capturedAtMs > now - 6e4 && r.autoTrackedPicks.length === 1), up.map((r) => [r.id, r.capturedAtMs, r.originalPredictionIntegrity]));
ok("the log names what came out", D.logs.some((l) => /^CAPTURED \(again: not checked\): 1 games/.test(l)) && D.logs.some((l) => /^NO_STATS: 1 games \{"nba":1\}/.test(l)), D.logs.slice(-8));
const plan = (r) => r.st && r.st.games.map((x) => x.id + (x.why === "new" ? "" : " " + x.why)).join();
ok("the NBA first; then games without an answer first, the smallest league first and the large one last, then a league on hold; after them the moved lines and new results in the same order", plan(E) === "w10,w11,w12 line moved,w21,w00,w01,w02,w30,w03 line moved,w20 line moved,w31 new result", plan(E));
ok("LOCKED #2512: a due game that starts within four hours goes before every other one, after the NBA", plan(N) === "w10,w11,w12 line moved,w00,w01,w02,w03 line moved,w21,w30,w20 line moved,w31 new result", plan(N));
ok("a large league on hold waits for all the others, and a moved line there is predicted again too, last of all", plan(F) === "w10,w11,w12 line moved,w30,w21,w00,w01,w02,w31 new result,w20 line moved,w03 line moved" && F.logs.some((l) => /8 leagues to open/.test(l)), [plan(F), F.logs]);
ok("after a fix every game still to start is predicted once more, also one tried without a result before it", G.st && G.st.games.length === 8 && G.st.tried === 0 && G.st.skipped === 0 && G.st.games.filter((x) => x.why === "engine fixed").length === 5, G.st && G.st.games.map((x) => x.id + " " + x.why));
ok("no page errors", ![A, B, C, D, E, F, G, N].some((x) => x.errors.length), [A, B, C, D, E, F, G, N].map((x) => x.errors));
console.log((fail ? "FAIL" : "PASS") + " bb-page-slate-plan: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
