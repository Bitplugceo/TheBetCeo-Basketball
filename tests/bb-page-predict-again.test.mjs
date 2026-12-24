/* "Predict" after "Forget all predictions": the owner saw ready picks turn into NO PLAY (24 Dec 2026). The lines of a game come beside its statistics; when the saved statistics did not come, the
   fetch that followed emptied the boxes with the lines again, the game was worked out without one line and was called "no play", and its ready prediction did not come back.
   Synthetic EuroLeague games on the real page; no real network. PAGE=<file> runs it against another version. */
import { createRequire } from "module"; import path from "node:path"; import zlib from "node:zlib"; import { fileURLToPath } from "node:url"; import { openInputs } from "../tools/ready-job.mjs";
const { chromium } = createRequire(import.meta.url)("playwright"), file = "file://" + (process.env.PAGE || path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html")), CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 900))); } };
const now = Date.now(), H = 36e5, start = now + 5 * H, NEXT = [["MAD", "PAN"], ["BAR", "OLY"], ["IST", "ULK"], ["MIL","ZAL"], ["TEL","PAR"]], LINES = { ftMarket: "160.5", h1Market: "80.5", h2Market: "81.5", teamAMarket: "82.5", teamBMarket: "78.5", q1Market: "40.5" };
const NAME = { MAD: "Real Madrid", BAR: "FC Barcelona", PAN: "Panathinaikos Athens", OLY: "Olympiacos Piraeus", IST: "Anadolu Efes Istanbul", ULK: "Fenerbahce Istanbul", MIL: "EA7 Milan", ZAL: "Zalgiris Kaunas", TEL: "Maccabi Tel Aviv", PAR: "Partizan Belgrade" };
/* the feed: every club plays the others; the same numbers in every page. asked counts how often the statistics of a game are fetched */
const world = ({ now, start, NEXT, NAME, LINES, mode }) => {
  const season = getEuroleagueSeasonCodes("euroleague").primary, clubs = Object.keys(NAME).map((code) => ({ code, name: NAME[code] })), games = []; let id = 0; window.asked = 0; window.__mode = mode || "";
  const side = (c, q) => ({ code: c.code, name: c.name, score: q ? q.reduce((x, y) => x + y, 0) : 0, quarters: q ? { q1: q[0], q2: q[1], q3: q[2], q4: q[3] } : {} });
  for (let r = 0; r < 14; r++) for (let k = 0; k < 5; k++) { const a = clubs[(k + r) % 10], b = clubs[(9 - k + r) % 10], q = (s) => [18 + (id * 7 + s) % 9, 17 + (id * 5) % 8, 19 + (id * 3 + s) % 7, 20 + (id * 11) % 9]; id++; games.push({ id: "eu" + id, identifier: season + "_" + id, code: id, date: new Date(now - (r + 2) * 4 * 864e5 + k * 36e5).toISOString(), status: "result", played: true, home: side(a, q(0)), away: side(b, q(2)) }); }
  NEXT.forEach((x, i) => { const c = (k) => clubs.find((y) => y.code === k); games.push({ id: "next" + i, identifier: season + "_9" + i, code: 900 + i, date: new Date(start).toISOString(), status: "confirmed", played: false, home: side(c(x[0])), away: side(c(x[1])) }); });
  window.proxyFetch = async (u) => { u = String(u); if (/\/clubs/.test(u)) return { data: clubs }; if (/\/games\?limit/.test(u)) return { data: u.includes("/" + season + "/") ? games : [] }; throw new Error("HTTP 404"); };
  window.bbAutoFetchLines = async () => { window.askedLines = (window.askedLines || 0) + 1; if (window.__noLines) return { ok: false, reason: "timeout" }; Object.keys(window.__lines || LINES).forEach((k) => { document.getElementById(k).value = (window.__lines || LINES)[k]; }); };
  const sel = document.getElementById("fixtureSelect"), ls = document.getElementById("leagueSelect");
  window.loadFixtures = async () => { while (sel.options.length > 1) sel.remove(1); games.filter((g) => /^next/.test(g.id)).forEach((g, i) => { const o = document.createElement("option"); o.value = g.id; o.textContent = g.home.name + " v " + g.away.name; Object.assign(o.dataset, { home: g.home.name, away: g.away.name, eventDate: new Date(start).toISOString(), homeId: g.home.code, awayId: g.away.code, source: "euroleague", feedSeasonCode: season, feedProvider: "incrowd-euro:" + season[0], feedCompetitionCode: season[0], cloudbetEventId: "c" + i }); sel.appendChild(o); }); };
  const real = window.fetchESPN; window.fetchESPN = function () { window.asked++; return real.apply(this, arguments); };
  window.__choose = async (i) => { if (!sel.options.length) { const e = document.createElement("option"); e.value = ""; sel.appendChild(e); } if (!Array.from(ls.options).some((x) => x.value === "euroleague")) { const x = document.createElement("option"); x.value = "euroleague"; ls.appendChild(x); } ls.value = "euroleague"; await loadFixtures(); sel.value = "next" + i; window.__bbFixtureFetchP = null; onFixtureSelect();
    for (let k = 0; k < 400 && !window.__bbFixtureFetchP; k++) await new Promise((r) => setTimeout(r, 25)); await window.__bbFixtureFetchP; for (let k = 0; k < 400 && window.__bbFetchBusy > 0; k++) await new Promise((r) => setTimeout(r, 25)); await bbAutoFetchLines(); };
  window.__run = async () => { window.__lastRunFinalPicks = null; await runEngine(); for (let k = 0; k < 200 && !Array.isArray(window.__lastRunFinalPicks); k++) await new Promise((r) => setTimeout(r, 25)); return window.bbFastRepredict.signature(window.__lastRunFinalPicks); };
  /* the check of the background run stands on another page; here every copy is let through */
  setInterval(() => { const s = window.__bbShadowSlateStatus; if (s && s.phase === "awaiting-verify" && !window.__bbFastVerdicts) window.__bbFastVerdicts = Object.fromEntries(games.map((g) => [g.id, { ok: true }])); }, 50);
};
const browser = await chromium.launch(), errors = [], T = { now, start, NEXT, NAME, LINES }, list = { bizCode: 10000, ok: true, provider: "cloudbet", page: 1, pageSize: 100, totalNum: 5, eventCount: 5, hasMore: false, endOfData: true, data: { tournaments: [{ id: "b-eu", name: "Euroleague", categoryName: "International", events: NEXT.map((x, i) => ({ eventId: "c" + i, cloudbetEventId: "c" + i, homeTeamName: NAME[x[0]], awayTeamName: NAME[x[1]], estimateStartTime: start, status: "TRADING" })) }] } };
async function open(query, tell, before, arg) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), page = await ctx.newPage(), hits = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
  await page.addInitScript(() => { try { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} }); if (before) await page.addInitScript(before, arg);
  await page.route("**/*", async (r) => { const u = r.request().url(); if (u.startsWith("file:")) return r.continue(); let did = false; const give = (x) => { did = true; return r.fulfill(x); }, j = (o, s) => give({ status: s || 200, contentType: "application/json", headers: CORS, body: JSON.stringify(o) }); if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    hits.push(r.request().method() + " " + u); if (tell) await tell(u, j, { request: () => r.request(), fulfill: give }); if (did) return; if (u.includes("/lock/v1/")) return j({ ok: true, locked: false }); if (u.includes("/sporty/list")) return j(list); if (u.includes("batches?list=part")) return j({ ok: true, v: 1, ids: [], up: {}, next: null, tombs: [] }); if (u.includes("/learn-sync/v1/meta")) return j({ ok: true, v: 1, meta: null }); return r.abort(); });
  await page.goto(file + (query ? "?" + query : "")); await page.evaluate(() => { window.BBCompact.FIXED_AT_MS = 0; }); await page.waitForFunction(() => typeof runEngine === "function" && window.bbFastRepredict && window.__bbALState && document.readyState === "complete", null, { timeout: 60000 }); return { page, hits, ctx };
}
const slate = async (tell, lines) => {
  const rows = [], A = await open("bbShadowSlate=1&horizonH=36&budgetMin=5&settle=0", (u, j, r) => { if (u.includes("/learn-sync/v1/batches") && r.request().method() === "POST") { rows.push(...JSON.parse(r.request().postData()).rows); return j({ ok: true, v: 1, stored: 1 }); } return tell && tell(u, j, r); });
  await A.page.evaluate(([w, T, lines]) => { window.__lines = lines; (0, eval)("(" + w + ")")(T); }, [world.toString(), T, lines || null]); await A.page.waitForFunction(() => window.__bbShadowSlateStatus && window.__bbShadowSlateStatus.done, null, { timeout: 100000 });
  const st = await A.page.evaluate(() => ({ fast: window.__bbShadowSlateStatus.fast, games: window.__bbShadowSlateStatus.games, errors: window.__bbShadowSlateStatus.errors, asked: window.asked })), last = {}; rows.forEach((b) => { last[b.eventId] = b; }); await A.ctx.close(); return { st, rows: last };
};
const one = await slate(), rec = Object.values(one.rows).sort((a, b) => (a.eventId < b.eventId ? -1 : 1)), plays = (ms) => ms.filter((m) => m && m.pick && m.pick !== "NO PLAY").map((m) => m.marketKey + " " + m.pick).sort().join(), want = rec.map((b) => plays(b.markets));
ok("the background run has a pick for every game", rec.length === 5 && want.every(Boolean) && rec.every((b) => b.fastInputs && b.fastInputs.verified), want);
let late = 0;
const P = await open("", async (u, j, r) => { const m = /ready\?id=([^&]+)/.exec(u); if (!m) return null; if (late) { await new Promise((f) => setTimeout(f, late)); return j({ ok: false, error: "nothing_ready" }, 404); }
  const b = rec.find((x) => x.id === decodeURIComponent(m[1])); return r.fulfill({ status: 200, contentType: "application/gzip", headers: CORS, body: zlib.gzipSync(JSON.stringify(openInputs(b.fastInputs))) }); });
