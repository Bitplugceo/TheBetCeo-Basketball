/* Browser: the ready predictions of the background run stand in the app without a tap (22 Dec: they lay on the server and never reached the phone). Auto Parlay, the league window,
   a single match and the tracker; newer ones, faults, forgotten ones, and a start without a connection. Synthetic data only. */
import { createRequire } from "module"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { readyRow, pack, stepsOf, tagOf } from "../tools/ready-job.mjs";
const { chromium } = createRequire(import.meta.url)("playwright"), root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), html = fs.readFileSync(path.join(root, "index.html"), "utf8");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 900))); } };
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "X-Ready-Tag" }, H = 36e5;
const browser = await chromium.launch(), errors = [];
/* a server with a ready file; hits counts what is asked for */
const net = { gz: null, tag: "a".repeat(32), off: false, ids: [], hits: {}, asked: [] };
async function phone(before) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript((b) => { try { if (localStorage.getItem("BB_LOCK_TOKEN_V2")) return; localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); Object.keys(b || {}).forEach((k) => localStorage.setItem(k, JSON.stringify(b[k]))); } catch (_e) {} }, before);
  await context.route("**/*", (r) => {
    const q = r.request(), u = q.url(); if (u === "http://phone.test/") return r.fulfill({ status: 200, contentType: "text/html", body: html });
    if (q.method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS }); if (net.off) return r.abort();
    const j = (o, s) => r.fulfill({ status: s || 200, contentType: "application/json", headers: CORS, body: JSON.stringify(o) }), k = decodeURIComponent(u).replace(/^https?:\/\/[^/]+/, "").split("?")[0]; net.hits[k] = (net.hits[k] || 0) + 1;
    if (/sportradar|espn|incrowd|\/bb\/c/i.test(decodeURIComponent(u))) net.asked.push(u.slice(0, 160));
    if (u.includes("/lock/v1/")) return j({ ok: true, locked: false });
    if (u.includes("/learn-sync/v1/ready")) { if (!net.gz) return j({ ok: false, error: "nothing_ready" }, 404); const have = new URL(u).searchParams.get("have") || ""; net.have = (net.have || []).concat(have); if (have && have === net.tag) return j({ ok: true, v: 1, same: true });
      if (net.steps && net.steps[have]) return r.fulfill({ status: 200, headers: Object.assign({ "content-type": "application/gzip" }, CORS), body: net.steps[have] }); return r.fulfill({ status: 200, headers: Object.assign({ "X-Ready-Tag": net.tag, "content-type": "application/gzip" }, CORS), body: net.gz }); }
    if (u.includes("batches?list=part")) return j({ ok: true, v: 1, ids: net.ids, up: Object.fromEntries(net.ids.map((i) => [i, 1])), next: null, tombs: [] });
    if (u.includes("/learn-sync/v1/batches?")) { const ids = new URL(u).searchParams.get("ids"); if (!ids || /repaired/.test(u)) return j({ ok: true, v: 1, rows: [] }); net.loaded = (net.loaded || []).concat(ids.split(",")); if (net.answer) return net.answer(ids.split(",")).then((rows) => j({ ok: true, v: 1, rows })); return j({ ok: true, v: 1, rows: [] }); }
    if (u.includes("/learn-sync/v1/meta")) return j({ ok: true, v: 1, meta: null });
    if (u.includes("/sporty/list")) return j({ ok: true, provider: "cloudbet", page: 1, pageSize: 100, totalNum: 0, eventCount: 0, hasMore: false, endOfData: true, partial: false, events: [], data: { tournaments: [] } });
    return r.abort();
  });
  const page = await context.newPage(); page.on("pageerror", (e) => errors.push(String(e)));
  const start = async () => { await page.goto("http://phone.test/"); await page.waitForFunction(() => window.BBAutoParlay && window.bbReady && window.bbAutoPicks && window.bbALCapturePredictionBatch, null, { timeout: 60000 }); };
  await start(); return { page, start, close: () => context.close() };
}
const wait = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 6000 }).then(() => true, () => false);
/* what the table shows */
const table = (page) => page.evaluate(() => { const S = BBAutoParlay._state(); return { leagues: S.cfg.leagues.slice().sort(), all: S.cfg.allReady, rows: Array.from(document.querySelectorAll("#apAllTbl tbody tr")).map((t) => Array.from(t.children).map((c) => c.textContent.trim())), games: Object.values(S.games).map((g) => ({ l: g.league, home: g.home, status: g.status, src: g.src || "", best: g.best && g.best.pick || "", why: (g.projections[0] || {}).reason || "" })), status: document.getElementById("apStatus").textContent, button: document.getElementById("apReadyBtn").textContent + "|" + document.getElementById("apReadyBtn").style.display, empty: (document.querySelector("#apAllWrap .apEmpty") || {}).textContent || "" }; });

