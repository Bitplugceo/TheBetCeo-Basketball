import "./no-pin-open.mjs";
/* LOCKED NOTES of the second round: LOCKED #1474 (issue 781) */
/* BB-LIST-LIGHT-V1: the Cloudbet-fallback list page is built once and then served as stored text (no re-matching,
   no Cloudflare CPU spike); every Cloudbet game's SportyBet id is remembered in one map; a SportyBet id of a Cloudbet
   game reads back that game (/sporty/event, /sporty/events) and books unchanged. Everything outside is faked.
   Run: node tests/bb-list-light.test.mjs */
const mod = await import("../new-worker.js"); const W = mod.default, Gate = mod.SportyBetGate;
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const store = new Map(), meta = new Map();
const BUCKET = { get: async (k) => store.has(k) ? { text: async () => store.get(k), json: async () => JSON.parse(store.get(k)), customMetadata: meta.get(k) || {}, body: null } : null,
  put: async (k, v, o) => { store.set(k, String(v)); meta.set(k, (o && o.customMetadata) || {}); }, delete: async (k) => { store.delete(k); }, list: async () => ({ objects: [], truncated: false }) };
const doStore = new Map(); const state = { storage: { get: async (k) => doStore.get(k), put: async (k, v) => { doStore.set(k, v); }, delete: async (k) => doStore.delete(k), list: async () => new Map(), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {} }, blockConcurrencyWhile: async (f) => f() };
const gate = new Gate(state, {}); await gate.ready;
const env = { BRAIN_BUCKET: BUCKET, CLOUDBET_API_KEY: "test", SB_GATE: { idFromName: (n) => n, get: () => ({ fetch: (u, init) => gate.fetch(new Request(u, init)) }) } };
const start = Date.now() + 5 * 3600e3, uts = Math.floor(start / 1000);
const sel = (line, o) => ({ outcome: o, params: "total=" + line, price: 1.9, status: "SELECTION_ENABLED" });
const cbEv = (id, h, a) => ({ id, home: { name: h }, away: { name: a }, status: "TRADING", cutoffTime: new Date(start).toISOString(), startTime: new Date(start).toISOString(),
  markets: { "basketball.totals": { submarkets: { "period=ft": { selections: [sel("150.5", "over"), sel("150.5", "under")] } } } } });
const games = [cbEv(37779383, "SV Fellbach Flashers", "BG Leitershofen"), cbEv(37779062, "Rostock Seawolves II", "Dresden Titans"), cbEv(37770001, "Nobody Town", "Unknown City")];
/* A fresh SportyBet snapshot exists before this request. It may enrich exact Cloudbet fixtures, but must not become the fixture source. */
store.set("bb-sb-snapshot/v1/index.json", JSON.stringify({ n: 2, at: Date.now(), partial: false }));
store.set("bb-sb-snapshot/v1/snap.json", JSON.stringify({ events: [
  { eventId: "sr:match:72660510", homeTeamName: "SV Fellbach Flashers", awayTeamName: "BG Leitershofen", estimateStartTime: start },
  { eventId: "sr:match:72660054", homeTeamName: "Rostock Seawolves II", awayTeamName: "Dresden Titans", estimateStartTime: start }
] }));
const sr = [], cb = [], books = [];
globalThis.fetch = async (u, init) => { u = String(u);
  if (u.includes("stats.fn.sportradar.com")) { sr.push(u); return new Response(JSON.stringify({ doc: [{ data: { sport: { realcategories: [{ name: "Germany", tournaments: [{ name: "Pro B", matches: [
    { _id: 72660510, _dt: { uts }, teams: { home: { name: "SV Fellbach Flashers", mediumname: "Fellbach Flashers" }, away: { name: "BG Leitershofen/Stadtbergen", mediumname: "BG Leitershofen" } } },
    { _id: 72660054, _dt: { uts }, teams: { home: { name: "Rostock Seawolves II", mediumname: "Rostock Seawolves II" }, away: { name: "Dresden Titans", mediumname: "Dresden Titans" } } }] }] }] } } }] }), { status: 200 }); }
  if (u.includes("cloudbet.com")) { cb.push(u);
    if (u.includes("/fixtures")) return new Response(JSON.stringify({ competitions: u.includes(new Date(start).toISOString().slice(0, 10)) ? [{ key: "basketball-germany-pro-b", name: "Pro B", events: games }] : [] }), { status: 200 });
    const m = /events\/(\d+)/.exec(u); const g = m && games.find((x) => String(x.id) === m[1]);
    return g ? new Response(JSON.stringify(g), { status: 200 }) : new Response(JSON.stringify({ error: "not found" }), { status: 404 }); }
  if (u.includes("sportybet.com") && u.includes("orders/share")) { books.push(JSON.parse(init.body)); return new Response(JSON.stringify({ bizCode: 10000, data: { shareCode: "T1" } }), { status: 200 }); }
  throw new Error("unexpected fetch " + u); };
