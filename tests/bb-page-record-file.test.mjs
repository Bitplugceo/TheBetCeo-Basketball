/* LOCKED NOTES of the second round: LOCKED #1513 (issue 815) */
/* The background predictor's page reads all finished learner records from one file. It must end with the same records in the
   same order, and learn the same from them, as when it reads them page by page; a missing or damaged file, or a record written
   again since, falls back to the pages. Synthetic data; no real network. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), P = require("../tools/record-pack.js"), URL0 = "file://" + path.join(root, "index.html");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 400))); } };
const H = 36e5, now = Date.now(), CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, b = await chromium.launch(), N = 900;
const tok = () => localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 }));

/* the app itself seals the records, as it does when it saves a prediction */
const mk = await b.newPage(); await mk.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort()); await mk.goto(URL0); await mk.waitForFunction(() => typeof window.bbALSealOriginalPredictionSnapshot === "function");
const rows = await mk.evaluate(({ N, now, H }) => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, lg = ["nba", "acb", "bbl"];
  return Array.from({ length: N }, (_, i) => {
    const at = now - (20 + i) * H, home = i % 2 ? "home" : "away", id = "BBAL-" + ((i * 7919 + 13) % 99991).toString(16).padStart(6, "0");
    const markets = [["ft", 220], ["h1", 110], ["team_a", 111]].map(([k, base]) => { const line = base + Math.round(rnd() * 20) - 9.5, projection = line + Math.round((rnd() * 24 - 12) * 10) / 10, side = projection > line ? "OVER" : "UNDER"; return { id: id + ":" + k, marketKey: k, line, projection, baseProjection: projection, forecastErrorProjection: projection, forecastErrorProjectionScope: "REGULATION", marketSettlementScope: "regulation", edge: projection - line, rawEdge: projection - line, pick: side + " " + line, side, decision: "PLAY", winProbability: 0.5 + rnd() * 0.3, winProbabilityRaw: 0.5 + rnd() * 0.3, leagueAllowed: true, modelVersion: "m1", pipelineCompatId: "p1", configFingerprint: "c1", features: { fullModel: true, pace: 95 + rnd() * 10, net: rnd() * 8 - 4, bbEvX: 1, junk: "x".repeat(300) } }; });
    const row = { id, league: lg[i % 3], leagueKey: lg[i % 3], competitionId: "comp" + (i % 3), eventId: String(9000 + i), eventKey: "E" + i, eventDateMs: at, capturedAtMs: at - 3 * H, eventDateVerified: true, eventIdVerified: true, eventIdentityVerified: true, teamA: "H" + i, teamB: "A" + i, teamAId: "1" + i, teamBId: "2" + i, roleA: home, roleB: home === "home" ? "away" : "home", modelVersion: "m1", markets, omegaCtx: { v: 1, S: { A: i } }, sourceSnapshots: { visibleModelInputs: [{ id: "a", value: 1 }], big: "y".repeat(900) } };
    bbALSealOriginalPredictionSnapshot(row, true);
    markets.forEach((m) => { const v = Math.round(m.line + rnd() * 30 - 15) + (m.line % 1 ? 0 : 0.5); m.actualValue = v; m.actualValueRegulation = v; m.result = (v > m.line) === (m.side === "OVER") ? "WIN" : "LOSS"; m.settledAt = new Date(at + 3 * H).toISOString(); m.forecastErrorFinalVerified = true; });
    return row;
  });
}, { N, now, H });
await mk.close();
/* one still open, one closed without a result that the settle pass will look at again, one with saved stats */
delete rows[5].markets[0].result; delete rows[5].markets[0].actualValue; Object.assign(rows[6].markets[1], { marketKey: "h2", result: null, actualValue: null, settlementNote: "unsupported period data" }); rows[7].fastInputs = { at: 1 };
const up = {}; rows.forEach((r, i) => { up[r.id] = now - i * H; });
const pack = P.empty(); rows.forEach((r, i) => P.add(pack, r, up[r.id] - (i === 9 ? 1 : 0), now)); /* number 9 was written again since */
P.add(pack, Object.assign({}, rows[8], { id: "BBAL-gone" }), 5, now); const gz = P.write(pack, now), byId = new Map(rows.map((r) => [r.id, r])), ids = rows.map((r) => r.id).sort();
async function open(file) {
  const p = await b.newPage(), hits = {}, errors = []; p.on("pageerror", (e) => errors.push(String(e))); await p.addInitScript(tok);
  await p.route("**/*", (r) => {
    const u = new URL(r.request().url()); if (u.protocol === "file:") return r.continue(); if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    const j = (o, s) => r.fulfill({ status: s || 200, contentType: "application/json", headers: CORS, body: JSON.stringify(o) }), q = u.searchParams; let k = u.pathname; if (q.get("ids")) k += "?ids"; hits[k] = (hits[k] || 0) + 1;
    if (k === "/lock/v1/check") return j({ ok: true, configured: true, valid: true }); if (k === "/learn-sync/v1/meta") return j({ ok: true, v: 1, meta: null });
    if (k === "/evidence/v1/pack") return file ? r.fulfill({ status: 200, contentType: "application/gzip", headers: CORS, body: file }) : j({ ok: true, base: null }, 404);
    if (k === "/learn-sync/v1/batches?ids") return j({ ok: true, v: 1, rows: q.get("ids").split(",").map((x) => byId.get(x)).filter(Boolean) });
    if (k === "/learn-sync/v1/batches" && q.get("list") === "part") { const from = Number(q.get("cursor") || 0), part = ids.slice(from, from + 500); return j(Object.assign({ ok: true, v: 1, ids: part, up: Object.fromEntries(part.map((x) => [x, up[x]])), next: from + 500 < N ? String(from + 500) : null }, from ? {} : { tombs: [] })); }
    return r.abort();
  });
  await p.goto(URL0 + "?bbShadowSlate=1&dryRun=1&settle=0&budgetMin=5"); await p.waitForFunction(() => window.__bbALState && window.__bbALState.vault.lastRestoreAt, null, { timeout: 60000 }).catch(() => {});
  const st = await p.evaluate(async () => {
    const S = window.__bbALState, tidy = (o) => JSON.stringify(o, (k, v) => /^(at|ts|time|timestamp|.*At|.*AtMs|.*Time|.*TimeMs)$/.test(k) ? undefined : v);
    const elig = window.bbALGetDiagnostics().summary.pregameEligible, W = window.__bbWorkerBudget; let t = null;
    for (let i = 0; i < 20 && !(t && t.training); i++) { t = await window.bbALForceTrain({ quiet: true }); if (!t.training) await new Promise((f) => setTimeout(f, 500)); }
    return { trained: t, lab: tidy(S.marginGateLab), ids: S.batches.map((x) => x.id), small: S.batches.filter((x) => x.compact).length, res: S.batches.map((x) => x.markets.map((m) => [m.line, m.side, m.result, m.actualValue]).join()).join("|"), elig, learnt: tidy([S.models, S.thresholdMultipliers, S.canaries]), summary: tidy(S.lastTrainingSummary), vault: S.vault, routes: W.byRoute };
  }).catch((e) => ({ err: String(e) }));
  await p.close(); return { st, hits, errors };
}
const [A, B, C] = await Promise.all([open(gz), open(null), open(gz.subarray(0, Math.floor(gz.length * 0.6)))]), pages = (x) => x.hits["/learn-sync/v1/batches?ids"] || 0;
ok("page by page: all records, in the order of the list", B.st.ids && B.st.ids.join() === ids.join() && B.st.small === 0 && pages(B) === Math.ceil(N / 40), [B.st.err, pages(B)]);
ok("with the file: the same records, in the same order, with the same results", A.st.ids && A.st.ids.join() === ids.join() && A.st.res === B.st.res, [A.st.err, A.st.ids && A.st.ids.length]);
ok("one file and one page instead of 23 pages", A.hits["/evidence/v1/pack"] === 1 && pages(A) === 1, A.hits);
ok("the open one, the one to look at again, the one with saved stats and the one written again came as full records", A.st.small === N - 4 && A.st.vault.lastFileCount === N - 4 && A.st.vault.lastMissedCount === 0, [A.st.small, A.st.vault]);
ok("the page may learn from exactly the same results", A.st.elig === B.st.elig && A.st.elig > 2000, [A.st.elig, B.st.elig]);
ok("and it learns exactly the same", A.st.learnt === B.st.learnt && A.st.summary === B.st.summary && A.st.lab === B.st.lab && (A.st.summary || "").length > 500, [A.st.trained, (A.st.summary || "").slice(0, 200), (B.st.summary || "").slice(0, 200)]);
ok("a damaged file: what is readable is used, the rest comes page by page", C.st.ids && C.st.ids.join() === ids.join() && C.st.res === B.st.res && C.st.learnt === B.st.learnt && pages(C) > 1 && pages(C) < pages(B), [C.st.err, C.hits]);
ok("the predictor's page asks for no tracked-pick results and no server copy of ESPN", ![A, B, C].some((x) => Object.keys(x.st.routes || {}).some((k) => /match_info|cache /.test(k))), A.st.routes);
ok("no page errors", ![A, B, C].some((x) => x.errors.length), [A.errors, B.errors, C.errors]);
await b.close(); console.log((fail ? "FAIL" : "PASS") + " bb-page-record-file: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
