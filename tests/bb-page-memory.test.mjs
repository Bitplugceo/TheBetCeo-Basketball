/* The test over the settled games must never run while the stored games are not read: it then said "0 games in memory". And an era is one version of the
   formula. Synthetic data only; every request is aborted. */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), html = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html"), "utf8"); let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 500))); } };
const srv = http.createServer((q, r) => { r.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); r.end(html); }); await new Promise((f) => srv.listen(0, "127.0.0.1", f)); const home = "http://127.0.0.1:" + srv.address().port + "/";
const LOCK = "BB_LOCK_TOKEN_V2", AL = "bbAL", U = "BB", browser = await chromium.launch(), page = await browser.newPage(); page.on("dialog", (d) => d.accept());
await page.addInitScript((k) => { try { localStorage.setItem(k, JSON.stringify({ token: "good", exp: Date.now() + 36e5 })); } catch (_e) {} const all = (window.__dbs = []), open = IDBFactory.prototype.open; IDBFactory.prototype.open = function () { const r = open.apply(this, arguments); r.addEventListener("success", () => all.push(r.result)); return r; }; window.__open = open; }, LOCK);
await page.route("**/*", (r) => (r.request().url().startsWith(home) ? r.continue() : r.request().url().includes("/lock/v1/check") ? r.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: '{"configured":true,"valid":true}' }) : r.abort()));
await page.goto(home); await page.waitForFunction((a) => typeof window[a + "ImportFile"] === "function" && /persistent/.test(window[a + "GetState"]().dbStatus), AL, { timeout: 60000 }); await page.waitForTimeout(3000);
const G = {}, T = {}; for (let i = 0; i < 60; i++) { const h = "t" + (i % 12), a = "t" + ((i + 5) % 12); T[h] = "Team Number " + h; T[a] = "Team Number " + a; const hp = [20 + i % 7, 21, 22, 19], ap = [18, 20 + i % 5, 21, 23], sum = (x) => x.reduce((p, q) => p + q, 0); G["g" + i] = { t: 1.79e9 + i * 86400, ut: 132, utn: "nba", h, a, hr: sum(hp), ar: sum(ap), fh: sum(hp), fa: sum(ap), hp, ap, rp: 4, rv: true, ot: false, competitionId: "132" }; }
const res = await page.evaluate(async (packed) => {
  await window.bbDurable.ready(); window.bbDurable.setBig("BB_TEAM_RESULTS_V1", packed); await window.bbDurable.flush(); const I = window.bbOmega._internals, st = () => window.bbOmega.state();
  window.__bbAutoParlayRunning = true; const job = I.runNow(); await new Promise((f) => setTimeout(f, 1500)); const early = st() && st().lab.last ? st().lab.last.factGames : null; window.__bbAutoParlayRunning = false; window.__bbQuietUntil = 0; window.__bbLastInteract = 0; await job;
  const S = st(); return { early, games: S.lab.last && S.lab.last.factGames, facts: I.loadFacts(true).games.length, eras: S.eras.map((e) => [e.id, e.sig]), formula: window.BBEvidence.FORMULA_ID, probation: S.probation };
}, JSON.stringify({ games: G, teams: T }));
ok("the stored games are counted, not an empty stand-in", res.games === 60 && res.facts === 60, res);
ok("nothing is said before they are read", res.early === null || res.early === 60, res.early);
ok("the era is the formula's version", res.eras.length === 1 && res.eras[0][0] === "E1" && res.eras[0][1] === res.formula && !res.probation, res);
await browser.close(); srv.close(); console.log((fail ? "FAIL" : "PASS") + " learner memory: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