/* records exactly as the background run seals them */
const maker = await phone();
const now = Date.now(), today = new Date(now); today.setHours(23, 30, 0, 0); const at = Math.min(now + 3 * H, today.getTime()) > now + 6e5 ? Math.min(now + 3 * H, today.getTime()) : now + 3 * H, day = await maker.page.evaluate((t) => { const d = getLocalDateKeyFromISO(new Date(t).toISOString()); return d === getLocalDateKey(0) ? 0 : 1; }, at);
const make = (list) => maker.page.evaluate((list) => list.map((x) => {
  document.getElementById("teamAName").value = x.home; document.getElementById("teamBName").value = x.away;
  const b = window.bbALCapturePredictionBatch({ league: x.league, fixtureMeta: { eventId: x.event, eventDate: new Date(x.at).toISOString(), homeTeam: x.home, awayTeam: x.away, competitionId: "c-" + x.league, homeId: "h", awayId: "a" }, finalLines: {}, diagnostics: {},
    finalPicks: x.picks.map((p) => ({ marketKey: p[0], name: p[0] === "ft" ? "FT Total" : "1H Total", marketName: "x", pick: p[1], displayPick: p[1], line: p[2], displayLineUsed: p[2], proj: p[2] - 6, projection: p[2] - 6, edge: -6, winProbability: p[3], pushProbability: 0, confidence: p[4] || "A", effectiveThreshold: 5, modelVersion: "test-model", noPlayReason: p[5] || "", reason: p[5] || "" })) });
  if (!b) return null; const r = JSON.parse(JSON.stringify(b)); r.shadowSlate = true; if (x.id) r.id = x.id;
  r.autoTrackedPicks = x.picks.filter((p) => p[1] !== "NO PLAY").map((p) => ({ eventId: x.event, marketKey: p[0], name: "FT Total", pick: p[1], displayPick: p[1], line: p[2], lineAtPick: p[2], side: /UNDER/.test(p[1]) ? "under" : "over", league: x.league, homeTeam: x.home, awayTeam: x.away, matchup: x.home + " vs " + x.away, eventDate: new Date(x.at).toISOString(), winProbability: p[3], confidenceGrade: "A", createdAt: new Date().toISOString(), autoPick: true }));
  return r;
}), list);
const FAULT = "NO PLAY — INCOMPLETE VERIFIED L10: Paderborn Baskets: BBLast10 store read-back failed", G = {
  nba: { league: "nba", event: "sr:match:101", home: "Boston Celtics", away: "Miami Heat", at, picks: [["ft", "UNDER 220.5", 220.5, 0.66], ["h1", "UNDER 110.5", 110.5, 0.6, "B"]] },
  euro: { league: "euroleague", event: "sr:match:102", home: "Real Madrid", away: "Olympiacos", at, picks: [["ft", "OVER 160.5", 160.5, 0.61, "B"]] },
  none: { league: "euroleague", event: "sr:match:103", home: "Partizan", away: "Zalgiris", at, picks: [["ft", "NO PLAY", 158.5, null, "UNRATED", "Edge 1.2 below required 5"]] } };
