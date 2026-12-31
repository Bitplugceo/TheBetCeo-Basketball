/* LOCKED NOTE #92 (LOCKED #92): fixed for good, see LOCKED-NOTES.md. */
import "./no-pin-open.mjs";
/* Every pick keeps a price receipt, or says honestly why it has none.
   The receipt is engine-only (locked #32): no page shows the price. */
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), page = fs.readFileSync(path.join(root, "index.html"), "utf8");
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("FAIL " + n + (d ? " | " + JSON.stringify(d).slice(0, 400) : "")); } };
const PriceRule = createRequire(import.meta.url)("../shared/price-rule.js");
const src = page.slice(page.indexOf("function bbLineStashNow("), page.indexOf("/* the last five games of both teams and the meetings")) + page.slice(page.indexOf("function bbPricePass("), page.indexOf("/* LOCKED INPUT bbAutoApplyEvent:"));
const market = { id: "225", specifier: "total=160.5", status: 0, outcomes: [{ id: "12", isActive: 1, odds: 1.91 }, { id: "13", isActive: 1, odds: 1.89 }] };
const at = Date.now() - 42000;
const window = { __bbSportyVerifiedEvent: { eventId: "9", fixture: "f", league: "nba" }, __bbLineStash: { a: { at, eventId: "9", fixture: "f", provider: "cloudbet", lines: { ftMarket: { line: 160.5, marketId: "225", specifier: "total=160.5", ladder: [{ line: 160.5, specifier: "total=160.5" }, { line: 161.5, specifier: "total=161.5" }] } }, prices: PriceRule.list([market]), hcp: { line: -4.5, a: 1.87, b: 1.93 } } } };
const run = new Function("window", "PriceRule", "document", "BB_BUFFER_MARKETS", "bbStrictFinite", src + ";return bbPricePass;")(window, PriceRule, { getElementById: () => ({ value: "f" }) }, { ft: "ftMarket" }, (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)));
const picks = [
  { marketKey: "ft", line: 160.5, winProbability: 0.6, pushProbability: 0, pick: "OVER 160.5" },
  { marketKey: "ft", line: 161.5, winProbability: 0.6, pushProbability: 0, pick: "OVER 161.5" },
  { marketKey: "handicap", line: -4.5, winProbability: 0.6, pushProbability: 0, pick: "TEAM A -4.5" }
];
run(picks, "nba");
const r = picks[0].priceReceipt || {};
ok("a priced pick keeps book, market, line, both prices and time", r.status === "PRICED" && r.book === "cloudbet" && r.marketId === "225" && r.specifier === "total=160.5" && r.outcomeId === "12" && r.side === "over" && r.line === 160.5 && r.price === 1.91 && r.oppositePrice === 1.89 && r.mainLine === true && r.quoteAt === at && r.capturedAt >= at && r.snapshotAgeMs >= 42000 && r.sourceRoute === "cloudbet", r);
ok("a line with no price says PRICE_MISSING, and it is NO PLAY with the pick kept beside it", picks[1].pick === "NO PLAY" && picks[1].noPlay === true && picks[1].blockedPick === "OVER 161.5" && /shows a price/.test(picks[1].noPlayReason) && picks[1].paid === null && picks[1].priceReceipt && picks[1].priceReceipt.status === "PRICE_MISSING" && !!picks[1].priceReceipt.reason, picks[1]);
const h = picks[2].priceReceipt || {};
ok("a handicap receipt keeps both side prices", h.status === "PRICED" && h.price === 1.87 && h.oppositePrice === 1.93 && h.side === "home" && h.line === -4.5, h);
/* nothing on the way to the price may leave a pick without one: no game open, no line, a line typed by hand */
{ const lone = [{ marketKey: "ft", line: 160.5, winProbability: 0.7, pick: "OVER 160.5" }], w2 = { ...window, __bbSportyVerifiedEvent: null }; new Function("window", "PriceRule", "document", "BB_BUFFER_MARKETS", "bbStrictFinite", src + ";return bbPricePass;")(w2, PriceRule, { getElementById: () => ({ value: "f" }) }, { ft: "ftMarket" }, () => true)(lone, "nba"); ok("no lines of this game: NO PLAY", lone[0].pick === "NO PLAY" && lone[0].priceReceipt.reason === "NO_VERIFIED_LINE_STASH", lone[0]);
  const none = [{ marketKey: "ft", line: null, winProbability: 0.7, pick: "OVER" }, { marketKey: "h1", line: 80, winProbability: 0.7, pick: "OVER 80" }]; run(none, "nba"); ok("no line, or a line that came from nobody: NO PLAY", none.every((x) => x.pick === "NO PLAY"), none); }
