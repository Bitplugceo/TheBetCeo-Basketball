/* BB-PIN-LOCK-V2: Worker side ([AUDIT-LOCKED #15] in new-worker.js) and app side
   ([AUDIT-LOCKED #209] in index.html). Worker part runs in Node; the app part needs Playwright
   (skipped with a note when absent). */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
let pass = 0, fail = 0;
const t = (name, ok) => { console.log((ok ? "  ok  " : "  FAIL ") + name); ok ? pass++ : fail++; };
const wsrc = fs.readFileSync(path.join(__dirname, "..", "new-worker.js"), "utf8");
const a = wsrc.indexOf("var BB_LOCK_TTL_MS"), b = wsrc.indexOf("async function bbPurgeV1Route(");
const code = wsrc.slice(a, b);
function sandbox(env) {
  const ctx = { crypto: globalThis.crypto, TextEncoder, URL, Response, JSON, Math, Number, String, Array, Uint8Array, Date };
  ctx.jsonResponse = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
  vm.createContext(ctx);
  vm.runInContext(code + "\nthis.route = bbLockRoute;", ctx);
  return (p, init) => ctx.route(new Request("https://w.example" + p, init), env, new URL("https://w.example" + p));
}
function r2() {
  const m = new Map();
  return { m, get: async k => m.has(k) ? { text: async () => m.get(k) } : null, put: async (k, v) => { m.set(k, v); }, delete: async k => { m.delete(k); } };
}
(async () => {
  console.log("# Worker");
  const off = sandbox({ BRAIN_BUCKET: r2() });
  const c0 = await (await off("/lock/v1/check?token=x")).json();
  const u0 = await (await off("/lock/v1/unlock", { method: "POST", body: JSON.stringify({ pin: "1234" }) })).json();
  t("without the BB_ENGINE_PIN secret the Worker says not configured (the app keeps its old lock)", c0.configured === false && u0.configured === false && u0.ok === false);
  const bucket = r2(), env = { BB_ENGINE_PIN: "482913", BRAIN_BUCKET: bucket };
  const w = sandbox(env);
  const post = (pin, ip) => w("/lock/v1/unlock", { method: "POST", body: JSON.stringify({ pin }), headers: { "CF-Connecting-IP": ip || "1.2.3.4" } });
  const bad1 = await post("000000");
  const bj = await bad1.json();
  t("a wrong PIN is refused (403) with tries left", bad1.status === 403 && bj.ok === false && bj.triesLeft === 3);
  for (let i = 0; i < 3; i++) await post("111111");
  const bad5 = await post("222222"), b5 = await bad5.json();
  t("after 4 free tries the next wrong PIN starts a wait", b5.retryInMs >= 29000);
  const lockedGood = await post("482913"), lg = await lockedGood.json();
  t("during the wait even the right PIN is refused (429)", lockedGood.status === 429 && lg.locked === true && !lg.token);
  const other = await post("482913", "9.9.9.9"), oj = await other.json();
  t("the right PIN from another device works and returns a signed token", other.status === 200 && oj.ok === true && /^v2\.\d+\.[0-9a-f]{64}$/.test(oj.token) && oj.exp > Date.now());
  const chk = async tok => (await (await w("/lock/v1/check?token=" + encodeURIComponent(tok))).json()).valid;
  t("the Worker accepts its own token", await chk(oj.token) === true);
  const parts = oj.token.split(".");
  t("a token with a changed expiry is rejected", await chk(parts[0] + "." + (Number(parts[1]) + 1e9) + "." + parts[2]) === false);
  t("a made-up token is rejected", await chk("v2." + (Date.now() + 1e6) + "." + "0".repeat(64)) === false);
  const otherEnv = sandbox({ BB_ENGINE_PIN: "555555", BRAIN_BUCKET: r2() });
  t("a token is useless once the PIN changes", (await (await otherEnv("/lock/v1/check?token=" + encodeURIComponent(oj.token))).json()).valid === false);
  t("the wrong-try counter is stored by hashed IP, never the IP itself", [...bucket.m.keys()].every(k => /^lock\/v1\/fails\/[0-9a-f]{32}$/.test(k)));
  t("the PIN never appears in index.html", !fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8").includes("BB_ENGINE_PIN ="));

  console.log("# Worker gate (BB-PIN-LOCK-V3)");
  {
    const os = require("os");
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bb-lock-"));
    const file = path.join(tmp, "worker.mjs");
    fs.copyFileSync(path.join(__dirname, "..", "new-worker.js"), file);
    const mod = await import("file://" + file);
    const genv = { BB_ENGINE_PIN: "482913", BRAIN_BUCKET: r2() };
    const call = (p, init) => mod.default.fetch(new Request("https://w.example" + p, init), genv, { waitUntil() {} });
    const tokRes = await (await call("/lock/v1/unlock", { method: "POST", body: JSON.stringify({ pin: "482913" }), headers: { "CF-Connecting-IP": "5.5.5.5" } })).json();
    const tok = tokRes.token;
    const noTok = await call("/learn-sync/v1/meta?user=THE_USER_KEY_1");
    const ntj = await noTok.json();
    t("without a PIN token every data route is refused (401 pin_required)", noTok.status === 401 && ntj.error === "pin_required" && noTok.headers.get("Access-Control-Allow-Origin") === "*");
    const feeds = await call("/espn-compact?league=nba");
    t("provider feeds are refused too without a token", feeds.status === 401);
    t("a forged token is refused", (await call("/diag?lk=v2." + (Date.now() + 1e6) + "." + "0".repeat(64))).status === 401);
    t("/lock/v1/check stays open", (await call("/lock/v1/check?token=x")).status === 200);
    t("CORS preflights stay open", (await call("/learn-sync/v1/meta", { method: "OPTIONS" })).status !== 401);
    const withTok = await call("/diag?lk=" + encodeURIComponent(tok));
    t("the token in lk= opens the route", withTok.status !== 401);
    const viaHeader = await call("/diag", { headers: { "X-Engine-Proxy-Token": tok } });
    t("the token in the X-Engine-Proxy-Token header opens the route", viaHeader.status !== 401);
    const openEnv = { BRAIN_BUCKET: r2() };
    t("without the PIN secret the Worker stays open (no lockout before the secret exists)", (await mod.default.fetch(new Request("https://w.example/diag"), openEnv, { waitUntil() {} })).status !== 401);
    const src = fs.readFileSync(path.join(__dirname, "..", "new-worker.js"), "utf8");
    t("lk is removed from the URL before any route sees it", /url\.searchParams\.delete\("lk"\);\n\s*request = new Request\(url\.toString\(\), request\);/.test(src));
  }

  console.log("# App");
  let chromium;
  try { ({ chromium } = require("playwright")); } catch (_e) { console.log("  (Playwright not installed: app checks skipped)"); return done(); }
  const http = require("http"), root = path.join(__dirname, "..");
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split("?")[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { "Content-Type": f.endsWith(".html") ? "text/html" : "application/javascript" }); r.end(d); } }); }).listen(0);
  const br = await chromium.launch();
  async function open(mode, store) {
    const ctx = await br.newContext({ serviceWorkers: "block" });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, route => {
      const u = route.request().url();
      if (/\/lock\/v1\/check/.test(u)) return route.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(mode === "legacy" ? { ok: true, configured: false } : { ok: true, configured: true, valid: /v2\.good/.test(u) }) });
      if (/\/lock\/v1\/unlock/.test(u)) { const pin = JSON.parse(route.request().postData() || "{}").pin; return route.fulfill({ status: pin === "482913" ? 200 : 403, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: JSON.stringify(pin === "482913" ? { ok: true, configured: true, token: "v2.good", exp: Date.now() + 3600e3 } : { ok: false, configured: true, wrong: true, triesLeft: 2 }) }); }
      return route.abort();
    });
    if (store) await ctx.addInitScript(s => { Object.keys(s).forEach(k => localStorage.setItem(k, s[k])); }, store);
    const p = await ctx.newPage();
    await p.goto("http://127.0.0.1:" + srv.address().port + "/index.html", { waitUntil: "load" });
    await p.waitForFunction(() => window.__bbLockMode && window.__bbLockMode !== "checking", null, { timeout: 30000 });
    return { p, ctx };
  }
  const hidden = p => p.evaluate(() => document.getElementById("engineLockOverlay").classList.contains("hidden"));
  const s1 = await open("worker", { engineUnlocked: "yes", engineUnlockedAt: String(Date.now()) });
  t("with the Worker lock on, a storage flag alone no longer unlocks", await hidden(s1.p) === false);
  await s1.p.fill("#engineLockInput", "000000"); await s1.p.click("#engineLockBtn"); await s1.p.waitForTimeout(800);
  t("a wrong PIN keeps the app locked and says so", await hidden(s1.p) === false && /Wrong PIN/.test(await s1.p.textContent("#engineLockError")));
  await s1.p.fill("#engineLockInput", "482913"); await s1.p.click("#engineLockBtn"); await s1.p.waitForTimeout(800);
  const saved = await s1.p.evaluate(() => localStorage.getItem("BB_LOCK_TOKEN_V2"));
  t("the right PIN unlocks and keeps the Worker's token", await hidden(s1.p) === true && /v2\.good/.test(saved || ""));
  await s1.ctx.close();
  const s2 = await open("worker", { BB_LOCK_TOKEN_V2: JSON.stringify({ token: "v2.good", exp: Date.now() + 3600e3 }) });
  t("a token the Worker accepts opens the app on the next visit", await hidden(s2.p) === true);
  await s2.ctx.close();
  const s3 = await open("worker", { BB_LOCK_TOKEN_V2: JSON.stringify({ token: "v2.forged", exp: Date.now() + 3600e3 }) });
  t("a token the Worker rejects keeps the app locked", await hidden(s3.p) === false);
  await s3.ctx.close();
  {
    /* BB-PIN-LOCK-V3 app side: token on every Worker request, nothing leaves while locked, header button locks at once */
    const s5 = await open("worker", { BB_LOCK_TOKEN_V2: JSON.stringify({ token: "v2.good", exp: Date.now() + 3600e3 }) });
    const seen = [];
    await s5.ctx.route(/workers\.dev\/(?!lock\/v1\/)/, route => { seen.push(route.request().url()); return route.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: "{\"ok\":true}" }); });
    const base = await s5.p.evaluate(() => BB_WORKER_BASE_URL);
    const r1 = await s5.p.evaluate(b => fetch(b + "/diag?x=1").then(r => r.status, e => "ERR " + e.message), base);
    t("an unlocked app adds its token (lk=) to every Worker request", r1 === 200 && seen.some(u => /\/diag\?x=1&lk=v2\.good/.test(u)));
    await s5.p.evaluate(() => { window.__bbMarker = 1; });
    await s5.p.click("#engineRelockBtn");
    await s5.p.waitForTimeout(300);
    t("the header PREDICTIONS button locks at once, without reloading the page", await hidden(s5.p) === false && await s5.p.evaluate(() => window.__bbMarker === 1 && !localStorage.getItem("BB_LOCK_TOKEN_V2")));
    const before = seen.length;
    const r2b = await s5.p.evaluate(b => fetch(b + "/learn-sync/v1/meta").then(r => r.status, e => "ERR " + e.message), base);
    t("while locked no Worker request leaves the device (it fails like offline)", /^ERR /.test(String(r2b)) && seen.length === before);
    await s5.ctx.close();
    const s6 = await open("worker", { BB_LOCK_TOKEN_V2: JSON.stringify({ token: "v2.good", exp: Date.now() + 3600e3 }) });
    await s6.ctx.route(/workers\.dev\/(?!lock\/v1\/)/, route => route.fulfill({ status: 401, contentType: "application/json", headers: { "Access-Control-Allow-Origin": "*" }, body: "{\"ok\":false,\"error\":\"pin_required\",\"locked\":true}" }));
    const r3 = await s6.p.evaluate(b => fetch(b + "/learn-sync/v1/meta").then(r => r.status, e => "ERR " + e.message), await s6.p.evaluate(() => BB_WORKER_BASE_URL));
    t("a Worker refusal (expired token or changed PIN) re-locks the app and never reaches the sync code", /^ERR /.test(String(r3)) && await hidden(s6.p) === false);
    await s6.ctx.close();
  }
  const s4 = await open("legacy", { engineUnlocked: "yes", engineUnlockedAt: String(Date.now()) });
  t("until the PIN secret is set, the old 12 h session still works", await hidden(s4.p) === true);
  await s4.ctx.close();
  await br.close(); srv.close();
  done();
})().catch(e => { console.error(e); process.exit(1); });
function done() { console.log("pin lock tests: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0); }