const recs = await make([G.nba, G.euro, G.none]); ok("three records were made", recs.every((r) => r && r.originalPredictionIntegrity === "VERIFIED"), recs.map((r) => r && r.originalPredictionIntegrity));
const file = (rows, t) => { net.gz = pack(rows.map((r) => readyRow(r, Date.now())), Date.now()); net.tag = String(t).repeat(32).slice(0, 32); net.ids = rows.map((r) => r.id); }; file(recs, "a");

/* a new phone: nothing chosen, nothing tapped but the screen itself */
const A = await phone({ BB_AUTOPARLAY_V1: { v: 1, cfg: { day } } }), p = A.page;
ok("the file is loaded by itself", await wait(p, () => window.bbReady.state.rows.length === 3 && window.bbReady.state.from === "server"), await p.evaluate(() => [window.bbReady.state.error, window.bbReady.state.rows.length]));
net.asked.length = 0; await p.evaluate(() => window.BBAutoParlay.open()); ok("all ready games fill the table without a tap", await wait(p, () => document.querySelectorAll("#apAllTbl tbody tr").length === 2)); let t = await table(p);
ok("their leagues are chosen by themselves", t.all === true && t.leagues.join() === "euroleague,nba" && t.games.length === 3, t);
ok("strongest first, with line, pick, grade and chance", /Boston Celtics vs Miami Heat/.test(t.rows[0][2]) && t.rows[0].slice(4).join("|") === "220.5|UNDER 220.5|A|66%", t.rows);
ok("the game without a pick counts as no play", t.games.find((g) => g.home === "Partizan").status === "projection" && /2 play/.test(t.status) && /1 no play/.test(t.status), t.status);
ok("nothing was fetched for them", net.asked.length === 0, net.asked);
await p.click("#apReadyBtn"); t = await table(p); ok("switched off, only leagues chosen by hand stay, and one tap brings them back", t.all === false && !t.leagues.length && /3 ready/.test(t.empty) && /Show all ready games/.test(t.empty), t);
await p.click("#apShowAllReady"); ok("the button shows them again", await wait(p, () => document.querySelectorAll("#apAllTbl tbody tr").length === 2 && BBAutoParlay._state().cfg.allReady === true));
await p.click("#apLeaguesBtn"); const lw = await p.evaluate(() => Array.from(document.querySelectorAll("#apLeagueList label")).map((l) => l.textContent)); ok("the league window counts the ready games, also without the bookmaker's list", /Every league with ready predictions.*2 leagues, 3 games/.test(lw[0]) && lw.some((x) => /2 games.*⚡ 2 ready/.test(x)) && lw.some((x) => /1 game .*⚡ 1 ready/.test(x)), lw);
await p.evaluate(() => { const c = Array.from(document.querySelectorAll("#apLeagueList input")).find((x) => x.value === "nba"); c.click(); document.getElementById("apLeagueDone").click(); }); await p.waitForTimeout(150); t = await table(p); ok("a league taken out by hand stays out", t.all === false && t.leagues.join() === "euroleague" && t.rows.length === 1, t);
await p.click("#apReadyBtn"); await wait(p, () => document.querySelectorAll("#apAllTbl tbody tr").length === 2);

/* tracker and learner */
ok("the picks stand in the tracker as automatic ones", await wait(p, () => AppState.tracker.state.activePicks.filter((x) => x.autoPick === true).length === 3), await p.evaluate(() => [AppState.tracker.state.activePicks.length, window.__bbAutoImportLast, window.bbReady.state.error]));
await p.evaluate(() => window.bbALVaultRestore(true)); const lr = await p.evaluate(async () => { await window.bbAutoPicks.importAuto(); const b = window.__bbALState.batches, d = await new Promise((r) => { const q = indexedDB.open("BB_AUTONOMOUS_LEARNER_DB_V1"); q.onsuccess = () => { const g = q.result.transaction("batches").objectStore("batches").getAll(); g.onsuccess = () => r(g.result); }; }); return { n: b.length, ids: new Set(b.map((x) => x.id)).size, stored: d.length, clean: d.every((x) => !x.autoTrackedPicks), picks: AppState.tracker.state.activePicks.length }; });
ok("the learner has each game once, also on the phone, and the sync loads none a second time", lr.n === 3 && lr.ids === 3 && lr.stored === 3 && lr.clean && lr.picks === 3 && !(net.loaded || []).length, [lr, net.loaded]);

