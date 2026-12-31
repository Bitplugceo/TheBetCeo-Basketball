/* Browser regression: a full phone storage never costs a prediction (22 Dec: the saved copy of the screen took 4 of the 5 million characters, the last five games
   could not be stored any more and every pick became NO PLAY). Synthetic data only. */
import { createRequire } from "module"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), html = fs.readFileSync(path.join(root, "index.html"), "utf8");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x))); } };
const profile = fs.mkdtempSync(path.join((await import("node:os")).tmpdir(), "phone-")), errors = []; let context, page;
const start = async () => { context = await chromium.launchPersistentContext(profile, { viewport: { width: 390, height: 844 } });
await context.route("**/*", (r) => { const u = r.request().url(); if (u === "http://phone.test/") return r.fulfill({ status: 200, contentType: "text/html", body: html }); if (u === "http://phone.test/empty") return r.fulfill({ status: 200, contentType: "text/html", body: "<title>empty</title>" }); if (u.includes("/lock/v1/")) return r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: '{"ok":true,"configured":true,"valid":true}' }); return r.abort(); });
page = context.pages()[0] || await context.newPage(); page.on("pageerror", (e) => errors.push(String(e))); };
/* the app is closed: the whole browser ends and starts again with the same phone behind it */
const reopen = async () => { await context.close(); await start(); await open(); };
await start();
const open = async () => { await page.goto("http://phone.test/"); await page.waitForFunction(() => window.BBLast5 && window.bbDurable && window.bbDurable.status().hydrated && typeof bbApplyL5CompletenessGate === "function", { timeout: 40000 }); };
/* the phone as it was: a screen copy of four million characters, and other values up to the brim */
await page.goto("http://phone.test/empty");
const before = await page.evaluate(() => {
  localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 }));
  localStorage.setItem("BB_PWA_WORKSPACE_V2", JSON.stringify({ version: 2, savedAt: Date.now() - 6e4, controls: [{ id: "teamAName", tag: "INPUT", type: "text", value: "Tulane Green Wave", index: 0 }], sections: [], results: { html: "" }, runtime: { __x: "y".repeat(4e6) } }));
  localStorage.setItem("BB_OLD_SETTING", "old"); localStorage.setItem("BB_SOMETHING_ELSE", "z".repeat(3e5)); let n = 1 << 20, i = 0; while (n >= 16) { try { localStorage.setItem("BB_FILL_" + i++, "f".repeat(n)); } catch (_e) { n >>= 1; } } let full = false; try { localStorage.setItem("BB_ONE_MORE", "1".repeat(64)); } catch (_e) { full = true; } let sum = 0; for (let k = 0; k < localStorage.length; k++) sum += localStorage.key(k).length + localStorage.getItem(localStorage.key(k)).length; return { full, sum }; });
ok("the test's phone is full", before.full && before.sum > 4.9e6, before);
await open();
const screen = await page.evaluate(() => ({ copy: localStorage.getItem("BB_PWA_WORKSPACE_V2"), name: document.getElementById("teamAName").value, league: document.getElementById("leagueSelect").value }));
ok("the old copy of the screen goes when the app opens, and nothing of the last visit comes back", screen.copy === null && screen.name === "" && screen.league === "", screen);

