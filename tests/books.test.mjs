/* LOCKED NOTE #108 (LOCKED #108): chosen by the owner, see LOCKED-NOTES.md. */
/* The two extra bookmakers (Bangbet, Superbet): prices are read rightly, games are asked soonest first, a refusal is respected, nothing old is handed out. Made-up games only. */
import * as K from "../worker/books.js"; import * as N from "../worker/books-sport.js";
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("FAIL " + n + (d !== undefined ? " | " + JSON.stringify(d).slice(0, 500) : "")); } };
const T0 = Date.UTC(2026, 11, 30, 18), M = 60e3, H = 36e5;
const o = (id, odds, active = true) => ({ id, odds, active }), ou = (id, spec, a, b, more) => Object.assign({ id, specifiers: spec, active: true, outcomes: [o("12", a), o("13", b)] }, more);
const bang = (id, list) => ({ result: 1, data: { id: "sr:match:" + id, betradarId: "sr:match:" + id, marketList: [{ groupName: "x", markets: list }] } });

const p = K.bangbetPrices(bang(7, [ou("225", "total=219.5&", 1.952, 1.769), ou("236", "total=56.5&quarternr=1&", 1.87, 1.833), ou("236", "total=52.5&quarternr=4&", 1.9, 1.8), ou("1193", "total=63.5&", 1.95, 1.74), ou("1195", "total=45.5&", 1.77, 1.95),
  { id: "223", specifiers: "hcp=-9.5&", active: true, outcomes: [o("1715", 1.952), o("1714", 1.87)] }, { id: "292", specifiers: "total=218.5&", active: true, outcomes: [o("973", 2.3), o("974", 7.5), o("975", 2.25), o("976", 7)] },
  ou("68", "total=112.5&", 1.83, 1.87, { active: false }), ou("90", "total=104.5&", 1.0, 1.83), ou("69", "", 1.8, 1.9), ou("236", "total=50.5&", 1.8, 1.9), ou("232", "total=110.5&", 1.8, 1.9), { id: "227", specifiers: "total=114.5&", active: true, outcomes: [o("12", 1.87), o("13", 1.77, false)] }]));
ok("Bangbet: over first, home first, quarters apart", JSON.stringify(p["225|219.5"]) === "[1.952,1.769]" && JSON.stringify(p["223|-9.5"]) === "[1.87,1.952]" && p["236:1|56.5"] && p["236:4|52.5"] && p["1193|63.5"] && p["1195|45.5"] && p["292|218.5"].length === 4, p);
ok("Bangbet: a closed market, a closed side, a price of 1, no line, a quarter without its number, and 2nd half with overtime are left out", Object.keys(p).length === 7, Object.keys(p));

const so = (marketId, specialBetValue, price, code, name, status = "active") => ({ marketId, specialBetValue, price, code, name, status });
const s = K.superbetPrices({ data: [{ betradarId: "7", odds: [so(753, "219.5", 1.8, "-", "poniżej 219.5"), so(753, "219.5", 1.95, "+", "powyżej 219.5"), so(233404, "104.5", 1.83, null, "poniżej 104.5"), so(233404, "104.5", 1.87, null, "powyżej 104.5"), so(788, "3-53.5", 1.9, "-", ""), so(788, "3-53.5", 1.85, "+", ""),
  so(768, "-9.5", 1.86, "1", ""), so(768, "-9.5", 1.94, "2", ""), so(748, "112.5", 1.8, "+", "", "blocked"), so(748, "112.5", 1.9, "-", ""), so(200804, "58.5", 1.8, null, "?"), so(200804, "58.5", 1.9, null, "powyżej 58.5"), so(759, null, 1.2, "1", "1")] }] });
ok("Superbet: over first although it lists under first, also where only the name tells the side", JSON.stringify(s["225|219.5"]) === "[1.95,1.8]" && JSON.stringify(s["90|104.5"]) === "[1.87,1.83]" && JSON.stringify(s["236:3|53.5"]) === "[1.85,1.9]" && JSON.stringify(s["223|-9.5"]) === "[1.86,1.94]", s);
ok("Superbet: half a line, or a side it can not name, is no price", Object.keys(s).length === 4, Object.keys(s));
ok("broken answers give nothing and never throw", [null, {}, { data: null }, { data: [] }, { data: { marketList: [null, 3, { outcomes: null }] } }].every((x) => !Object.keys(K.bangbetPrices(x)).length && !Object.keys(K.superbetPrices(x)).length));