/* a game predicted again */
const more = await make([Object.assign({}, G.nba, { id: recs[0].id, picks: [["ft", "OVER 224.5", 224.5, 0.7]] })]); file([more[0], recs[1], recs[2]], "b"); await p.evaluate(() => window.bbReady.pull(true));
ok("a game that was predicted again shows the newer pick by itself", await wait(p, () => /OVER 224\.5/.test(document.getElementById("apAllTbl").textContent) && !/UNDER 220\.5/.test(document.getElementById("apAllTbl").textContent)), (await table(p)).rows);
ok("and replaces the older one in the learner", await p.evaluate((id) => { const b = window.__bbALState.batches.filter((x) => x.id === id); return b.length === 1 && b[0].markets.some((m) => m.line === 224.5); }, recs[0].id));
ok("asked again, the server only says that nothing is newer", await p.evaluate(async () => { const r = window.bbReady.state.rows; await window.bbReady.pull(true); return window.bbReady.state.rows === r && !window.bbReady.state.error; }));

/* answers of the phone itself */
await p.evaluate((F) => { const g = Object.values(BBAutoParlay._state().games), of = (n) => g.find((x) => x.home === n), m = of("Real Madrid"), z = of("Boston Celtics"); Object.assign(m, { status: "projection", src: "", best: null, alts: [], at: Date.now(), projections: [{ market: "FT Total", marketKey: "ft", line: 160.5, pick: "NO PLAY", reason: F }] }); Object.assign(z, { src: "", at: Date.now(), best: Object.assign({}, z.best, { pick: "UNDER 226.5", line: 226.5 }) }); z.alts = [z.best]; }, FAULT);
await p.evaluate(() => window.BBAutoParlay.ready.show()); t = await table(p); ok("a fault gives way to the ready prediction, a newer answer of the phone stays", t.games.find((g) => g.home === "Real Madrid").best === "OVER 160.5" && t.games.find((g) => g.home === "Boston Celtics").best === "UNDER 226.5", t.games);

/* one match on the main page */
const card = async (home, away) => { await p.evaluate(([h, a, d]) => { const l = document.getElementById("leagueSelect"), s = document.getElementById("fixtureSelect"); l.value = "euroleague"; s.innerHTML = ""; const o = document.createElement("option"); o.value = "sr:match:102"; o.dataset.home = h; o.dataset.away = a; o.dataset.eventDate = d; s.appendChild(o); s.value = o.value; }, [home, away, new Date(at).toISOString()]); await p.waitForTimeout(250); return p.evaluate(() => { const b = document.getElementById("bbReadyCard"); return b && b.style.display !== "none" ? b.textContent : ""; }); };
await p.evaluate(() => { window.onFixtureSelect = () => {}; }); const c1 = await card("Real Madrid", "Olympiacos"), c2 = await card("Another Team", "Olympiacos"), c3 = await card("Partizan", "Zalgiris");
ok("a chosen match shows its ready prediction at once", /Ready prediction, made 1 min ago/.test(c1) && /FT Total/.test(c1) && /OVER 160\.5/.test(c1) && /61%/.test(c1) && /B$/.test(c1), c1); ok("another match shows none, a game without a pick says so", c2 === "" && /No pick in this game/.test(c3), [c2, c3]);
await card("Real Madrid", "Olympiacos"); await p.evaluate(() => document.getElementById("runBtn").dispatchEvent(new MouseEvent("click"))); ok("Run takes it away", await p.evaluate(() => document.getElementById("bbReadyCard").style.display === "none"));

