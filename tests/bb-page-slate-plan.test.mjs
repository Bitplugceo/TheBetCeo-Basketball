/* The shadow slate opens only leagues that have an unpredicted game with lines on Cloudbet's list, and the Last-10 rebuild
   recognises a rebuilt game from the vault's own id list even when a download failed. Synthetic data; no real network. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x))); } };
const H = 36e5, now = Date.now(), CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const g = (id, tn, cat, home, away, inMs) => ({ eventId: id, cloudbetEventId: id, homeTeamName: home, awayTeamName: away, estimateStartTime: now + inMs, status: "TRADING", __tid: "b-" + tn, __tn: tn, __tcat: cat });
const GAMES = [g("c1", "NBA", "USA", "Boston Celtics", "Miami Heat", 3 * H), g("c2", "NBA", "USA", "Chicago Bulls", "New York Knicks", 4 * H), g("c3", "Euroleague", "International", "Real Madrid", "Olympiacos", 2 * H), g("c4", "Euroleague", "International", "Monaco", "Partizan", 90 * H)];
const tour = (evs) => { const by = {}; evs.forEach((e) => { (by[e.__tn] = by[e.__tn] || { id: e.__tid, name: e.__tn, categoryName: e.__tcat, events: [] }).events.push(e); }); return Object.values(by); };
async function open(query, vault) {
  const b = await chromium.launch(), p = await b.newPage(), hits = {}, errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(() => localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })));
  await p.route("**/*", (r) => {
    const u = r.request().url(); if (u.startsWith("file:")) return r.continue();
    const j = (o, s) => r.fulfill({ status: s || 200, contentType: "application/json", headers: CORS, body: JSON.stringify(o) });
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    const k = u.replace(/^https?:\/\/[^/]+/, "").split("?")[0]; hits[k] = (hits[k] || 0) + 1;
    if (u.includes("/lock/v1/")) return j({ ok: true, locked: false });
    if (u.includes("/sporty/list")) return j({ bizCode: 10000, ok: true, provider: "cloudbet", page: 1, pageSize: 100, totalNum: GAMES.length, eventCount: GAMES.length, hasMore: false, endOfData: true, data: { tournaments: tour(GAMES) } });
    const v = vault(u, j); if (v) return v;
    if (/sportradar|espn|incrowd/i.test(decodeURIComponent(u))) hits.schedule = (hits.schedule || 0) + 1;
    return r.abort();
  });
  await p.goto("file://" + path.join(root, "index.html") + "?" + query);
  await p.waitForFunction(() => window.__bbShadowSlateStatus && window.__bbShadowSlateStatus.done, null, { timeout: 90000 }).catch(() => {});
  const st = await p.evaluate(() => { const s = window.__bbShadowSlateStatus; return s && { done: s.done, games: s.games, skipped: s.skippedAlreadyCaptured, inWindow: s.gamesInWindow, leagues: Object.keys(s.leagues), errors: s.errors, r: s.reconstruct, missed: window.__bbALState.vault.lastMissedCount, n: window.__bbALState.batches.length }; });
  await b.close(); return { st, hits, errors };
}
const rec = (i, extra) => Object.assign({ id: "BBAL-LEGACY-TRACKER-t" + i, source: "legacy-tracker-import", league: "nba", eventId: "e" + i, eventKey: "e" + i, eventDateMs: now - (30 + i) * H, capturedAtMs: now - (31 + i) * H, homeTeam: "H" + i, awayTeam: "A" + i, teamAName: "H" + i, teamBName: "A" + i, markets: [{ id: "m" + i, marketKey: "ft", line: 220.5, pick: "OVER 220.5", decision: "PLAY", side: "OVER", result: "WIN", actualValue: 230 }] }, extra || {});
const [A, B] = await Promise.all([
  open("bbShadowSlate=1&dryRun=1&horizonH=36&budgetMin=5", (u, j) => {
    if (u.includes("shadow?fields=index")) return j({ ok: true, v: 1, count: 1, entries: [{ id: "x", eventId: "sr1", league: "nba", homeTeam: "Boston Celtics", awayTeam: "Miami Heat", eventDateMs: now + 3 * H, capturedAtMs: now - H, hasLine: true }] });
    if (u.includes("batches?list=part")) return j({ ok: true, v: 1, ids: [], up: {}, next: null, tombs: [] });
    if (u.includes("/learn-sync/v1/meta")) return j({ ok: true, v: 1, meta: null });
  }),
  (() => {
    const rows = Array.from({ length: 90 }, (_, i) => rec(i)), ids = rows.map((r) => r.id).concat(rows.slice(0, 88).map((r) => "BBAL-RECON-L10V-nba" + r.eventKey)); let failed = 0;
    return open("bbShadowSlate=1&reconstruct=1&dryRun=1&max=5&budgetMin=5", (u, j) => {
      if (u.includes("batches?list=part")) return j({ ok: true, v: 1, ids, up: {}, next: null, tombs: [] });
      if (u.includes("/learn-sync/v1/meta")) return j({ ok: true, v: 1, meta: null });
      if (u.includes("/learn-sync/v1/batches?")) {
        const want = new URL(u).searchParams.get("ids").split(",");
        if (!failed++) return j({ ok: false }, 503); /* one failed part */
        return j({ ok: true, v: 1, rows: rows.filter((r) => want.includes(r.id)) }); /* the rebuilt copies are listed but never arrive */
      }
    });
  })()
]);
ok("slate finished", A.st && A.st.done, A);
ok("only the two unpredicted games inside the window are due, soonest first", A.st && JSON.stringify(A.st.games.map((x) => x.id)) === '["c3","c2"]', A.st && A.st.games);
ok("the game already in the vault is skipped", A.st && A.st.skipped === 1 && A.st.inWindow === 3, A.st);
ok("no schedule feed was searched to find them", !A.hits.schedule, A.hits);
ok("the rebuild sees 88 of 90 games as done although their copies did not arrive", B.st && B.st.r && B.st.r.legacyGames === 90 && B.st.r.alreadyDone === 88, B.st);
ok("a failed download is asked for again: every reachable record arrived", B.st && B.st.n >= 90, B.st && [B.st.n, B.st.missed]);
ok("no page errors", !A.errors.length && !B.errors.length, [A.errors, B.errors]);
console.log((fail ? "FAIL" : "PASS") + " bb-page-slate-plan: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
