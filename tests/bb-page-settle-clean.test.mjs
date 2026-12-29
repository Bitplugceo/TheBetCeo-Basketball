/* LOCKED NOTES of the second round: LOCKED #1554 (issue 1074) */
/* A record that can never settle is not stored, one that stayed open past the settle window is removed, graded work is
   kept, and a device with a partial learner copy never clears a waiting result. Synthetic data; network aborted. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage();
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForFunction(() => window.__bbALSettleParts && window.bbSettleResultNotNeeded && window.__bbALState, null, { timeout: 30000 });
await page.waitForTimeout(1500);
const R = await page.evaluate(async () => {
  const P = window.__bbALSettleParts, st = window.__bbALState, H = 3600000, now = Date.now(), out = {};
  const has = (id) => st.batches.some((b) => b.id === id);
  const m = (k, r, note) => ({ id: k, marketKey: k, line: 80, result: r || null, settlementNote: note || null });
  P.add({ id: "T-nokick", eventId: "9010", league: "acb", markets: [m("ft")] });
  out.noKickRefused = !has("T-nokick");
  st.batches.push({ id: "T-oldnokick", eventId: "9011", league: "acb", markets: [m("ft")] });
  P.add({ id: "T-old", eventId: "9012", league: "acb", eventDateMs: now - 9 * 24 * H, markets: [m("ft"), m("h1", null, "Final event found; this market needs unsupported period data or a manual market value.")] });
  P.add({ id: "T-part", eventId: "9013", league: "acb", eventDateMs: now - 9 * 24 * H, markets: [m("ft", "WIN"), m("h1", null, "x")] });
  P.add({ id: "T-void", eventId: "9014", league: "acb", eventDateMs: now - 9 * 24 * H, markets: [m("ft", "VOID")] });
  P.add({ id: "T-recent", eventId: "9015", league: "acb", eventDateMs: now - 5 * H, markets: [m("ft")] });
  P.add({ id: "T-young", eventId: "9016", league: "acb", eventDateMs: now - 7 * 24 * H + 60000, markets: [m("ft")] }); P.add({ id: "T-seven", eventId: "9017", league: "acb", eventDateMs: now - 7 * 24 * H, markets: [m("ft")] });
  out.before = ["T-old", "T-young", "T-seven"].filter(has); await window.bbALPurgeUnsettledRecords(7 * 24 * H); out.border = ["T-young", "T-seven"].filter(has);
  out.left = ["T-oldnokick", "T-old", "T-part", "T-void", "T-recent"].filter(has);
  const part = st.batches.find((b) => b.id === "T-part"); out.part = part && part.markets.map((x) => x.marketKey + ":" + x.result);
  st.vault = st.vault || {};
  st.vault.lastMissedCount = 12; out.partialUnknown = window.bbSettleResultNotNeeded("7777");
  st.vault.lastMissedCount = 0; st.vault.lastRestoreAt = new Date().toISOString(); out.fullUnknown = window.bbSettleResultNotNeeded("7777");
  out.openGame = window.bbSettleResultNotNeeded("9015"); out.closedGame = window.bbSettleResultNotNeeded("9014");
  return out;
});
const J = JSON.stringify(R);
ok("an open record without a kickoff is not stored", R.noKickRefused, J);
ok("clean-up removes never-settled records and keeps graded, voided and recent ones", JSON.stringify(R.left) === '["T-part","T-void","T-recent"]', J);
ok("the old record was there before, and seven days is the border", R.before.length === 3 && R.border.join() === "T-young", J);
ok("in a partly graded game only the ungraded market goes", JSON.stringify(R.part) === '["ft:WIN"]', J);
ok("a partial copy of the learner never clears a waiting result", R.partialUnknown === false && R.openGame === false, J);
ok("a result that is really not needed is cleared", R.fullUnknown === true && R.closedGame === true, J);
await browser.close();
console.log(`bb page settle-clean tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