const store = () => { const m = new Map(); return { m, B: { get: async (k) => (m.has(k) ? { text: async () => m.get(k) } : null), put: async (k, v) => { m.set(k, String(v)); }, delete: async (k) => { for (const x of [].concat(k)) m.delete(x); } } }; };
const listOf = (games) => ({ data: { data: [{ matchVoList: games.map(([id, at, l]) => ({ id: "sr:match:" + id, betradarId: "sr:match:" + id, scheduledTime: at, homeTeamName: "H" + id, awayTeamName: "A" + id, tournamentName: l || "Spain - Liga ACB" })) }] } });
const full = ["225", "68", "90", "227", "228", "69", "70"].map((id) => ou(id, "total=100.5&", 1.9, 1.9)).concat([1, 2, 3, 4].map((q) => ou("236", "total=50.5&quarternr=" + q + "&", 1.9, 1.9)));
const web = (games, over = {}) => { const calls = []; return { calls, fetch: async (url, init) => { calls.push([url, init && init.body ? JSON.parse(init.body) : null]); const r = over.any ? over.any(url, init) : null; if (r) return r; const j = (x) => ({ status: 200, text: async () => JSON.stringify(x) });
  if (url === K.BOOKS.bangbet.list) return j(listOf(games)); if (url === K.BOOKS.bangbet.event) { const id = JSON.parse(init.body).matchId.split(":")[2]; return j(bang(id, over.thin && over.thin.includes(id) ? full.slice(0, 2) : full)); }
  if (url.startsWith(K.BOOKS.superbet.list)) return j({ data: games.filter((g) => !g[2]).concat(over.onlySuper || []).map(([id, at]) => ({ betradarId: String(id), eventId: 9000 + Number(id), matchDate: new Date(at).toISOString().slice(0, 19).replace("T", " "), matchName: "H·A" })) });
  return j({ data: [{ betradarId: String(Number(url.split("/").pop()) - 9000), odds: [so(753, "99.5", 1.8, "-", ""), so(753, "99.5", 1.9, "+", "")] }] }); } }; };