const light = rec.map((b) => { const c = Object.assign({}, b, { readyInputs: b.fastInputs.at }); delete c.fastInputs; return c; });
await P.page.evaluate(([w, T, light]) => { (0, eval)("(" + w + ")")(T); const real = window.bbReady.extra; window.bbReady.extra = () => real().concat(light); window.bbReady.pull = async () => 0; window.confirm = () => true;
  const S = window.BBAutoParlay._t.state(), d = new Date(T.start); S.cfg.leagues = ["euroleague"]; S.cfg.day = d.getDate() === new Date().getDate() ? 0 : 1; document.getElementById("apModal").classList.add("open"); }, [world.toString(), T, light]);
/* Forget, choose the leagues (the ready picks stand there), then Predict; during = every answer a game had on the way, end = what stands in the table */
const again = (prep) => P.page.evaluate(async (prep) => {
  const A = window.BBAutoParlay, X = A._t, picks = (g) => (g.alts || []).map((c) => c.marketKey + " " + c.pick).sort().join(), all = () => Object.values(X.state().games).sort((a, b) => (a.value < b.value ? -1 : 1));
  X.forgetAll(); X.state().run.forgot = 0; await A.ready.show(); const before = all().map(picks); (0, eval)("(" + prep + ")")(); window.asked = window.askedLines = 0;
  const during = {}, t = setInterval(() => all().forEach((g) => { if (g.status !== "pending" && !g.src) during[g.value] = [g.status, picks(g), g.err]; }), 5);
  await X.runLoop(true); clearInterval(t); await A.ready.show(); await new Promise((f) => setTimeout(f, 300));
  return { before, during: Object.keys(during).sort().map((k) => during[k]), end: all().map((g) => [g.status, picks(g), g.src || ""]), asked: window.asked, lines: window.askedLines, said: document.getElementById("apStatus").textContent };
}, prep.toString());
const a = await again(() => { window.__noLines = false; });
ok("with the saved statistics: the same picks once more, nothing fetched", a.before.join("|") === want.join("|") && a.end.map((x) => x[1]).join("|") === want.join("|") && a.asked === 0, a);
late = 500; const b = await again(() => { window.__noLines = false; });
ok("the saved statistics do not come: they are fetched, the lines stay, the picks are the same", b.asked === 5 && b.during.every((x) => x[0] === "play") && b.end.map((x) => x[1].split(",").length).every((n, i) => n === want[i].split(",").length) && /5 play · ⛔ 0 no play/.test(b.said), b);
late = 0; const c = await again(() => { window.__noLines = true; });
ok("no line comes: it is asked for three times, and the game is not called a no play", c.lines === 15 && c.during.length >= 4 && c.during.every((x) => x[0] === "noline" && /lines were not loaded/.test(x[2])), [c.lines, c.during]);
ok("and its ready prediction stands there again", c.end.every((x, i) => x[0] === "play" && x[2] === "shadow" && x[1] === want[i]), c.end);
const d = await again(() => { window.__noLines = false; window.__lines = { ftMarket: "160.5" }; });
ok("a market whose line did not come keeps its ready answer", d.during.every((x, i) => x[0] === "play" && x[1] === want[i]), d.during);
const e = await P.page.evaluate(async () => { const X = window.BBAutoParlay._t, g = Object.values(X.state().games)[0]; Object.assign(g, { src: "", status: "projection", best: null, alts: [], at: Date.now(), projections: [{ marketKey: "ft", line: null, pick: "NO PLAY", reason: "missing/invalid market line" }, { marketKey: "h2", line: null, pick: "NO PLAY", reason: "No play: h2 did not clear" }] }); await window.BBAutoParlay.ready.show(); return [g.status, g.src]; });
ok("a no play stored before this fix gives way to the ready prediction", e.join() === "play,shadow", e);
ok("no page errors", !errors.length, errors.slice(0, 4)); await browser.close();
console.log((fail ? "FAIL" : "PASS") + " predict again: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
