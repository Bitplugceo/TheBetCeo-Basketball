import { serverSaysUnlocked } from "./page-unlocked.mjs";
/* The app on a real page with its real background program: opening it loads it once, and a chosen league stays. . The same test in every engine. */
import { createRequire } from "module"; import http from "http"; import fs from "fs"; import path from "path"; const need = createRequire(import.meta.url);
let pw = null; for (const m of ["playwright", "/opt/node22/lib/node_modules/playwright"]) { try { pw = need(m); break; } catch (_e) {} }
if (!pw) { console.log("FAIL: refresh on open, no playwright here, so nothing was checked"); process.exit(1); }
const root = new URL("..", import.meta.url).pathname; let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
const page = fs.readFileSync(path.join(root, "index.html"), "utf8"), T = { js: "text/javascript", json: "application/json", png: "image/png", html: "text/html; charset=utf-8", webmanifest: "application/manifest+json" }; let extra = "", tagged = false, loads = 0;
/* tagged: like GitHub, with the name of the version; without it every answer is a whole page again */
const s = http.createServer((q, r) => { const p = new URL(q.url, "http://x").pathname.replace(/^\//, "") || "index.html", f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  const body = p === "index.html" ? page + extra : fs.readFileSync(f), H = { "Content-Type": T[p.split(".").pop()] || "text/plain" }, tag = '"v' + extra.length + '"'; if (p === "index.html" && tagged) { H.ETag = tag; if (q.headers["if-none-match"] === tag) { r.writeHead(304, H); return r.end(); } } r.writeHead(200, H); r.end(body); });
await new Promise((r) => s.listen(0, "127.0.0.1", r)); const url = "http://127.0.0.1:" + s.address().port + "/", b = await pw.chromium.launch();
for (const mode of [false, true]) { tagged = mode; extra = ""; const w = mode ? " (server names the version)" : " (server names no version)";
  const c = await b.newContext({ viewport: { width: 393, height: 850 }, serviceWorkers: "allow" }); await c.route((u) => u.hostname !== "127.0.0.1", (r) => r.abort());
  await c.addInitScript(serverSaysUnlocked); await c.addInitScript(() => { const t = JSON.stringify({ token: "v3.1.x", exp: Date.now() + 36e5 }); ["BB_LOCK_TOKEN_V2", "IH_LOCK_TOKEN_V3", "AF_LOCK_TOKEN_V3", "TN_LOCK_TOKEN_V3", "BZ_LOCK_TOKEN_V3", "FB_LOCK_TOKEN_V3"].forEach((k) => localStorage.setItem(k, t)); });
  const p = await c.newPage(); loads = 0; p.on("domcontentloaded", () => loads++);
  /* most engines start the background program on https only; here it is started by hand, as they do */
  const start = () => p.evaluate(async () => { if (!await navigator.serviceWorker.getRegistration()) await navigator.serviceWorker.register("sw-app.js"); await navigator.serviceWorker.ready; });
  await p.goto(url); await start(); await p.waitForTimeout(4500); ok("the first open loads the page once" + w, loads === 1, loads);
  loads = 0; await p.reload(); await p.waitForTimeout(4500); ok("the next open loads it once" + w, loads === 1 && await p.evaluate(() => !!navigator.serviceWorker.controller), loads);
  /* the owner chooses something, then a new version comes */
  await p.evaluate(() => { window.__here = 1; const x = document.createElement("button"); x.id = "zzTap"; x.textContent = "x"; x.style.cssText = "position:fixed;left:0;top:0;z-index:2147483647;width:30px;height:30px"; document.body.appendChild(x); }); await p.click("#zzTap", { force: true });
  extra = "\n<script>window.__v = 1;</script>"; await p.evaluate(() => { const D = Date.now, t = D() + 60000; Date.now = () => t; return window.__refreshOnOpen.check("test").finally(() => { Date.now = D; }); }); await p.waitForTimeout(1500);
  ok("a new version never takes the choice away: the page stays and a button offers it" + w, await p.evaluate(() => window.__here === 1 && !!document.getElementById("tbcUpdateBtn")));
  await p.click("#tbcUpdateBtn", { force: true }).catch(() => undefined); await p.waitForTimeout(2500); ok("the button brings the new version" + w, await p.evaluate(() => !window.__here && !document.getElementById("tbcUpdateBtn") && window.__v === 1));
  /* nothing chosen: the new version comes by itself, once */
  extra += "\n<script>window.__v = 2;</script>"; await p.evaluate(() => { sessionStorage.removeItem("tbc-auto-reload-at"); window.__here = 1; const D = Date.now, t = D() + 60000; Date.now = () => t; window.__refreshOnOpen.check("test"); Date.now = D; }); await p.waitForTimeout(4000);
  ok("nothing chosen: the new version comes by itself" + w, await p.evaluate(() => !window.__here && window.__v === 2).catch(() => false)); 
  /* found on 30 Dec 2026: on the PIN screen the empty PIN box counted as typing, so the old version stayed, with the button for the new one hidden under the PIN screen */
  const atPin = (v) => p.evaluate((v) => { sessionStorage.removeItem("tbc-auto-reload-at"); window.__here = 1; const o = document.getElementById("engineLockOverlay"), i = document.getElementById("engineLockInput"); o.classList.remove("hidden"); i.value = v; i.focus(); const has = document.activeElement === i; window.__refreshOnOpen.reloadOnce(); return has; }, v);
  const half = await atPin("12"); await p.waitForTimeout(1500); const stayed = await p.evaluate(() => window.__here === 1); const none = await atPin(""); await p.waitForTimeout(2500);
  ok("at the PIN screen the new version comes too, but never while a PIN is being typed" + w, half && stayed && none && await p.evaluate(() => !window.__here).catch(() => false), [half, stayed, none]); await c.close(); }
await b.close(); s.close(); console.log("refresh on open, real page: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