/* to the brim again, with values that are not the app's own copies: nothing can make room */
const gate = await page.evaluate(() => {
  const frame = document.createElement("iframe"); frame.src = "about:blank"; document.body.appendChild(frame); const plain = frame.contentWindow.Storage.prototype.setItem;
  let n = 1 << 20, i = 0; while (n >= 8) { try { plain.call(localStorage, "OTHER_" + i++, "o".repeat(n)); } catch (_e) { n >>= 1; } } frame.remove();
  const games = (t) => Array.from({ length: 10 }, (_, k) => ({ id: t + k, completedAt: Date.now() - (k + 1) * 864e5, homeAway: "home", homeScore: 80 + k, awayScore: 70, opponent: "9", leagueKey: "ncaa", seasonId: "2027", provider: "espn", verified: true }));
  const A = BBLast5.recordGames("ncaa", "1", games("a")), B = BBLast5.recordGames("ncaa", "2", games("b")), read = BBLast5.getWindow("ncaa", "1").length;
  const ls = document.getElementById("leagueSelect"); if (!Array.from(ls.options).some((o) => o.value === "ncaa")) { const o = document.createElement("option"); o.value = "ncaa"; ls.appendChild(o); } ls.value = "ncaa";
  const v = Array.from({ length: 5 }, (_, k) => 70 + k).join(","); ["a", "b"].forEach((s) => ["FTScored", "FTAllowed", "1HScored", "1HAllowed", "2HScored", "2HAllowed"].forEach((f) => { const el = document.getElementById(s + f); if (el) el.value = v; }));
  const side = (t, r) => ({ ids: games(t).slice(0, 5).map((g) => g.id), status: "CURRENT_SEASON_ONLY", seasonId: "2027", competitionIds: ["ncaa"], storeOk: r.ok === true }); const verified = { at: Date.now(), league: "ncaa", teamIds: { A: "", B: "" }, A: side("a", A), B: side("b", B) }; window.__bbL5Verified = verified;
  const pick = () => [{ marketKey: "ft", name: "FT Total", pick: "UNDER 154.5", line: 154.5, edge: -5.04, projection: 149.5 }]; const picks = bbApplyL5CompletenessGate(pick()); verified.A.storeOk = false; const wrong = bbApplyL5CompletenessGate(pick());
  return { A, B, read, pick: picks[0].pick, note: picks[0].note || "", wrong: wrong[0].pick };
});
ok("only the last five games count as read although the full phone could not store them", gate.A.ok === true && gate.B.ok === true && gate.A.size === 5 && gate.B.size === 5 && gate.read === 5, gate);
ok("a full phone turns no pick into NO PLAY", gate.pick === "UNDER 154.5", gate);
ok("games that really were not read back still block the pick", gate.wrong === "NO PLAY", gate);

/* a setting saved on a full phone: kept, readable, and still there after the app was closed */
const saved = await page.evaluate(async () => { let threw = false; try { localStorage.setItem("BB_OLD_SETTING", "new " + "n".repeat(5e4)); } catch (_e) { threw = true; } const now = localStorage.getItem("BB_OLD_SETTING") === "new " + "n".repeat(5e4); await window.bbDurable.flush(); return { threw, now, row: (window.bbDurable.panelHtml() || "").includes("Small storage, longest first") }; });
ok("a save on a full phone does not fail and is read back", !saved.threw && saved.now === true, saved); ok("the Learning page shows what takes the space", saved.row);
await open(); /* loaded again */ const again1 = await page.evaluate(() => localStorage.length > 0); await reopen();
ok("a reload keeps the values", again1);
ok("it is still there after the app was closed", await page.evaluate(() => localStorage.getItem("BB_OLD_SETTING") === "new " + "n".repeat(5e4)));
/* the mark is a list of all values that only fit in the large storage: another one, which the page saves at this moment, may stand in it; this one may not */
{ const was = await page.evaluate(() => (localStorage.getItem("BB_DUR_LARGE_ONLY") || "").includes("BB_OLD_SETTING")), left = await page.evaluate(() => { for (let i = localStorage.length - 1; i >= 0; i--) if (/^OTHER_|^BB_FILL_/.test(localStorage.key(i))) localStorage.removeItem(localStorage.key(i)); localStorage.setItem("BB_OLD_SETTING", "fits"); return { value: localStorage.getItem("BB_OLD_SETTING"), marked: JSON.parse(localStorage.getItem("BB_DUR_LARGE_ONLY") || "[]") }; });
  ok("and nothing of it stays marked once it fits again", left.value === "fits" && !left.marked.includes("BB_OLD_SETTING"), { was, left }); console.log("  marked before: " + was + ", still marked: " + JSON.stringify(left.marked)); }
