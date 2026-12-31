/* LOCKED NOTE #93 (LOCKED #93): chosen by the owner, see LOCKED-NOTES.md. */
/* Another bookmaker's price is written beside a pick only at exactly the same line and side, with the bookmaker's name and age, and changes nothing. Made-up games only. */
import "./no-pin-open.mjs"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), page = fs.readFileSync(path.join(root, "index.html"), "utf8"), PriceRule = createRequire(import.meta.url)("../shared/price-rule.js");
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("FAIL " + n + (d !== undefined ? " | " + JSON.stringify(d).slice(0, 600) : "")); } };
const M = 60e3, cut = (a, b) => { const i = page.indexOf(a), j = page.indexOf(b, i); if (i < 0 || j < 0) throw new Error("page part missing: " + a); return page.slice(i, j); };
const src = cut("function bbLineStashNow(", "/* the last five games of both teams and the meetings") + cut("function bbPricePass(", "/* LOCKED INPUT bbAutoApplyEvent:"), strict = (v) => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
const P = { "225|160.5": [1.9, 1.85], "236:3|40.5": [1.8, 1.95], "223|-4.5": [1.87, 1.93], "227|82.5": [1.7, 2.05], "228|78.5": [1.75, 2], "292|160.5": [2.3, 7.5, 2.25, 7], "1193|46.5": [1.9, 1.8] };
const go = (picks, o = {}) => {
  const now = Date.now(), line = (l, id, spec) => ({ line: l, marketId: id, specifier: spec, ladder: [{ line: l, specifier: spec }] });
  const e = { at: now, eventId: "9", fixture: "f", provider: "cloudbet", swapped: false, lines: { ftMarket: line(160.5, "225", "total=160.5"), q3Market: line(40.5, "236", "quarternr=3&total=40.5"), teamAMarket: line(82.5, "227", "total=82.5"), teamBMarket: line(78.5, "228", "total=78.5") }, prices: o.prices || {}, hcp: o.hcp || { line: -4.5, a: null, b: null }, ...(o.stash || {}) };
  const window = { __bbSportyVerifiedEvent: { eventId: "9", fixture: "f", league: "nba" }, __bbLineStash: { a: e }, __bbExtraPrices: "extra" in o ? o.extra : { 9: { at: now, books: o.books || [{ book: "bangbet", at: now - 5 * M, order: "same", p: P }] } } };
  new Function("window", "PriceRule", "document", "BB_BUFFER_MARKETS", "bbStrictFinite", src + ";return bbPricePass;")(window, PriceRule, { getElementById: () => ({ value: "f" }) }, { ft: "ftMarket", q3: "q3Market", team_a: "teamAMarket", team_b: "teamBMarket", h1: "h1Market", hq: "hqMarket" }, strict)(picks, "nba");
  return picks;
};
const pick = (marketKey, line, text, more) => ({ marketKey, line, pick: text, winProbability: 0.6, pushProbability: 0, ...more }), sp = (x, i = 0) => (x[i].shadowPrice || {});
{
  const r = go([pick("ft", 160.5, "OVER 160.5"), pick("ft", 160.5, "UNDER 160.5"), pick("q3", 40.5, "UNDER 40.5"), pick("handicap", -4.5, "TEAM A -4.5"), pick("handicap", 4.5, "TEAM B +4.5"), pick("team_a", 82.5, "OVER 82.5"), pick("team_b", 78.5, "UNDER 78.5"), pick("w_ou", 160.5, "TEAM B & UNDER 160.5"), pick("hq", 46.5, "OVER 46.5")]);
  ok("the price of the same market, line and side of the other bookmaker, for every kind of market", JSON.stringify(r.map((x) => x.shadowPrice && x.shadowPrice.price)) === "[1.9,1.85,1.95,1.87,1.93,1.7,2,7,1.9]", r.map((x) => x.shadowPrice));
  ok("with the bookmaker's name, the other side and the age", sp(r).book === "bangbet" && sp(r).oppositePrice === 1.85 && sp(r).line === 160.5 && sp(r).ageMs >= 5 * M && sp(r).ageMs < 6 * M, sp(r));
  ok("the price of another moment is never taken as its own: no price, so NO PLAY, and the line and the receipt stay", r[0].pick === "NO PLAY" && r[0].blockedPick === "OVER 160.5" && r[0].line === 160.5 && r[0].paid === null && r[0].priceReceipt.status === "PRICE_MISSING", r[0]);
}
{
  const bad = go([pick("ft", 160.5, "OVER 160.5", { winProbability: 0.3 })]); ok("the shadow price decides nothing: the reason is that there is no price of its own", sp(bad).price === 1.9 && bad[0].noPlayReason === PriceRule.NO_PRICE, bad[0]);
  const own = go([pick("ft", 160.5, "OVER 160.5")], { prices: { "225#total=160.5#12": 1.95 } }); ok("a pick with a price of its own bookmaker is not looked up", own[0].paid === 1.95 && own[0].shadowPrice === null, own[0]);
  ok("half a point beside the line is no price", sp(go([pick("ft", 161.5, "OVER 161.5")])).reason === "LINE_NOT_LISTED");
}
{
  const t = Date.now(), old = { book: "sportybet", at: t - 91 * M, order: "same", p: { "225|160.5": [1.5, 2.5] } }, next = { book: "superbet", at: t - 80 * M, order: "same", p: P };
  ok("a price older than 90 minutes is passed over, the next bookmaker counts", sp(go([pick("ft", 160.5, "OVER 160.5")], { books: [old, next] })).book === "superbet");
  ok("only old prices: no price", sp(go([pick("ft", 160.5, "OVER 160.5")], { books: [old] })).reason === "TOO_OLD" && sp(go([pick("ft", 160.5, "OVER 160.5")], { books: [old] })).price === undefined);
  const crossed = { book: "bangbet", at: t, order: "crossed", p: { "223|4.5": [1.6, 2.2], "223|-4.5": [9, 9], "227|82.5": [9, 9], "228|82.5": [1.7, 2.05], "292|160.5": [2.3, 7.5, 2.25, 7], "225|160.5": [1.9, 1.85] } };
  const c = go([pick("handicap", -4.5, "TEAM A -4.5"), pick("team_a", 82.5, "OVER 82.5"), pick("w_ou", 160.5, "TEAM A & OVER 160.5"), pick("ft", 160.5, "OVER 160.5")], { books: [crossed] }); ok("teams the other way round at that bookmaker: the price of the right team", JSON.stringify(c.map((x) => sp([x]).price)) === "[2.2,1.7,7.5,1.9]", c.map((x) => x.shadowPrice));
  const s = go([pick("handicap", -4.5, "TEAM A -4.5"), pick("team_a", 82.5, "OVER 82.5")], { books: [{ ...crossed, order: "same" }], stash: { swapped: true } }); ok("teams the other way round in the app: the price of the right team", JSON.stringify(s.map((x) => sp([x]).price)) === "[2.2,1.7]", s.map((x) => x.shadowPrice));
  const u = go([pick("handicap", -4.5, "TEAM A -4.5"), pick("team_a", 82.5, "OVER 82.5"), pick("w_ou", 160.5, "TEAM A & OVER 160.5"), pick("ft", 160.5, "OVER 160.5")], { books: [{ ...crossed, order: "unknown" }] }); ok("team order not known: no price for one team, the whole game's total still counts", u.slice(0, 3).every((x) => x.shadowPrice.reason === "TEAM_ORDER_UNKNOWN") && u[3].shadowPrice.price === 1.9, u.map((x) => x.shadowPrice));
  ok("nothing loaded, or no other bookmaker: said so", sp(go([pick("ft", 160.5, "OVER 160.5")], { extra: undefined })).reason === "NOT_LOADED" && sp(go([pick("ft", 160.5, "OVER 160.5")], { books: [] })).reason === "NO_OTHER_BOOK");
}
/* ---- the page asks once for a game, and again only after a while */
{
  const asked = [], window = {}; let answer = async () => ({ ok: true, json: async () => ({ ok: true, books: [{ book: "bangbet" }] }) });
  const load = new Function("window", "fetch", "bbWorkerBase", cut("var BB_EXTRA_PRICE_TTL", "/* e: the kept lines") + ";return bbLoadExtraPrices;")(window, (u) => { asked.push(u); return answer(); }, () => "https://w");
  load("9", "A & B", "C"); load("9", "A & B", "C"); await new Promise((r) => setTimeout(r, 5)); ok("one question for a game, with both team names", asked.length === 1 && asked[0] === "https://w/sporty/prices?id=9&h=A%20%26%20B&a=C" && window.__bbExtraPrices[9].books.length === 1, asked);
  answer = async () => { throw new Error("off"); }; load("10", "x", "y"); await new Promise((r) => setTimeout(r, 5)); load("10", "x", "y"); ok("no answer: nothing breaks and it is not asked again at once", asked.length === 2 && window.__bbExtraPrices[10].books === null, asked);
}
/* ---- the server's side: its own address, storage only */
{
  const mod = await import("../new-worker.js"), S = await import("../worker/bb-snapshot.js"), K = await import("../worker/books.js"), T = Date.now(), m = new Map(), real = globalThis.fetch, asked = []; globalThis.fetch = async (u) => { asked.push(String(u)); throw new Error("no"); };
  const B = { get: async (k) => (m.has(k) ? { text: async () => m.get(k), json: async () => JSON.parse(m.get(k)) } : null), put: async (k, v) => { m.set(k, String(v)); }, delete: async () => {}, list: async () => ({ objects: [] }), head: async () => null }, env = { BRAIN_BUCKET: B };
  const put = (book, id, at, home, away, p = P) => m.set(K.BOOKS_PREFIX + book + "/" + id + ".json", JSON.stringify({ v: 1, book, id: String(id), at, start: T + 60 * M, home, away, p }));
  m.set("srid/v1/cbmap.json", JSON.stringify({ map: { 7001: { sb: "sr:match:501", at: T } } }));
  const ev = { eventId: "sr:match:501", homeTeamName: "Brooklyn Nets", awayTeamName: "Portland Trail Blazers", estimateStartTime: T + 60 * M, status: 0, sport: { category: { id: "c", name: "USA", tournament: { id: "t", name: "NBA" } } }, markets: [{ id: "225", status: 0, specifier: "total=160.5", outcomes: [{ id: "12", odds: "1.88", isActive: 1 }, { id: "13", odds: "1.86", isActive: 1 }] }] };
  await S.bbsRefresh(env, { fetchPage: async () => ({ status: 200, text: JSON.stringify({ bizCode: 10000, data: { totalNum: 1, tournaments: [{ id: "t", name: "NBA", events: [ev] }] } }) }) }, T - 20 * M);
  put("bangbet", 501, T - 10 * M, "Portland Trail Blazers", "Brooklyn Nets"); put("superbet", 501, T - 91 * M, "Brooklyn Nets", "Portland Trail Blazers"); put("bangbet", 502, T, "X", "Y");
  const ask = async (q) => { const r = await mod.default.fetch(new Request("https://w.test/sporty/prices?" + q), env, { waitUntil() {} }); return [r.status, await r.json()]; };
  const [st, a] = await ask("id=7001&h=Brooklyn%20Nets&a=Portland%20Trail%20Blazers"), [, b] = await ask("id=sr:match:501&h=Brooklyn%20Nets&a=Portland%20Trail%20Blazers");
  ok("by Cloudbet's number or SportyBet's: SportyBet's stored copy first, then Bangbet; Superbet's old copy is left out", st === 200 && a.books.map((x) => x.book).join() === "sportybet,bangbet" && JSON.stringify(b.books.map((x) => [x.book, x.p])) === JSON.stringify(a.books.map((x) => [x.book, x.p])) && JSON.stringify(a.books[0].p) === '{"225|160.5":[1.88,1.86]}', [a, b]);
  ok("the order of the teams is told for each bookmaker", a.books.map((x) => x.order).join() === "same,crossed" && Math.abs(T - 20 * M - a.books[0].at) < 5000, a.books.map((x) => [x.order, x.at]));
  const [, z] = await ask("id=502&h=Brooklyn%20Nets&a=Portland%20Trail%20Blazers"); ok("a number nobody knows as SportyBet's gives nothing", z.ok && !z.known && !z.books.length, z);
  ok("a broken number is refused, and no bookmaker is ever asked by this address", (await ask("id=../x"))[0] === 400 && !asked.length, asked); globalThis.fetch = real;
}
/* ---- the counts in the hourly shadow report: no price is printed */
{
  const { priceCount } = await import("../tools/slate-report.mjs"), now = Date.now(), c = priceCount([{ eventDateMs: now + 1e6, markets: [{ marketKey: "ft", line: 160.5, paid: 1.9 }, { marketKey: "ft", line: 161.5, shadowPrice: { status: "PRICED", price: 1.8, book: "bangbet" } }, { marketKey: "q3", line: 40.5, shadowPrice: { status: "PRICE_MISSING", reason: "LINE_NOT_LISTED" } }, { marketKey: "q4", line: null }] }, { eventDateMs: now - 1, markets: [{ marketKey: "ft", line: 1 }] }], now);
  ok("the report counts own prices, other bookmakers' prices and reasons", c.lines === 3 && c.own === 1 && c.tried === 2 && c.extra === 1 && c.book.bangbet === 1 && c.why.LINE_NOT_LISTED === 1 && c.market.ft.join() === "2,1,1", c);
}
console.log(`extra price tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
