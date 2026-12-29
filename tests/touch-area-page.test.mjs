/* LOCKED NOTE #2518 (LOCKED #2518). Fixed for good, see LOCKED-NOTES.md. */
/* LOCKED NOTES of the second round: LOCKED #1575 (issue 1097) */
/* LOCKED NOTE #1424 (LOCKED #1424): issue 388, LOCKED NOTE #1425 (LOCKED #1425): issue 427, LOCKED NOTE #1426 (LOCKED #1426): issue 2297. Fixed for good, see LOCKED-NOTES.md. */
/* Small buttons that are easy to hit (the owner's choice of 27 Dec 2026): the look stays as it is, a bigger area reacts, no button takes a neighbour's place. The real page at phone size, no network.
   Run: node tests/touch-area-page.test.mjs */
import { createRequire } from "module"; import fs from "fs"; const need = createRequire(import.meta.url);
let pw = null; for (const m of ["playwright", "/opt/node22/lib/node_modules/playwright"]) { try { pw = need(m); break; } catch (_e) {} } if (!pw) { console.log("FAIL: no playwright here, so nothing was checked"); process.exit(1); }
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), HOME = "http://127.0.0.1:9/"; let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL: " + m); } };
const b = await pw.chromium.launch(), c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await c.newPage();
await p.route("**/*", (r) => { const u = r.request().url(); return u === HOME ? r.fulfill({ contentType: "text/html", body: html }) : u.includes("/lock/v1/check") ? r.fulfill({ json: { ok: true, configured: true, valid: true }, headers: { "access-control-allow-origin": "*" } }) : r.abort(); });
await p.addInitScript(() => { const t = JSON.stringify({ token: "v3.1.x", exp: Date.now() + 36e5 }); ["BB_LOCK_TOKEN_V2", "IH_LOCK_TOKEN_V3", "AF_LOCK_TOKEN_V3", "BZ_LOCK_TOKEN_V3", "TN_LOCK_TOKEN_V3", "FB_LOCK_TOKEN_V3"].forEach((x) => localStorage.setItem(x, t)); });
await p.goto(HOME, { waitUntil: "domcontentloaded" }); await p.waitForFunction(() => { const e = document.querySelector("#trackerToggleBtn"), r = e && e.getBoundingClientRect(); return r && r.width && e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(1500);
const has = await p.evaluate(() => !!document.getElementById("touch-area-v1")); ok(has, "the page has the bigger areas");
/* every small button, input and list on the screen: its box, its own corners, and how far around it a finger still reaches it */
const read = (on) => p.evaluate((on) => {
  const s = document.getElementById("touch-area-v1"); if (s) s.disabled = !on; const at = (x, y) => document.elementFromPoint(x, y), out = {}, count = {};
  for (const e of document.querySelectorAll("button,[role=button],select,input")) { const r = e.getBoundingClientRect(); if (!(r.width && r.height && r.top >= 0 && r.bottom <= innerHeight)) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2, me = (q) => !!q && e.contains(q); if (!me(at(x, y))) continue;
    const go = (dx, dy) => { let n = 0; while (n < 30 && me(at(x + dx * (r.width / 2 + n), y + dy * (r.height / 2 + n)))) n++; return n; }, base = e.id || e.parentElement.id + "/" + e.parentElement.className.toString().split(" ")[0] + "/" + e.textContent.trim().slice(0, 12), key = base + (count[base] ? "#" + count[base] : ""); count[base] = (count[base] || 0) + 1;
    out[key] = { box: [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(","), own: [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, d]) => me(at(x + a * (r.width / 2 - 4), y + d * (r.height / 2 - 2)))).join(), w: r.width + go(1, 0) + go(-1, 0), h: r.height + go(0, 1) + go(0, -1) }; }
  if (s) s.disabled = false; return out; }, on);
const click = (q) => p.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, q);
let seen = 0; async function screen(name, tall) { await p.waitForTimeout(700); const off = await read(false), on = await read(true), keys = Object.keys(off); ok(keys.length > 2 && keys.join() === Object.keys(on).join(), name + ": the same buttons are there: " + keys.length);
  const moved = keys.filter((k) => on[k] && on[k].box !== off[k].box), taken = keys.filter((k) => on[k] && off[k].own.split(",").some((v, i) => v === "true" && on[k].own.split(",")[i] !== "true")), less = keys.filter((k) => on[k] && (on[k].w < off[k].w - 1 || on[k].h < off[k].h - 1) && /btn/i.test(k) && !/Relock/.test(k));
  ok(!moved.length, name + ": nothing moves or grows: " + moved); ok(!taken.length, name + ": no button loses a place to its neighbour: " + taken);
  for (const [k, h, w] of tall) { const x = on[k] || Object.entries(on).filter(([q]) => q.startsWith(k)).map((q) => q[1])[0]; if (!x) { ok(k === "none" || /optional/.test(k), name + ": the button is there: " + k); continue; } seen++; ok(x.h >= h && x.w >= (w || 0), name + ": " + k + " reacts on " + x.w + " by " + x.h); } ok(!less.length, name + ": no button reacts on a smaller place than before: " + less); return on; }
await screen("home", [["lkTabs/", 44, 60], ["lkSport", 38, 38], ["/app-header/", 38, 38]]); await p.evaluate(() => window.Look.view("hand"));
const main = await screen("by hand", [["runBtn", 38, 60], ["clearBtn", 38, 60], ["inputsCopyBtn", 38, 55], [Object.keys(await read(true)).find((k) => /LeaguePickBtn$/.test(k)) || "none", 38], ["headerErrorBtn", 38, 38]]);
await click("#lkTabs [data-lk-tab=more]"); await p.evaluate(() => document.querySelector("#lkMore [data-lk-act=lock]").scrollIntoView({ block: "center" })); await screen("More", [["/lk-c/Lock now", 44, 300]]);
await click("#trackerToggleBtn"); await screen("Tracked Picks", [["trackerMilitaryRaidBtn", 38, 38], ["/tracker-head/", 38, 38], ["bbAutoFilterBar/", 36, 50]]);
await click("#trackerResultsBtn"); await screen("Results", [["/rv-seg/Main", 38], ["/rv-seg/All", 38]]);
{ const same = await p.evaluate(() => { const s = document.getElementById("touch-area-v1"), q = document.querySelector("#rvOverlay .rv-seg"); return !!q && getComputedStyle(q).overflow === "visible" && parseFloat(getComputedStyle(q.firstElementChild).borderTopLeftRadius) >= 9 && !!s; }); ok(same, "Results: the round corners stay round"); }
await click("#rvOverlay [data-rv=close]"); await p.waitForTimeout(300); await click("#trackerAutoParlayBtn"); await screen("Auto Parlay", [["apLegsMinus", 37], ["lkDays/", 34], ["apSettingsBtn", 37]]);
if (await click("#apSettingsBtn")) await screen("Auto Parlay settings", [["apGradeSeg/", 30], ["apRankSeg/", 30]]); if (await click("#apSplitBtn")) await screen("Auto Parlay split", [["apMultiX", 36, 38], ["apMultiGo", 38]]);
ok(seen >= 14, "enough buttons were measured: " + seen);
await b.close(); console.log((fail ? "FAIL" : "PASS") + " touch areas: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