/* a cache moves to the large storage when a pick needs the room, and is read from there */
const moved = await page.evaluate(async () => {
  localStorage.setItem("BB_SPORTY_MATCHES", JSON.stringify({ x: "m".repeat(6e5) })); await window.bbDurable.flush();
  const frame = document.createElement("iframe"); frame.src = "about:blank"; document.body.appendChild(frame); const plain = frame.contentWindow.Storage.prototype.setItem; let n = 1 << 20, i = 0; while (n >= 8) { try { plain.call(localStorage, "OTHER_" + i++, "o".repeat(n)); } catch (_e) { n >>= 1; } }
  localStorage.setItem("bb_engine_tracker_state_test", JSON.stringify({ picks: "p".repeat(3e5) })); const rawGet = frame.contentWindow.Storage.prototype.getItem;
  const r = { picks: rawGet.call(localStorage, "bb_engine_tracker_state_test") === JSON.stringify({ picks: "p".repeat(3e5) }), cache: localStorage.getItem("BB_SPORTY_MATCHES") === JSON.stringify({ x: "m".repeat(6e5) }), small: rawGet.call(localStorage, "BB_SPORTY_MATCHES") === null, marked: localStorage.getItem("BB_DUR_LARGE_ONLY") }; frame.remove(); return r; });
ok("picks get their room, the cache moves to the large storage and is still read", moved.picks === true && moved.cache === true && moved.small && /BB_SPORTY_MATCHES/.test(moved.marked), moved);
await open(); /* loaded again */ const again2 = await page.evaluate(() => localStorage.length > 0); await reopen();
ok("a reload keeps the values", again2);
ok("the moved cache is there after the next start", await page.evaluate(() => localStorage.getItem("BB_SPORTY_MATCHES") === JSON.stringify({ x: "m".repeat(6e5) })));
ok("only the teams looked at last are kept", await page.evaluate(() => { for (let i = 0; i < 90; i++) BBLast5.recordGames("nba", "t" + i, [{ id: "g" + i, completedAt: Date.now() - 864e5, homeAway: "home", homeScore: 100, awayScore: 90 }]); return Object.keys(BBLast5._state().teams).length <= 60 && BBLast5.getWindow("nba", "t89").length === 1; }));
/* two open tabs on a full phone: the newer value of the other one counts, and its deletion too */
await page.evaluate(() => { let n = 1 << 20, i = 0; while (n >= 8) { try { localStorage.setItem("BB_MORE_" + i++, "o".repeat(n)); } catch (_e) { n >>= 1; } if (window.bbDurable.status().fullSaves) break; } });
const K = "BB_TWO_TABS_TEST", BIGV = 7e5, put = (p, w) => p.evaluate(async ([K, w, n]) => { localStorage.setItem(K, w + "x".repeat(n)); await window.bbDurable.flush(); }, [K, w, BIGV]), get = (p) => p.evaluate(([K, n]) => { const v = localStorage.getItem(K); return v === null ? "null" : ["first ", "second"].find((w) => v === w + "x".repeat(n)) || "another text of " + v.length; }, [K, BIGV]);
await put(page, "first "); const other = await context.newPage(); other.on("pageerror", (e) => errors.push(String(e))); await other.goto("http://phone.test/"); await other.waitForFunction(() => window.bbDurable && window.bbDurable.status().hydrated, { timeout: 40000 });
const had = await get(other); await put(other, "second"); await page.waitForFunction((K) => /^second/.test(String(localStorage.getItem(K))), K, { timeout: 8000 }).catch(() => null); const now2 = await get(page);
await other.evaluate(async (K) => { localStorage.removeItem(K); await window.bbDurable.flush(); }, K); await page.waitForFunction((K) => localStorage.getItem(K) === null, K, { timeout: 8000 }).catch(() => null);
ok("the newer value of another open tab counts", had === "first " && now2 === "second" && (await get(page)) === "null", { had, now2, then: await get(page) }); await other.close();
ok("no error on the page", errors.length === 0, errors.slice(0, 3));
await context.close(); fs.rmSync(profile, { recursive: true, force: true }); console.log("Full phone tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
