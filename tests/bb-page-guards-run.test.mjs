/* LOCKED NOTES of the second round: LOCKED #1498 (issue 795) */
/* Three guards of the page are really run: a part of the tracker that arrives with an error, a permanent copy that comes back different, and the age of a ready prediction. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), html = fs.readFileSync(root + "/index.html", "utf8");
let bad = 0; const ok = (n, c, x) => { if (!c) { bad++; console.log("  FAIL " + n + " — " + JSON.stringify(x)); } };
const browser = await chromium.launch(), page = await browser.newPage();
await page.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.abort()));
await page.goto("file://" + root + "/index.html"); await page.waitForFunction(() => typeof bbArchiveWriteAndVerifyPick === "function" && typeof bbTk3FetchChunks === "function");
const r = await page.evaluate(async () => {
  const get = async (ok, status) => { fetchTrackerJson = async () => ({ res: { ok, status }, data: { chunks: { a: [1] } } }); try { return await bbTk3FetchChunks(["a"], { chunks: { a: { b: 10 } } }); } catch (e) { return "refused"; } };
  const rec = { signature: "s1", v: 1 }, ck = await bbArchiveChecksum(rec), id = bbArchiveHexOf(ck);
  const back = async (body) => { bbArchiveWriteRecord = async () => ({ ok: true, recordId: id, checksum: ck, created: true }); bbArchivePull = async () => ({ ok: true, recordId: id, body }); return bbArchiveWriteAndVerifyPick(rec); };
  return { good: await get(true, 200), err: await get(false, 500), same: await back({ signature: "s1", v: 1 }), other: await back({ signature: "s1", v: 999 }) };
});
await browser.close();
ok("a good part is taken", r.good && r.good !== "refused", r.good); ok("a part with error 500 is refused", r.err === "refused", r.err);
ok("the same permanent copy is accepted", r.same && r.same.ok === true, r.same); ok("another copy is refused", r.other && r.other.ok !== true, r.other);
const from = html.indexOf("var AP_READY_AGE"), to = html.indexOf("/* the ready predictions of one local day"), H = 36e5, now = 1.8e12;
ok("the ready-age markers stand in order", from >= 0 && to > from, [from, to]);
const usable = new Function("window", "engineRule", "apShadowHasLine", html.slice(from, to) + "\nreturn apRowUsable;")({ __bbALBridge: { snapshotHashValid: (s) => !!(s && s.ok === true) } }, { tag: () => "r" }, (b) => (b.markets || []).some((m) => m && m.line != null && Number.isFinite(Number(m.line))));
const row = (h) => ({ markets: [{ marketKey: "ft", pick: "OVER 1.5" }], eventDateMs: now + H, capturedAtMs: now - h * H, rule: "r", eventDateVerified: true, eventIdentityVerified: true, roleA: "home", originalPredictionIntegrity: "VERIFIED", originalPredictionSnapshot: { ok: true } });
ok("ready up to 36 hours, not longer", usable(row(35.9), now) && usable(row(36), now) && !usable(row(36.1), now), [35.9, 36, 36.1].map((h) => usable(row(h), now)));
{ const bad = { later: (r) => { r.capturedAtMs = now + 2 * H; }, "after its start": (r) => { r.capturedAtMs = r.eventDateMs + 1; }, "no time": (r) => { delete r.capturedAtMs; }, "a broken time": (r) => { r.capturedAtMs = NaN; }, "a changed copy": (r) => { r.originalPredictionSnapshot = { ok: false }; }, "no line": (r) => { r.shadowSlate = true; }, "another rule": (r) => { r.rule = "x"; }, started: (r) => { r.eventDateMs = now - H; }, "no sure date": (r) => { r.eventDateVerified = false; }, "no sure game": (r) => { r.eventIdentityVerified = false; } }, through = Object.keys(bad).filter((k) => { const r = row(1); bad[k](r); return usable(r, now); });
  const own = row(1); own.shadowSlate = true; own.markets[0].line = 221.5; ok("bad ready rows are refused, a background row with a line is not", !through.length && usable(own, now), through); }
console.log("guards: " + (bad ? bad + " failed" : "all passed")); process.exit(bad ? 1 : 0);
