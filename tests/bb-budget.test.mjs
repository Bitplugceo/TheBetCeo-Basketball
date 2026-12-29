import "./no-pin-open.mjs";
/* BB-DAILY-BUDGET-V1: one daily allowance for every background job, kept by the Worker (test data only). */
import W from "../new-worker.js";
import { execFileSync } from "child_process"; import path from "path"; import fs from "fs"; import os from "os"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
const store = new Map();
const env = { BRAIN_BUCKET: { get: async (k) => store.has(k) ? { text: async () => store.get(k) } : null, put: async (k, v) => { store.set(k, String(v)); }, list: async () => ({ objects: [] }) } };
const call = async (method, body) => { const r = await W.fetch(new Request("https://w.test/budget/v1/automation", { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} }); return r.json(); };
let j = await call("GET"); ok("fresh day: nothing used, 95,000 background requests left", j.ok && j.used === 0 && j.left === 95000 && j.cap === 95000, JSON.stringify(j));
j = await call("POST", { add: 1500, job: "slate" }); ok("a run reports what it used", j.used === 1500 && j.left === 93500, JSON.stringify(j));
j = await call("POST", { add: 39000, job: "rebuild" }); ok("one report is capped at 20,000; left never below 0", j.used === 21500 && j.left === 73500, JSON.stringify(j));
for (let i = 0; i < 4; i++) await call("POST", { add: 20000, job: "rebuild" }); j = await call("GET"); ok("used up: 0 left", j.left === 0 && j.used === 101500, JSON.stringify(j));
/* the job stops before opening a browser when the allowance is used up */
const pre = path.join(os.tmpdir(), "bb-budget-mock-" + process.pid + ".cjs"), out = path.join(os.tmpdir(), "bb-budget-out-" + process.pid + ".json");
fs.writeFileSync(pre, `globalThis.fetch = async (u, o) => { const s = String(u); globalThis.__calls = (globalThis.__calls || 0) + 1;
  if (s.endsWith("/lock/v1/unlock")) return new Response(JSON.stringify({ ok: true, token: "t", exp: Date.now() + 9e5 }), { status: 200 });
  if (s.endsWith("/budget/v1/automation")) return new Response(JSON.stringify({ ok: true, used: 39900, cap: 40000, left: 100 }), { status: 200 });
  throw new Error("unexpected call " + s); };`);
const log = execFileSync(process.execPath, ["-r", pre, path.join(__dirname, "..", "tools", "shadow-slate-job.js")], { env: Object.assign({}, process.env, { BB_ENGINE_PIN: "x", BB_SHADOW_OUT: out, BB_CHROMIUM_PATH: "/nonexistent" }), encoding: "utf8" });
ok("job: allowance used up -> stops without error and without a browser", /this run stops here/.test(log) && JSON.parse(fs.readFileSync(out, "utf8")).skipped === "daily budget used", log.slice(0, 300));
/* BB-CF-GUARD-V2: with the account's real count the job takes half of what is left below 95,000 (5,000 reserved for the app). */
const runJob = (used, left, cf) => { fs.writeFileSync(pre, `globalThis.fetch = async (u, o) => { const s = String(u);
  if (s.endsWith("/lock/v1/unlock")) return new Response(JSON.stringify({ ok: true, token: "t", exp: Date.now() + 9e5 }), { status: 200 });
  if (s.endsWith("/budget/v1/automation")) return new Response(JSON.stringify({ ok: true, used: ${used}, cap: 95000, left: ${left} }), { status: 200 });
  throw new Error("unexpected call " + s); };`);
  try { return execFileSync(process.execPath, ["-r", pre, path.join(__dirname, "..", "tools", "shadow-slate-job.js")], { env: Object.assign({}, process.env, { BB_ENGINE_PIN: "x", BB_SHADOW_OUT: out, BB_CHROMIUM_PATH: "/nonexistent", BB_CF_LEFT: cf }), encoding: "utf8", stdio: "pipe" }); }
  catch (e) { return String(e.stdout || "") + String(e.stderr || ""); } };