/* what is stored, and a start without a connection */
const saved = await p.evaluate(async () => { window.dispatchEvent(new Event("pagehide")); await new Promise((r) => setTimeout(r, 300)); const s = JSON.parse(localStorage.getItem("BB_AUTOPARLAY_V1")); return { games: Object.values(s.games).map((g) => [g.home, g.src || "", g.light || 0, (g.projections || []).length]), all: s.cfg.allReady }; });
ok("only the best pick of a ready game is stored on the phone", saved.games.length === 2 && saved.games.some((g) => g[0] === "Real Madrid" && g[1] === "shadow" && g[2] === 1 && g[3] === 0) && !saved.games.some((g) => g[0] === "Partizan"), saved);
net.off = true; await A.start(); ok("without a connection the copy on the phone fills the table", await wait(p, () => window.bbReady.state.rows.length === 3 && window.bbReady.state.from === "phone")); await p.evaluate(() => window.BBAutoParlay.open()); ok("with every ready game", await wait(p, () => document.querySelectorAll("#apAllTbl tbody tr").length === 2 && Object.values(BBAutoParlay._state().games).length === 3), await table(p)); net.off = false;

/* forgotten ones stay away, newer ones come */
await p.evaluate(() => { window.confirm = () => true; document.getElementById("apForget").click(); }); await p.evaluate(async () => { await window.bbReady.pull(true); await window.BBAutoParlay.ready.show(); }); t = await table(p); ok("forgotten predictions do not come back at once", t.games.every((g) => g.status === "pending" || !g.best) && !t.rows.length, t.games);
const fresh = await make([Object.assign({}, G.euro, { id: recs[1].id, picks: [["ft", "OVER 163.5", 163.5, 0.64]] })]); file([more[0], fresh[0], recs[2]], "c"); await p.evaluate(() => window.bbReady.pull(true)); ok("a newer one comes by itself", await wait(p, () => /OVER 163\.5/.test((document.getElementById("apAllTbl") || {}).textContent || "")), (await table(p)).games);
await A.close();

/* the sync and the ready file meet: the same record twice, and a started game that was predicted again before its start */
const D = await phone({ BB_AUTOPARLAY_V1: { v: 1, cfg: { day } } }), d = D.page; await wait(d, () => window.bbReady.state.rows.length === 3 && window.__bbALState.batches.length === 3);
const late = await make([{ league: "nba", event: "sr:match:109", home: "Chicago Bulls", away: "Utah Jazz", at, picks: [["ft", "UNDER 230.5", 230.5, 0.6]] }]), row = readyRow(late[0], Date.now()); await d.waitForTimeout(4500); net.ids = net.ids.concat(late[0].id);
net.answer = async (ids) => { if (!ids.includes(late[0].id)) return []; await d.evaluate((r) => window.BBAutoParlay.ready.merge([r]), row); return [row]; };
const met = await d.evaluate(async (id) => { let n = 0; while (!(await window.bbALVaultRestore(true)) && n++ < 40) await new Promise((r) => setTimeout(r, 150)); return window.__bbALState.batches.filter((b) => b.id === id).length; }, late[0].id); ok("a record that the ready file brings in while the sync loads it stands once", met === 1 && net.loaded.includes(late[0].id), [met, net.loaded]);
const past = await d.evaluate(async (id) => { const b = window.__bbALState.batches.find((x) => x.id === id), was = JSON.parse(JSON.stringify(b)); b.eventDateMs = Date.now() - 5 * 36e5; b.capturedAtMs = Date.now() - 20 * 36e5; return was; }, more[0].id); past.eventDateMs = Date.now() - 5 * H; past.capturedAtMs = Date.now() - 7 * H; past.markets.forEach((m) => { m.line = 219.5; m.result = "won"; m.settledAt = new Date().toISOString(); }); net.answer = async (ids) => (ids.includes(past.id) ? [past] : []);
const taken = await d.evaluate(async (id) => { let n = 0; while (!(await window.bbALVaultRestore(true)) && n++ < 40) await new Promise((r) => setTimeout(r, 150)); return window.__bbALState.batches.filter((b) => b.id === id).map((b) => b.markets.map((m) => [m.line, m.result])); }, past.id); ok("the result of a game predicted again comes with its newer prediction", taken.length === 1 && taken[0].every((m) => m[0] === 219.5 && m[1] === "won"), taken); net.answer = null; await D.close();

