import "./no-pin-open.mjs";
/* SR-ID-V1 + BOOK-LANE-V1: a game saved under an earlier number is booked under SportyBet's id (known from before, or found in Sportradar's fixture list by its teams),
   a game the bookmakers list keeps its id, an earlier number with no match is left out, and a read pause no
   longer blocks a booking (only a refused booking pauses bookings). Everything outside is faked. Run: node tests/bb-srid.test.mjs */
const mod = await import("../new-worker.js"); const W = mod.default, Gate = mod.SportyBetGate;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const store = new Map(); const BUCKET = { get: async (k) => store.has(k) ? { text: async () => store.get(k), json: async () => JSON.parse(store.get(k)), body: null } : null, put: async (k, v) => { store.set(k, String(v)); }, delete: async (k) => { store.delete(k); }, list: async () => ({ objects: [], truncated: false }) };
const doStore = new Map(); const state = { storage: { get: async (k) => doStore.get(k), put: async (k, v) => { doStore.set(k, v); }, delete: async (k) => doStore.delete(k), list: async () => new Map(), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {} }, blockConcurrencyWhile: async (f) => f() };
const gate = new Gate(state, {}); await gate.ready;
const env = { BRAIN_BUCKET: BUCKET, SB_GATE: { idFromName: (n) => n, get: () => ({ fetch: (u, init) => gate.fetch(new Request(u, init)) }) } };
const start = Math.floor(Date.now() / 864e5) * 864e5 + 36 * 3600e3 /* tomorrow 12:00 UTC: far from midnight, where the worker also reads the neighbouring day */, uts = Math.floor(start / 1000), day = new Date(start).toISOString().slice(0, 10);
const books = [], sr = [];
let bookAnswer = { bizCode: 10000, data: { shareCode: "TEST123" } };
globalThis.fetch = async (u, init) => { u = String(u);
  if (u.includes("stats.fn.sportradar.com")) { sr.push(u); return new Response(JSON.stringify({ doc: [{ data: { sport: { realcategories: [{ name: "Russia", tournaments: [{ name: "United League", matches: [
    { _id: 73734762, _dt: { uts }, teams: { home: { name: "Parma Permsky Kray", mediumname: "Parma Permsky Kray", abbr: "PAR" }, away: { name: "CSKA", mediumname: "CSKA Moscow", abbr: "CSKA" } } }] }] }] } } }] }), { status: 200 }); }
  if (u.includes("sportybet.com") && u.includes("orders/share")) { books.push(JSON.parse(init.body)); return new Response(JSON.stringify(bookAnswer), { status: 200, headers: { "Content-Type": "application/json" } }); }
  throw new Error("unexpected fetch " + u); };
