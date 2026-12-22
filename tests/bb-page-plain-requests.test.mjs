/* The browser must not ask for permission (OPTIONS) before the app's own requests: each question counts against the day's
   request limit. The app's real request gate runs in a page and talks to a local server on another origin. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import fs from "node:fs"; import http from "node:http"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), html = fs.readFileSync(path.join(root, "index.html"), "utf8");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x))); } };
const from = html.indexOf("(function bbLockFetchGate()"), gate = html.slice(from, html.indexOf("})();", from) + 5);
const seen = [], CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "Content-Type, Content-Encoding, X-Content-SHA256, X-Engine-User, X-Engine-Call-Site, Accept", "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-max-age": "86400" };
const api = http.createServer((q, r) => { let b = ""; q.on("data", (d) => { b += d; }); q.on("end", () => { const u = new URL(q.url, "http://x"); seen.push({ m: q.method, p: u.pathname, user: u.searchParams.get("user"), lk: u.searchParams.get("lk"), h: q.headers, b }); r.writeHead(q.method === "OPTIONS" ? 204 : 200, { ...CORS, "content-type": "application/json" }); r.end(q.method === "OPTIONS" ? "" : '{"ok":true}'); }); });
const site = http.createServer((q, r) => { r.writeHead(200, { "content-type": "text/html" }); r.end("<!doctype html><title>t</title>"); });
await new Promise((f) => api.listen(0, "127.0.0.1", f)); await new Promise((f) => site.listen(0, "127.0.0.1", f));
const base = "http://127.0.0.1:" + api.address().port, U = "BB_test_user_0001";
const br = await chromium.launch(), pg = await br.newPage(); await pg.goto("http://127.0.0.1:" + site.address().port + "/");
const got = await pg.evaluate(async ({ base, gate, U }) => {
  window.BB_WORKER_BASE_URL = base; localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 }));
  (0, eval)(gate);
  const J = "application/json", init = { headers: { "X-Engine-User": U } }, out = [];
  for (const [u, i] of [
    ["/learn-sync/v1/batches?ids=a", init], ["/learn-sync/v1/batches?ids=b", init], ["/evidence/v1/report", { headers: { "X-Engine-User": U, Accept: J } }],
    ["/sporty/event?eventId=1&_=1", { headers: { Accept: J, "X-Engine-Call-Site": "game" } }], ["/hist-sync/v1/status?_bbRead=1", { cache: "no-store", headers: { "X-Engine-User": U, "Cache-Control": "no-cache" } }],
    ["/learn-sync/v1/settleack", { method: "POST", headers: { "X-Engine-User": U, "Content-Type": J }, body: '{"ids":["é"]}' }], ["/cloud-sync/v3/manifest?user=" + U, { headers: {} }]
  ]) out.push((await (await fetch(base + u, i)).json()).ok);
  return { out, untouched: init.headers["X-Engine-User"] === U };
}, { base, gate, U });
const asked = seen.filter((x) => x.m === "OPTIONS"), real = seen.filter((x) => x.m !== "OPTIONS");
ok("every request was answered", got.out.length === 7 && got.out.every(Boolean), got);
ok("the browser asked for permission not once", asked.length === 0, asked.map((x) => x.p));
ok("each learner, report and archive request names the user in its address, once", real.filter((x) => !x.p.startsWith("/sporty")).every((x) => x.user === U), real.map((x) => [x.p, x.user]));
ok("the lock token still travels with every request", real.every((x) => x.lk === "t".repeat(64)));
ok("the body arrives unchanged", real.find((x) => x.p.endsWith("settleack")).b === '{"ids":["é"]}');
ok("the caller's own settings are not changed", got.untouched);
const before = seen.length;
await pg.evaluate(async ({ base, U }) => { await fetch(base + "/bb/learn/batch", { method: "POST", headers: { "X-Engine-User": U, "Content-Type": "application/json" }, body: "{}" }); await fetch(base + "/hist-sync/v1/records/pick/1", { method: "POST", headers: { "X-Engine-User": U, "Content-Type": "text/plain", "X-Content-SHA256": "a".repeat(64) }, body: "{}" }); }, { base, U });
const later = seen.slice(before);
ok("requests to the second server keep their headers", later.some((x) => x.p === "/bb/learn/batch" && x.m === "POST" && x.h["x-engine-user"] === U && x.h["content-type"] === "application/json"), later.map((x) => [x.m, x.p]));
ok("an archive upload keeps its checksum header", later.some((x) => x.m === "POST" && x.p.startsWith("/hist-sync") && x.h["x-content-sha256"] === "a".repeat(64) && x.user === U));
/* Sportradar has no address that lists the seasons of a league: every question for it failed, twice of them through the server */
const from2 = html.indexOf("async function srSeasonIds("), seasons = html.slice(from2, html.indexOf("/* END LOCKED INPUT */", from2)), questions = [];
const ids = await new Function("SR_LEAGUES", "srGet", seasons + "\nreturn srSeasonIds;")({ nba: { ut: [132], sids: [7, 5] } }, async (p) => { questions.push(p); })("nba");
ok("the seasons of a league come from the app's own list without a request", ids.join() === "7,5" && questions.length === 0 && !html.includes("unique_tournament_seasons"), [ids, questions]);
await br.close(); api.close(); site.close();
console.log((fail ? "FAIL" : "PASS") + " bb-page-plain-requests: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