/* leagues chosen by hand stay the owner's choice */
const B = await phone({ BB_AUTOPARLAY_V1: { v: 1, cfg: { day, leagues: ["nba"], gradeAC: 1 } } }); await wait(B.page, () => window.bbReady.state.rows.length === 3); await B.page.evaluate(() => window.BBAutoParlay.open()); await wait(B.page, () => document.querySelectorAll("#apAllTbl tbody tr").length === 1); t = await table(B.page);
ok("chosen leagues are kept, the button names all ready games", t.all === false && t.leagues.join() === "nba" && t.rows.length === 1 && /All ready \(3\)/.test(t.button), t); await B.close();

/* only the changes are loaded, again and again, also at the next start */
{
  const small = (list) => list.map((r) => readyRow(r, Date.now())), hist = []; let old = null; const put = (list) => { const rows = small(list), gz = pack(rows, Date.now()), way = stepsOf(old, rows, gz, Date.now()); old = way.hist; net.gz = gz; net.tag = tagOf(gz); net.steps = way.steps; net.ids = rows.map((r) => r.id); hist.push(net.tag); };
  const one = await make([G.nba, G.euro, G.none]), two = await make([Object.assign({}, G.nba, { id: one[0].id, picks: [["ft", "OVER 228.5", 228.5, 0.68]] })]), three = await make([{ league: "nba", event: "sr:match:120", home: "Chicago Bulls", away: "Utah Jazz", at: at + 6e4, picks: [["ft", "UNDER 231.5", 231.5, 0.6]] }]); one.forEach((r) => { r.note = Array.from({ length: 200 }, () => Math.random().toString(36)).join(""); });
  put(one); const S = await phone({ BB_AUTOPARLAY_V1: { v: 1, cfg: { day } } }), s = S.page, seen = () => s.evaluate(() => ({ tag: window.bbReady.state.tag, err: window.bbReady.state.error, from: window.bbReady.state.from, rows: window.bbReady.state.rows.map((r) => r.homeTeam + " " + (r.markets[0].line)) })); await wait(s, () => window.bbReady.state.rows.length === 3);
  put([two[0], one[1], one[2]]); net.have = []; await s.evaluate(() => window.bbReady.pull(true)); let v = await seen(); ok("the changed game takes the place of the older one", v.tag === hist[1] && !v.err && v.rows.length === 3 && v.rows.includes("Boston Celtics 228.5") && net.have.join() === hist[0], [v, net.have]);
  put([two[0], one[2], three[0]]); await s.evaluate(() => window.bbReady.pull(true)); v = await seen(); ok("a new game comes, one that is gone leaves", v.tag === hist[2] && v.rows.length === 3 && v.rows[2] === "Chicago Bulls 231.5" && !v.rows.some((x) => /Real Madrid/.test(x)), v);
  await s.evaluate(() => window.BBAutoParlay.open()); ok("the table follows", await wait(s, () => /OVER 228\.5/.test(document.getElementById("apAllTbl").textContent) && /UNDER 231\.5/.test(document.getElementById("apAllTbl").textContent)), (await table(s)).rows);
  net.off = true; await S.start(); await wait(s, () => window.bbReady.state.rows.length === 3); v = await seen(); ok("the next start puts the file and its changes together without a connection", v.from === "phone" && v.tag === hist[2] && v.rows[2] === "Chicago Bulls 231.5" && v.rows.includes("Boston Celtics 228.5"), v); net.off = false;
  net.steps = { [hist[2]]: pack(small(one), Date.now()).subarray(0, 50) }; net.tag = "9".repeat(32); await s.evaluate(() => window.bbReady.pull(true)); v = await seen(); net.have = []; net.steps = null; await s.evaluate(() => window.bbReady.pull(true)); const w = await seen(); ok("changes that cannot be read: the games stay, and the complete file is asked for next", !!v.err && v.rows.length === 3 && net.have.join() === "" && w.tag === "9".repeat(32) && !w.err, [v, net.have, w]);
  net.steps = null; await S.close();
}
ok("no error on the page", errors.length === 0, errors.slice(0, 4)); await maker.close(); await browser.close();
console.log("Ready predictions in the app: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
