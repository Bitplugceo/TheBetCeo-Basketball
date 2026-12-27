/* LOCKED #1383 LOCKED #1384 LOCKED #1385 LOCKED #1386
   Owner's order of 27 Dec 2026, basketball first: a market Cloudbet listed and then suspended must fill.
   A new active Cloudbet line replaces the suspended one; otherwise SportyBet's fresh stored copy fills the
   same market, scope, side and quarter; with neither, the market stays disabled with no usable odds.
   The regulation 2nd-half total and the overtime-included one are different markets and never fill each other.
   Everything outside is faked. Run: node tests/bb-cloudbet-suspended-scope.test.mjs */
const W = (await import("../new-worker.js")).default, S = await import("../worker/bb-snapshot.js");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 600))); } };
const store = new Map(), start = Date.now() + 5 * 36e5, SB = 73700002, CB = 37700002, env = { CLOUDBET_API_KEY: "test", BRAIN_BUCKET: { get: async (k) => (store.has(k) ? { text: async () => store.get(k), json: async () => JSON.parse(store.get(k)) } : null), put: async (k, v) => { store.set(k, String(v)); }, delete: async (k) => { store.delete(k); }, list: async () => ({ objects: [], truncated: false }) } };
const sel = (o, params, price) => ({ outcome: o, params, price: price || 0, status: price ? "SELECTION_ENABLED" : "SELECTION_DISABLED" }), two = (l, a, b) => [sel("over", "total=" + l, a), sel("under", "total=" + l, b)];
let markets = {
  "basketball.totals": { submarkets: { "period=ft": { selections: two(160.5) }, "period=ft&relisted=1": { selections: [...two(161.5, 1.9, 1.9), ...two(164.5, 2.4, 1.55)] } } },
  "basketball.total_period_first_half": { submarkets: { "period=1h": { selections: two(81.5) } } },
  "basketball.2nd_half_total": { submarkets: { "period=2h": { selections: two(84.5, 1.9, 1.9) } } },
  "basketball.total_period_second_half": { submarkets: { "period=2h": { selections: two(85.5, 1.9, 1.9) } } },
  "basketball.handicap": { submarkets: { "period=ft": { selections: [sel("home", "handicap=-5.5", 1.9), sel("away", "handicap=-5.5", 1.9)] } } },
  "basketball.moneyline": { submarkets: { "period=ft": { selections: [sel("home", "", 1.6), sel("away", "", 2.3)] } } }
};
globalThis.fetch = async (u) => { u = String(u); if (u.includes("cloudbet.com/pub/v2/odds/events/" + CB)) return new Response(JSON.stringify({ id: CB, home: { name: "Home Town" }, away: { name: "Away City" }, cutoffTime: new Date(start).toISOString(), status: "TRADING", markets })); return new Response("{}", { status: 404 }); };
const row = (id, spec, a, b) => ({ id, desc: "x", specifier: spec, status: 0, favourite: 1, outcomes: [{ id: "12", desc: "Over", odds: a, isActive: 1 }, { id: "13", desc: "Under", odds: b, isActive: 1 }] });
const page = { bizCode: 10000, data: { totalNum: 1, tournaments: [{ id: "x", name: "y", events: [{ eventId: "sr:match:" + SB, homeTeamName: "Home Town", awayTeamName: "Away City", estimateStartTime: start, status: 0, sport: { category: { id: "c", name: "Russia", tournament: { id: "sr:tournament:1", name: "Super League" } } },
  markets: [row("225", "total=166.5", "1.9", "1.9"), row("68", "total=80.5", "1.9", "1.9"), row("90", "total=86.5", "1.9", "1.9")] }] }] } };
const put = async (ageMin) => { store.clear(); await S.bbsRefresh(env, { fetchPage: async () => ({ status: 200, text: JSON.stringify(page) }) }, Date.now() - ageMin * 6e4); store.set("srid/v1/cbmap.json", JSON.stringify({ map: { [CB]: { sb: "sr:match:" + SB, at: Date.now() } } })); };
const ev = async () => (await W.fetch(new Request("https://bb.local/sporty/event?id=sr:match:" + SB), env, { waitUntil() {} })).json(), of = (x, id) => (x.markets || []).filter((m) => String(m.id) === id);

await put(5); const a = await ev();
ok("suspended old total is replaced by Cloudbet's new active line, main from active pairs only", of(a, "225").length === 2 && of(a, "225").every((m) => m.suspended !== true && m.status === 0) && of(a, "225").filter((m) => m.cbMain).map((m) => m.specifier).join() === "total=161.5", of(a, "225"));
ok("regulation and overtime 2nd-half totals stay apart with their scopes", of(a, "90").length === 1 && of(a, "90")[0].specifier === "total=84.5" && of(a, "90")[0].scope === "reg" && of(a, "90ot").length === 1 && of(a, "90ot")[0].specifier === "total=85.5" && of(a, "90ot")[0].scope === "ot", [of(a, "90"), of(a, "90ot")]);
ok("suspended 1st-half total fills from SportyBet's fresh copy, tagged with provider, scope and age", of(a, "68").length === 1 && of(a, "68")[0].specifier === "total=80.5" && of(a, "68")[0].provider === "sportybet" && of(a, "68")[0].filledFrom === "sportybet-snapshot" && of(a, "68")[0].fillAgeMs >= 5 * 6e4 && of(a, "68")[0].suspended !== true, of(a, "68"));
ok("handicap outcomes carry SportyBet's ids, moneyline keeps 1 and 2", of(a, "223")[0].outcomes.map((o) => o.id).join() === "1714,1715" && of(a, "219")[0].outcomes.map((o) => o.id).join() === "1,2", [of(a, "223"), of(a, "219")]);

await put(100); const b = await ev();
ok("with no fresh fill the suspended market stays disabled: status 2, outcomes inactive, no odds, no main line", of(b, "68").length === 1 && of(b, "68")[0].status === 2 && of(b, "68")[0].suspended === true && of(b, "68")[0].cbMain === false && of(b, "68")[0].outcomes.every((o) => o.isActive === 0 && o.status === 2 && o.odds === null), of(b, "68"));

const keep = markets; markets = Object.assign({}, markets); delete markets["basketball.2nd_half_total"];
await put(5); const c = await ev();
ok("overtime 2nd-half total never fills regulation: SportyBet's regulation line fills instead", of(c, "90").length === 1 && of(c, "90")[0].specifier === "total=86.5" && of(c, "90")[0].provider === "sportybet" && of(c, "90")[0].scope === "reg" && of(c, "90ot").length === 1 && of(c, "90ot")[0].scope === "ot", [of(c, "90"), of(c, "90ot")]);
markets = keep;
console.log((fail ? "FAIL" : "PASS") + " Cloudbet suspended/scope: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
