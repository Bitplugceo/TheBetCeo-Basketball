/* LOCKED NOTE #95 (LOCKED #95): fixed for good, see LOCKED-NOTES.md. */
import "./no-pin-open.mjs";
/* Diana 2026-12-31: use everything, last 5 instead of last 10 — SHADOW first.
   Served picks unchanged; shadow shares receipt/closing/CLV. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), page = fs.readFileSync(path.join(root, "index.html"), "utf8");
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("FAIL " + n + (d ? " | " + JSON.stringify(d).slice(0, 400) : "")); } };
const cut = (a, b) => { const i = page.indexOf(a), j = page.indexOf(b, i); if (i < 0 || j < 0) throw new Error("page part missing: " + a); return page.slice(i, j); };
const src = cut("function bbPriceReceiptSummary", "function ensureTrackedPickKeys");
const api = new Function(src + "\nreturn { bbWindowShadowForPick, bbWindowShadowSummary, bbShadowMeasurementReport };")();
/* FT total 160.5 OVER. Team game totals newest-first: A last5 all over, older under; B same.
   scored+allowed elementwise. */
const snap = { parsed: {
  aFTScored: [90,90,90,90,90,70,70,70,70,70], aFTAllowed: [80,80,80,80,80,70,70,70,70,70],
  bFTScored: [90,90,90,90,90,70,70,70,70,70], bFTAllowed: [80,80,80,80,80,70,70,70,70,70] } };
const w = api.bbWindowShadowForPick({ marketKey: "ft", line: 160.5, side: "over", pick: "OVER 160.5" }, snap);
ok("shadow labelled, last5 passes, last10 fails, disagreement", w && w.label === "SHADOW" && w.last5.status === "PASS" && w.last10.status === "FAIL" && w.disagree === true, w);
ok("counts exact 5/5 vs 5/10", w.last5.teams.A.hits === 5 && w.last5.teams.A.decided === 5 && w.last10.teams.A.hits === 5 && w.last10.teams.A.decided === 10, w);
const few = api.bbWindowShadowForPick({ marketKey: "ft", line: 160.5, side: "over" }, { parsed: { aFTScored: [90,90], aFTAllowed: [80,80], bFTScored: [90,90,90,90,90], bFTAllowed: [80,80,80,80,80] } });
ok("too few games is UNAVAILABLE not invented", few.last5.status === "UNAVAILABLE" && few.last10.status === "UNAVAILABLE", few);
const picks = [
  { league: "nba", marketKey: "ft", resultStatus: "win", windowShadow: w, priceReceipt: { status: "PRICED", book: "sportybet", price: 1.91 }, closingReceipt: { status: "PRICED", book: "sportybet", price: 1.80 }, priceClvPct: 6.111 },
  { league: "nba", marketKey: "ft", resultStatus: "loss", windowShadow: { label: "SHADOW", last5: { status: "FAIL" }, last10: { status: "PASS" }, disagree: true }, priceReceipt: { status: "PRICED", book: "sportybet", price: 1.91 }, closingReceipt: { status: "PRICED", book: "cloudbet", price: 1.80 }, priceClvPct: null },
  { league: "wnba", marketKey: "h1", resultStatus: "pending", windowShadow: null }
];
const s = api.bbWindowShadowSummary(picks);
ok("summary per league/market, same-book CLV only", s.total === 2 && s.disagree === 2 && s.last5.pass === 1 && s.last10.pass === 1 && s.last5.clvN === 1 && Math.abs(s.last5.clvMeanPct - 6.111) < 1e-9 && s.last10.clvN === 0 && s.byCell["nba|ft"].total === 2, s);
const report = api.bbShadowMeasurementReport(picks, null);
ok("report shows SHADOW window counts, no price", /SHADOW last5 vs last10/.test(report) && /disagree 2/.test(report) && !/1\.91/.test(report), report);
ok("payload carries windowShadow", /windowShadow:/.test(page) && /bbWindowShadowForPick\(pickRow, snapshot\)/.test(page));
ok("served windows stripped to last 5", /var BB_LIVE_FORM_WINDOW = 5;/.test(page) && /const BB_H2H_WINDOW = 5;/.test(page) && /MEETINGS = 5, FORM = 5/.test(page));
console.log(`window shadow tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