const ctx = { waitUntil: () => {} };
const get = async (p) => { const r = await W.fetch(new Request("https://bb.local" + p), env, ctx); return { status: r.status, h: r.headers, js: await r.json() }; };
const l1 = await get("/sporty/list?page=1");
const evs = l1.js.events || [];
const fel = evs.find((e) => /37779383/.test(e.cloudbetEventId || e.eventId)), ros = evs.find((e) => /37779062/.test(e.cloudbetEventId || e.eventId)), nob = evs.find((e) => /37770001/.test(e.cloudbetEventId || e.eventId));
ok(l1.status === 200 && evs.length === 3, "list served from Cloudbet with 3 games (" + l1.status + " " + evs.length + ")");
ok(fel && fel.sbEventId === "sr:match:72660510" && ros && ros.sbEventId === "sr:match:72660054", "each Cloudbet game carries its SportyBet id");
ok(nob && !nob.sbEventId && /37770001/.test(nob.eventId), "a Cloudbet-only game remains visible without a SportyBet identity");
ok(l1.h.get("X-List-Store") === "built" && /cloudbet:/.test(l1.h.get("X-Line-Fallback") || ""), "first request builds the Cloudbet fixture page (" + l1.h.get("X-List-Store") + ")");
ok(l1.h.get("X-Sporty-Upstream") === "cloudbet" && l1.h.get("X-Fixture-Provider") === "cloudbet", "fixture response explicitly identifies Cloudbet as its source");
ok(cb.some((u) => u.includes("/fixtures")), "Cloudbet remains primary even when the SportyBet snapshot is fresh");
ok(sr.length === 0, "fixture discovery does not wait for sequential Sportradar ID lookups");
const mapTxt = store.get("srid/v1/cbmap.json"); const map = mapTxt ? JSON.parse(mapTxt).map : {};
ok(map["37779383"] && map["37779383"].sb === "sr:match:72660510" && map["37779062"] && map["37779062"].sb === "sr:match:72660054" && !map["37770001"], "only exact SportyBet snapshot matches are mapped; unmatched Cloudbet games remain usable");
const cbBefore = cb.length, srBefore = sr.length;
const l2 = await get("/sporty/list?page=1");
ok(l2.h.get("X-List-Store") === "memory" && cb.length === cbBefore && sr.length === srBefore, "second request served as stored text, no Cloudbet or Sportradar call (" + l2.h.get("X-List-Store") + ")");
ok(JSON.stringify(l2.js.events) === JSON.stringify(l1.js.events), "stored page is the same answer");
const e1 = await get("/sporty/event?id=sr:match:72660510");
ok(e1.status === 200 && e1.js.ok !== false && e1.js.data && /37779383/.test(e1.js.data.eventId) && e1.js.data.sbEventId === "sr:match:72660510", "the SportyBet id reads back the Cloudbet game: " + JSON.stringify(e1.js).slice(0, 160));
ok(e1.js.data.markets.length === 1 && e1.js.data.markets[0].id === "225" && e1.js.data.markets[0].specifier === "total=150.5" && JSON.stringify(e1.js.data.markets[0].outcomes.map((o) => [o.id, o.odds])) === JSON.stringify([["12", 1.9], ["13", 1.9]]), "with its lines: " + JSON.stringify(e1.js.data.markets));
const e2 = await get("/sporty/events?ids=sr:match:72660054,sr:match:37770001");
ok(e2.js.events && e2.js.events["sr:match:72660054"] && e2.js.events["sr:match:72660054"].data.sbEventId === "sr:match:72660054" && e2.js.events["sr:match:37770001"], "batch read handles a mapped SportyBet ID and an unmapped Cloudbet ID: " + Object.keys(e2.js.events || {}).join(","));
ok((e2.js.missing || []).length === 0, "nothing missing in the batch");
const bk = async (sels) => { const r = await W.fetch(new Request("https://bb.local/sporty/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selections: sels }) }), env, ctx); return { status: r.status, js: await r.json() }; };
const srB = sr.length;
const b1 = await bk([{ eventId: "sr:match:72660510", marketId: "225", specifier: "total=150.5", outcomeId: "13" }, { eventId: "sr:match:37779062", marketId: "225", specifier: "total=150.5", outcomeId: "12" }]);
ok(b1.status === 200 && books.length === 1 && JSON.stringify(books[0].selections.map((s) => [s.eventId, s.marketId, s.specifier, s.outcomeId])) === JSON.stringify([["sr:match:72660510", "225", "total=150.5", "13"], ["sr:match:72660054", "225", "total=150.5", "12"]]) && b1.js.data.shareCode === "T1", "booking: SportyBet id kept, Cloudbet id turned into its SportyBet id from the map: " + JSON.stringify(books[0] && books[0].selections.map((s) => s.eventId)));
ok(sr.length === srB, "booking used the map (no new Sportradar read)");
console.log("bb list-light tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