let L = runJob(1000, 94000, "400");
ok("job: account has 400 left below 95,000 -> 200 page requests -> stops (under 300)", /Cloudflare \(whole account, today\): 400 requests left/.test(L) && /this run stops here/.test(L), L.slice(0, 300));
L = runJob(1000, 94000, "30000");
{ const hl = Math.max(1, 24 - new Date().getUTCHours()), want = Math.min(15000, Math.max(1000, Math.floor(2 * 15000 / hl)));
  ok("job: account has 30,000 left -> half (15,000) spread over the hours left in the UTC day: " + want, new RegExp(hl + " h left in the UTC day; this run's share: " + want + " page").test(L), L.slice(0, 400)); }
L = runJob(39900, 55100, "");
ok("job: Cloudflare usage not readable -> blind 40,000 allowance applies (100 left -> stops)", /blind allowance: 100 of 40000/.test(L) && /this run stops here/.test(L), L.slice(0, 300));
/* LOCKED NOTE #1739 and #1740 (round 2, issues 765 and 1046): no browser is needed to stop, and each question to the server is counted */
fs.writeFileSync(pre, `const T = setTimeout; globalThis.setTimeout = (f) => T(f, 1); let n = 0, posts = 0; const M = require("module"), R = M._load; M._load = function (id, ...a) { if (id === "playwright") throw new Error("no browser here"); return R.call(this, id, ...a); };
  globalThis.fetch = async (u, o) => { n++; const s = String(u); if (s.endsWith("/lock/v1/unlock")) return n < 2 ? new Response("", { status: 502 }) : new Response(JSON.stringify({ ok: true, token: "t", exp: Date.now() + 9e5 }), { status: 200 });
  if (o && o.method === "POST") { posts++; if (posts === 1) return new Response("", { status: 500 }); console.log("told " + JSON.parse(o.body).add + " of " + n); } return new Response(JSON.stringify({ ok: true, used: 94900, cap: 95000, left: 100 }), { status: 200 }); };`);
{ let code = 0, said = ""; try { said = execFileSync(process.execPath, ["-r", pre, path.join(__dirname, "..", "tools", "shadow-slate-job.js")], { env: Object.assign({}, process.env, { BB_ENGINE_PIN: "x", BB_SHADOW_OUT: out, BB_CF_LEFT: "" }), encoding: "utf8", stdio: "pipe" }); } catch (e) { code = e.status; said = String(e.stdout || ""); }
  ok("job: a stopped run needs no browser and tells all its own questions, also after a failed report", code === 0 && /told 5 of 5/.test(said) && !/Playwright/.test(said), code + " " + said.slice(0, 300)); }
/* not knowing the allowance is a fault: nothing is run, and the run ends red */
fs.writeFileSync(pre, `const T = setTimeout; globalThis.setTimeout = (f) => T(f, 1); globalThis.fetch = async (u) => { if (String(u).endsWith("/lock/v1/unlock")) return new Response(JSON.stringify({ ok: true, token: "t", exp: Date.now() + 9e5 }), { status: 200 }); globalThis.__n = (globalThis.__n || 0) + 1; console.log("asked " + globalThis.__n); return new Response("", { status: 500 }); };`);
{ let code = 0, said = ""; try { said = execFileSync(process.execPath, ["-r", pre, path.join(__dirname, "..", "tools", "shadow-slate-job.js")], { env: Object.assign({}, process.env, { BB_ENGINE_PIN: "x", BB_SHADOW_OUT: out, BB_CHROMIUM_PATH: "/nonexistent" }), encoding: "utf8" }); } catch (e) { code = e.status; said = String(e.stdout || ""); }
  ok("job: allowance not readable -> asked three times, nothing is run, red", code === 1 && /asked 3/.test(said) && !/asked 4/.test(said) && /::error::The daily budget could not be read/.test(said) && !/opening the app/.test(said), code + " " + said.slice(0, 300)); }
{ const { readUsage } = await import("../worker/usage.js"), row = (scriptName, requests) => ({ dimensions: { scriptName }, sum: { requests } });
  const u = await readUsage({ CF_USAGE_TOKEN: "t", CF_USAGE_ACCOUNT: "a" }, async () => new Response(JSON.stringify({ data: { viewer: { accounts: [{ workersInvocationsAdaptive: [row("thebetceo-engine", 700), row("bb-engine", 300), row("other", 20)] }] } } })));
  ok("the usage badge leaves out the calls one worker makes to the other", u.ok && u.used === 720 && u.cap === 100000, JSON.stringify(u)); }
fs.rmSync(pre, { force: true }); fs.rmSync(out, { force: true });
console.log(`bb budget tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