/* winner and total has one price of its own (292), for both teams and both directions, only at exactly this total */
{ const W = { id: "292", specifier: "total=160.5", status: 0, book: "bangbet", at, outcomes: [["973", 2.4], ["974", 5.75], ["975", 2.5], ["976", 6]].map(([id, odds]) => ({ id, odds, isActive: 1 })) }, go = (swapped, line) => { const e = { ...window.__bbLineStash.a, more: [W], swapped }, p = [["TEAM A & OVER"], ["TEAM B & OVER"], ["TEAM A & UNDER"], ["TEAM B & UNDER"]].map(([pick]) => ({ marketKey: "w_ou", line, winProbability: 0.45, pushProbability: 0, pick }));
    new Function("window", "PriceRule", "document", "BB_BUFFER_MARKETS", "bbStrictFinite", src + ";return bbPricePass;")({ ...window, __bbLineStash: { a: e } }, PriceRule, { getElementById: () => ({ value: "f" }) }, { ft: "ftMarket" }, (v) => v != null && Number.isFinite(Number(v)))(p, "nba"); return p; }, a = go(false, 160.5), b = go(true, 160.5), c = go(false, 161.5);
  ok("winner and total: each of the four has its own price", a.map((x) => x.paid).join() === "2.4,5.75,2.5,6" && a[0].priceReceipt.marketId === "292" && a[0].priceReceipt.outcomeId === "973" && a[0].priceReceipt.book === "bangbet" && a[0].pick === "TEAM A & OVER", a.map((x) => [x.pick, x.paid])); ok("the bookmaker's first team is Team B: the prices change sides", b.map((x) => x.paid).join() === "5.75,2.4,6,2.5", b.map((x) => x.paid)); ok("another total has no price: NO PLAY", c.every((x) => x.paid === null && x.pick === "NO PLAY")); }
/* the receipt survives settlement slimming; working data still drops */
const cut = (a, b) => { const i = page.indexOf(a), j = page.indexOf(b, i); if (i < 0 || j < 0) throw new Error("page part missing: " + a); return page.slice(i, j); };
const slim = new Function(cut("const BB_TRACKER_SETTLED_DROP", "function ensureTrackedPickKeys") + "\nreturn bbTrackerSlimPick;")();
const settled = slim({ resultStatus: "win", createdAt: new Date().toISOString(), eventDate: new Date().toISOString(), priceReceipt: r, closingReceipt: { status: "PRICED", book: "cloudbet", price: 1.8 }, closingPrice: 1.8, priceClvPct: 6.1, evPerUnit: 0.1, windowIdentities: { a: 1 } }, Date.now());
ok("settled picks keep receipt and closing evidence", settled.priceReceipt && settled.priceReceipt.price === 1.91 && settled.closingReceipt && settled.closingPrice === 1.8 && settled.priceClvPct === 6.1 && !("evPerUnit" in settled) && !("windowIdentities" in settled), settled);
/* priced-rate summary counts receipts and legacy paid prices, never invents */
const summarySrc = cut("function bbPriceReceiptSummary", "function ensureTrackedPickKeys");
const summary = new Function(summarySrc + "\nreturn bbPriceReceiptSummary;")();
const s = summary([{ priceReceipt: r }, { priceReceipt: picks[1].priceReceipt }, { paidAtPick: 1.9 }, {}]);
ok("priced rate is measured from receipts", s.total === 4 && s.priced === 2 && s.missing === 2 && s.rate === 0.5 && s.byBook.cloudbet === 1, s);
const reportSrc = cut("function bbShadowMeasurementReport", "function ensureTrackedPickKeys");
const report = new Function(summarySrc + reportSrc + "\nreturn bbShadowMeasurementReport;")()([{ league: "nba", priceReceipt: r }], { today: 3, dailyCap: 400, log: [{ at: Date.UTC(2026, 11, 30, 10), limited: true }, { at: Date.UTC(2026, 11, 30, 10, 10), rows: 100 }] });
ok("shadow report counts without showing a price", /Priced receipts: 1\/1/.test(report) && /refused\/failed 1 /.test(report) && !/1\.91/.test(report), report);
/* the gain over the closing price counts only between two prices of the same bet with one known bookmaker */
{ const a = page.indexOf("function bbSameBetPrice("), same = new Function("bbStrictFinite", page.slice(a, page.indexOf("\n}", a) + 2) + ";return bbSameBetPrice;")((v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v))), A = { status: "PRICED", book: "sportybet", side: "over", line: 160.5, price: 1.9 }, B = (x) => same(A, { ...A, price: 1.8, ...x });
  ok("the same bookmaker, side and line are one bet", B({}) === true); ok("another line, side or bookmaker is another bet", [{ line: 161.5 }, { side: "under" }, { book: "bangbet" }].every((x) => B(x) !== true)); ok("an unknown bookmaker proves nothing", same({ ...A, book: "unknown" }, { ...A, book: "unknown" }) !== true && same(A, null) !== true); }
console.log(`price receipt tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