const ctx = { waitUntil: () => {} };
const book = async (sels) => { const r = await W.fetch(new Request("https://bb.local/sporty/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selections: sels }) }), env, ctx); return { status: r.status, js: await r.json() }; };
/* the gate is paused by a refused READ (as on 18 Dec: the snapshot reads were refused for hours) */
await gate.fetch(new Request("https://sb-gate.internal/op", { method: "POST", body: JSON.stringify({ op: "report", key: "x", kind: "list", rateLimited: true, retryAfterMs: 3600e3 }) }));
const r1 = await book([{ eventId: "sr:match:37761331", marketId: "225", specifier: "total=167.5", outcomeId: "13", home: "Parma Permsky Kray", away: "CSKA Moscow", start }, { eventId: "sr:match:37760000", marketId: "225", specifier: "total=150.5", outcomeId: "12" }]);
ok(r1.status === 200 && r1.js.ok !== false, "booking goes through while reads are paused (" + r1.status + " " + JSON.stringify(r1.js).slice(0, 160) + ")");
const four = (s) => [s.eventId, s.marketId, s.specifier, s.outcomeId].join("|");
ok(r1.js.data && r1.js.data.shareCode === "TEST123" && r1.js.translatedIds === 1 && four(books[0].selections[0]) === "sr:match:73734762|225|total=167.5|13", "the code comes back, and only the number of the game was changed: " + four(books[0].selections[0]));
ok(books.length === 1 && books[0].selections.length === 1 && books[0].selections[0].eventId === "sr:match:73734762", "the earlier number 37761331 booked as SportyBet/Sportradar 73734762: " + JSON.stringify(books[0] && books[0].selections));
ok(r1.js.dropped && r1.js.dropped.length === 1 && /37760000/.test(r1.js.dropped[0].eventId), "an earlier number with no SportyBet id is left out and listed");
ok(sr.length === 1 && sr[0].includes("sport_matches/2/" + day + "/1"), "one Sportradar fixture-list read: " + sr.join(","));
await book([{ eventId: "sr:match:73734762", marketId: "225", specifier: "total=167.5", outcomeId: "13" }]);
ok(books.length === 2 && books[1].selections[0].eventId === "sr:match:73734762", "a SportyBet id is sent unchanged");
ok(sr.length === 1, "fixture list read from storage the second time (" + sr.length + ")");
const r3 = await book([{ eventId: "sr:match:37760000", marketId: "225", specifier: "total=150.5", outcomeId: "12" }]);
ok(r3.status === 422 && r3.js.error === "no_sportybet_id" && books.length === 2, "nothing sent to SportyBet when no game has a SportyBet id");
/* a game that only the list of the bookmaker holds: its number stays, nobody else is asked */
store.set("bb-sb-snapshot/v1/index.json", JSON.stringify({ at: Date.now(), n: 1 }));
store.set("bb-sb-snapshot/v1/ev-11.json", JSON.stringify({ "sr:match:73734763": { eventId: "sr:match:73734763", homeTeamName: "Snap Home", awayTeamName: "Snap Away", estimateStartTime: start, __tid: "sr:tournament:1", __tn: "League", __tcat: "Spain", sport: { category: { id: "c1", name: "Spain" } }, markets: [] } }));
{ const s0 = sr.length; await new Promise((r) => setTimeout(r, 10)); gate.nextAllowedAt = 0; await book([{ eventId: "sr:match:73734763", marketId: "225", specifier: "total=167.5", outcomeId: "13" }]);
  ok(books.length === 3 && four(books[2].selections[0]) === "sr:match:73734763|225|total=167.5|13" && sr.length === s0, "a game of the bookmaker's own list is sent unchanged, without a question to anyone: " + JSON.stringify([books.length, books[2] && books[2].selections, sr.length - s0])); }
/* a refused BOOKING pauses bookings */
bookAnswer = { bizCode: 19411, message: "rate limit exceeded" };
await new Promise((r) => setTimeout(r, 10)); gate.nextAllowedAt = 0;
await book([{ eventId: "sr:match:73734762", marketId: "225", specifier: "total=167.5", outcomeId: "13" }]);
gate.nextAllowedAt = 0; const before = books.length;
const r5 = await book([{ eventId: "sr:match:73734762", marketId: "225", specifier: "total=167.5", outcomeId: "13" }]);
ok(books.length === before && r5.js.error === "rate_limited", "after SportyBet refuses a booking, the next booking waits (" + JSON.stringify(r5.js).slice(0, 120) + ")");
/* what SportyBet answered is kept for the report, without the games (worker/book-log.js) */
{ const L = JSON.parse(store.get("bb-books/v1/book-log.json") || "{}").list || [], { bookTell } = await import("../worker/book-log.js");
  ok(L.length === books.length && L[0].ok === true && L[0].legs.join() === "225-,225-" && L.at(-1).biz === 19411 && !/match|167/.test(JSON.stringify(L)), "each answer of SportyBet is kept with its market numbers only: " + JSON.stringify(L).slice(0, 400));
  ok(/refused \(19411, rate_limited/.test(bookTell({ list: L }).join()) && /none in the last three days/.test(bookTell(null).join()), "the report says what SportyBet answered: " + bookTell({ list: L }).join(" ")); }
console.log("bb sportybet-id tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