const games = [[1, T0 + 5 * H], [2, T0 + 30 * M], [3, T0 + 2 * H], [4, T0 + 1 * H], [5, T0 + 3 * H], [6, T0 + 4 * H], [7, T0 + 12 * H], [8, T0 + 60 * H], [9, T0 + H, "Simulated Reality League"], [10, T0 - H]];
{
  const { m, B } = store(), env = { BRAIN_BUCKET: B }, w = web(games);
  await K.booksTick(env, w, T0);
  const ev = w.calls.filter((c) => c[0] === K.BOOKS.bangbet.event).map((c) => c[1].matchId.split(":")[2]);
  ok("first run: one list, then at most 8 games, soonest first; no started game, no simulated one", w.calls.filter((c) => c[0] === K.BOOKS.bangbet.list).length === 1 && ev.join() === "2,4,3,5,6,1,7", ev);
  ok("a full game at Bangbet is not asked at Superbet", !w.calls.some((c) => /events\/\d+$/.test(c[0])), w.calls.map((c) => c[0]));
  const n = w.calls.length; await K.booksTick(env, w, T0 + 5 * M); ok("5 minutes later nobody is asked again; a game 60 hours away is known but not read by the timer", w.calls.length === n && K.BOOKS.bangbet.perRun === 8 && JSON.parse(m.get(K.BOOKS_PREFIX + "meta.json")).bangbet.games[8].at === T0 + 60 * H, w.calls.slice(n));
  const n2 = w.calls.length; await K.booksTick(env, w, T0 + 26 * M); ok("after 25 minutes the games close to the start are read again, the others wait", w.calls.slice(n2).map((c) => c[1] && c[1].matchId).join() === "sr:match:2,sr:match:4", w.calls.slice(n2));
  const r = await K.booksRead(env, "sr:match:4", T0 + 40 * M); ok("the kept prices come back with bookmaker and time", r.length === 1 && r[0].book === "bangbet" && r[0].at === T0 + 26 * M && r[0].p["225|100.5"][0] === 1.9, r);
  ok("prices older than 90 minutes, of a started game or of an unknown one are never handed out", !(await K.booksRead(env, 1, T0 + 91 * M)).length && (await K.booksRead(env, 1, T0 + 89 * M)).length === 1 && !(await K.booksRead(env, 4, T0 + H + M)).length && !(await K.booksRead(env, 99, T0)).length && !(await K.booksRead(env, "x/../y", T0)).length);
  await K.booksTick(env, web(games.filter((g) => g[0] !== 2)), T0 + 5 * H); ok("a game that is long over is thrown away", !m.has(K.BOOKS_PREFIX + "bangbet/2.json") && m.has(K.BOOKS_PREFIX + "bangbet/5.json"), [...m.keys()]);
  const h = K.booksHealth(JSON.parse(m.get(K.BOOKS_PREFIX + "meta.json")), T0 + 5 * H).join("\n"); ok("the hourly report counts and shows no price", /bangbet: last answer 0 min ago/.test(h) && !/1\.9/.test(h) && K.booksHealth(null, T0).length === 2, h);
}
{
  const { m, B } = store(), env = { BRAIN_BUCKET: B }, w = web(games.slice(1, 4), { thin: ["3"], onlySuper: [[20, T0 + H]] }); await K.booksTick(env, w, T0); await K.booksTick(env, w, T0 + 5 * M); await K.booksTick(env, w, T0 + 10 * M);
  ok("Superbet is asked for the game Bangbet shows little of and for the one it does not list, one in each run", w.calls.filter((c) => /events\/\d+$/.test(c[0])).map((c) => c[0].split("/").pop()).join() === "9020,9003" && m.has(K.BOOKS_PREFIX + "superbet/20.json"), w.calls.map((c) => c[0]));
}
for (const [name, status, wait] of [["429", 429, 15 * M], ["403", 403, 6 * H]]) {
  const { m, B } = store(), env = { BRAIN_BUCKET: B }, w = web(games, { any: (u) => (u.includes("bangbet") ? { status, text: async () => "no" } : null) }); await K.booksTick(env, w, T0); const c = () => w.calls.filter((x) => x[0].includes("bangbet")).length;
  ok("refused with " + name + ": one request, then a long wait", c() === 1 && JSON.parse(m.get(K.BOOKS_PREFIX + "meta.json")).bangbet.pausedUntil === T0 + wait, w.calls.map((x) => x[0]));
  await K.booksTick(env, w, T0 + wait - M); const still = c(); await K.booksTick(env, w, T0 + wait + M); ok("nothing is asked during the wait (" + name + "), one request after it", still === 1 && c() === 2, [still, c()]);
}
{
  const { m, B } = store(), env = { BRAIN_BUCKET: B }, many = Array.from({ length: 300 }, (_x, i) => [100 + i, T0 + 23 * H]), w = web(many); let n = 0; for (let t = T0; t < T0 + 6 * H - 1; t += 5 * M) await K.booksTick(env, w, t); n = w.calls.filter((c) => c[0].includes("bangbet")).length;
  ok("a full day never goes over 8 games and one list in a run", n <= 72 * 8 + 12, n);
  const meta = JSON.parse(m.get(K.BOOKS_PREFIX + "meta.json")); meta.bangbet.reads = K.BOOKS.bangbet.dailyCap; m.set(K.BOOKS_PREFIX + "meta.json", JSON.stringify(meta)); const b = w.calls.length; await K.booksTick(env, w, T0 + 5 * H + 59 * M); ok("the daily cap holds", !w.calls.slice(b).some((c) => c[0].includes("bangbet")), w.calls.slice(b));
}
{
  const { B } = store(), env = { BRAIN_BUCKET: { ...B, get: async () => { throw new Error("storage"); } } }, w = web(games); let threw = false; try { await K.booksTick(env, w, T0); } catch (_e) { threw = true; } ok("a memory that can not be read: nobody is asked", threw && !w.calls.length);
  const { m, B: B2 } = store(), w2 = web(games, { any: (u, i) => (u === K.BOOKS.bangbet.event ? { status: 200, text: async () => JSON.stringify(bang(555, full)) } : null) }); await K.booksTick({ BRAIN_BUCKET: B2 }, w2, T0); ok("an answer about another game is not kept", ![...m.keys()].some((k) => k.includes("/bangbet/")), [...m.keys()]);
}
{ /* a list of more than 300 games: a page in each run, then half an hour of rest; what was taken down goes */
  const { m, B } = store(), env = { BRAIN_BUCKET: B }, big = Array.from({ length: 640 }, (_x, i) => [2000 + i, T0 + 2 * H + i * 60e3]), pages = []; let list = big;
  const w = web(big, { any: (u, i) => { if (u !== K.BOOKS.bangbet.list) return null; const q = JSON.parse(i.body); pages.push(q.pageNo); const b = listOf(list.slice((q.pageNo - 1) * 300, q.pageNo * 300)); b.data.total = list.length; return { status: 200, text: async () => JSON.stringify(b) }; } });
  for (let t = 0; t < 40; t += 5) await K.booksTick(env, w, T0 + t * M); const g = () => Object.keys(JSON.parse(m.get(K.BOOKS_PREFIX + "meta.json")).bangbet.games).length;
  ok("a long list is read page by page", pages.join() === "1,2,3", pages); ok("every game of it is known", g() === 640, g());
  list = big.slice(0, 100); await K.booksTick(env, w, T0 + 41 * M); ok("games that are no longer listed go", g() === 100, g());
}
{ /* the price of another bookmaker at exactly the same market, line and side */
  const ID = Object.keys(N.MARKETS), id = ID.find((x) => N.MARKETS[x][1] && !N.MARKETS[x][2]), kb = (over) => Object.assign({ v: 1, book: "bangbet", id: "7", at: T0 - 10 * M, start: T0 + H, home: "Red Lions", away: "Blue Tigers", p: { [id + "|2.5"]: [1.8, 2.05], [id + "|3.5"]: [2.4, 1] } }, over), q = { id: 7, at: T0, market: id, line: 2.5, side: 1, home: "Red Lions", away: "Blue Tigers" }, P = (l, o) => K.shadowPrice(l, Object.assign({}, q, o), T0);
  const a = P([kb()]); ok("the price, its other side, the bookmaker and the age are noted", a.status === "PRICED" && a.price === 2.05 && a.oppositePrice === 1.8 && a.book === "bangbet" && a.line === 2.5 && a.quoteAt === T0 - 10 * M && a.ageMs === 10 * M, a);
  ok("another line, a price of 1, no line, an unknown market or side give no price and say why", ["LINE_NOT_LISTED", "LINE_NOT_LISTED", "NO_LINE", "NO_LINE", "MARKET_NOT_LISTED", "MARKET_NOT_LISTED"].join() === [P([kb()], { line: 3 }), P([kb()], { line: 3.5 }), P([kb()], { line: null }), P([kb()], { line: "x" }), P([kb()], { market: "0" }), P([kb()], { side: 5 })].map((x) => (x.price ? "PRICE" : x.reason)).join());
  ok("too old, teams the other way round, or no bookmaker: no price", P([kb({ at: T0 - 91 * M })]).reason === "TOO_OLD" && P([kb({ home: "Blue Tigers", away: "Red Lions" })]).reason === "TEAM_ORDER_UNKNOWN" && P([]).reason === "NO_OTHER_BOOK" && P(null).reason === "NO_OTHER_BOOK");
  const second = P([kb({ p: {} }), kb({ book: "superbet", at: T0 - 20 * M })]); ok("the second bookmaker counts where the first has not this line", second.book === "superbet" && second.price === 2.05, second);
  const { m, B } = store(), got = []; m.set(K.BOOKS_PREFIX + "bangbet/7.json", JSON.stringify(kb())); const w = web([]), put = (n) => (v) => { got[n] = v; };
  await K.shadowPrices(B, [Object.assign({}, q, { put: put(0) }), Object.assign({}, q, { id: "sr:match:7", side: 0, put: put(1) }), Object.assign({}, q, { at: T0 - 31 * M, put: put(2) }), Object.assign({}, q, { id: 8, put: put(3) })], T0);
  ok("read from the storage only; a prediction saved half an hour late gets no price of another moment", got[0].price === 2.05 && got[1].price === 1.8 && got[2].reason === "SAVED_LATE" && got[3].reason === "NO_OTHER_BOOK" && !w.calls.length, got);
  let threw = false; try { await K.shadowPrices(null, [Object.assign({}, q, { put: () => { throw new Error("x"); } })], T0); } catch (_e) { threw = true; } ok("a fault here never stops the saving", !threw);
  const t = K.shadowTell([{ paid: 1.9 }, { shadowPrice: got[0] }, { shadowPrice: got[2] }, { }, null]); ok("the report counts and shows no price", /of 3 predictions 1 had .*, 1 got one .*bangbet 1; middle age 10 min.*, 1 have none \(SAVED_LATE 1\)/.test(t) && !/2\.05|1\.8/.test(t), t);
}
console.log(`extra bookmaker tests (basketball): ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
