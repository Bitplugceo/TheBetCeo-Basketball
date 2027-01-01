/* Design: the line history of the three bookmakers and the final scores. Test data only, shaped like the real replies; everything outside is faked. */
import http from "http"; import zlib from "zlib"; import fs from "fs"; import { spawn } from "child_process";
import * as L from "../worker/bb-line-history.js"; import * as F from "../tools/line-history-job.mjs";
let pass = 0, fail = 0; const J = JSON.stringify, ok = (name, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (x !== undefined ? " — " + (typeof x === "string" ? x : J(x)) : "")); } };
const M = 60e3, H = 60 * M, D = 24 * H, T0 = Date.UTC(2026, 11, 22, 12), day = (t) => new Date(t).toISOString().slice(0, 10);

/* ---- one SportyBet page */
const out = (id, desc, odds, p, on = 1) => ({ id, odds: String(odds), probability: String(p), voidProbability: "0E-10", isActive: on, desc });
const total = (id, line, o, u, p, fav = 0, status = 0, more = "") => ({ id, specifier: "total=" + line + more, status, favourite: fav, desc: "Over/Under", outcomes: [out("12", "Over " + line, o, p), out("13", "Under " + line, u, 1 - p)] });
const hcp = (line, h, a, p, fav = 0) => ({ id: "223", specifier: "hcp=" + line, status: 0, favourite: fav, desc: "Handicap", outcomes: [out("1714", "Home", h, p), out("1715", "Away", a, 1 - p)] });
const win = (h, a, p) => ({ id: "219", status: 0, favourite: 0, desc: "Winner", outcomes: [out("4", "Home", h, p), out("5", "Away", a, 1 - p)] });
const ladder = (id, mid, status = 0) => [-2, -1, 0, 1, 2].map((d) => total(id, mid + d, (1.9 + d * 0.08).toFixed(2), (1.9 - d * 0.08).toFixed(2), 0.5 - d * 0.023, d === 0 ? 1 : 0, status));
const sbGame = (n, start, h, a, markets, x = {}) => Object.assign({ eventId: "sr:match:" + n, estimateStartTime: start, status: 0, matchStatus: "Not start", homeTeamId: "sr:competitor:" + (n * 10 + 1), awayTeamId: "sr:competitor:" + (n * 10 + 2), homeTeamName: h, awayTeamName: a,
  sport: { category: { id: "c", name: "USA", tournament: { id: "sr:tournament:132", name: "NBA" } } }, fixtureVenue: { name: "Barclays Center" }, markets }, x);
const sbBody = (events) => ({ bizCode: 10000, data: { totalNum: events.length, tournaments: [{ id: "sr:tournament:132", name: "NBA", events }] } });
const nets = sbGame(501, T0 + 6 * H, "Brooklyn Nets", "Portland Trail Blazers", [win(2.1, 1.7, 0.45), ...ladder("225", 220.5), hcp(-3.5, 1.9, 1.9, 0.49, 1), hcp(-2.5, 1.75, 2.05, 0.53), total("236", 55.5, 1.85, 1.85, 0.5, 1, 0, "|quarternr=2"), total("227", 109.5, 1.9, 1.8, 0.48, 1), total("999", 1.5, 2, 2, 0.5)]);
const p1 = L.lhPackSporty(sbBody([nets, sbGame(502, T0 - M, "Started", "Game", ladder("225", 160.5)), sbGame(503, T0 + H, "Live", "Now", ladder("225", 160.5), { status: 1 }),
  sbGame(504, T0 + H, "Sim", "Ulated", ladder("225", 160.5), { sport: { category: { name: "Simulated Reality League", tournament: { id: "sr:tournament:9", name: "NBA SRL" } } } }), sbGame(505, T0 + H, "No", "Lines", [])]), 1, T0);
ok("SportyBet: only real games that have not started and have lines", p1.g.length === 1 && p1.g[0].i === 501, p1.g.map((g) => g.i));
const g1 = p1.g[0];
ok("SportyBet: names, team ids, league, country, venue and start", g1.h === "Brooklyn Nets" && g1.hi === 5011 && g1.ai === 5012 && g1.l === "NBA" && g1.li === 132 && g1.c === "USA" && g1.v === "Barclays Center" && g1.t === T0 + 6 * H, g1);
ok("SportyBet: every line with the bookmaker's own chance, its main line and both prices", J(g1.m["225"][2]) === J([220.5, 5000, 1, 190, 190]) && g1.m["225"].length === 5 && J(g1.m["225"][0]) === J([218.5, 5460, 0, 174, 206]), g1.m["225"]);
ok("SportyBet: winner, handicap from the home side, quarter number, unknown market dropped", J(g1.m["219"]) === J([[0, 4500, 0, 210, 170]]) && g1.m["223"][0][0] === -3.5 && J(Object.keys(g1.m).sort()) === J(["219", "223", "225", "227", "236.2"]), Object.keys(g1.m));
ok("a closed line, a switched-off side and a missing price are marked closed", [total("225", 1.5, 1.9, 1.9, 0.5, 0, 2), Object.assign(total("225", 1.5, 1.9, 1.9, 0.5), { outcomes: [out("12", "Over", 1.9, 0.5), out("13", "Under", 1.9, 0.5, 0)] }), total("225", 1.5, "", "", 0.5)].every((m) => L.lhRow(m)[2] & L.LH_CLOSED));
ok("a line that cannot be read is not guessed", L.lhRow(total("225", "", 1.9, 1.9, 0.5)) === null && L.lhRow({ id: "225", outcomes: [out("12", "Over", 1.9, 0.5), out("13", "Under", 1.9, 0.5)] }) === null && L.lhRow({ id: "225", specifier: "total=1.5", outcomes: [out("12", "Over", 1.9, 0.5)] }) === null);

/* ---- Bangbet and Superbet: what books.js keeps of one game */
const kept = (book, n, start, at, p, x = {}) => [Object.assign({ v: 1, book, id: String(n), at, start, home: "Brooklyn Nets", away: "Portland Trail Blazers", league: "NBA", p }, x), { hi: String(n * 10 + 1), ai: String(n * 10 + 2), t: "132" }];
const bbP = { "225|220.5": [1.8, 2], "225|221.5": [1.9, 1.9], "223|-3.5": [1.7, 2.1], "219|": [1.6, 2.3], "236:2|55.5": [1.85, 1.85], "68|110.5": [1.9, 1.9], "1193|60.5": [1.9, 1.9], "292|221.5": [3, 4, 3, 4], "756:1|28.5": [1.9, 1.9] };
const b1 = L.lhPackBook("bangbet", [kept("bangbet", 501, T0 + 6 * H, T0, bbP, { shut: { "90|108.5": T0 } }), kept("superbet", 502, T0 + 6 * H, T0, bbP), kept("bangbet", 503, T0 - M, T0, bbP), kept("bangbet", 504, T0 + H, T0, bbP, { league: "NBA SRL" }), kept("bangbet", 505, T0 + H, T0, {}), null], T0);
ok("Bangbet: one piece with its own games that have not started, under their real number", b1.src === "bb" && b1.at === T0 && b1.g.length === 1 && b1.g[0].i === 501 && b1.g[0].hi === 5011 && b1.g[0].li === 132 && b1.g[0].h === "Brooklyn Nets", b1.g.map((g) => g.i));
ok("Bangbet: every line with its chance and both prices, the quarter by its number, other markets left out", J(b1.g[0].m["225"]) === J([[220.5, 5263, 0, 180, 200], [221.5, 5000, 0, 190, 190]]) && J(b1.g[0].m["223"][0]) === J([-3.5, 5526, 0, 170, 210]) && J(b1.g[0].m["219"][0].slice(0, 2)) === J([0, 5897]) && J(Object.keys(b1.g[0].m).sort()) === J(["1193", "219", "223", "225", "236.2", "68", "756.1", "90"]), b1.g[0].m);
ok("Bangbet: a line it has closed is kept as closed, without a price", J(b1.g[0].m["90"]) === J([[108.5, null, L.LH_CLOSED]]), b1.g[0].m["90"]);
ok("Superbet's piece has its own mark", L.lhPackBook("superbet", [kept("superbet", 502, T0 + 6 * H, T0, bbP)], T0).src === "sp" && L.lhPackBook("superbet", null, T0).g.length === 0);

/* ---- the markets without a box of their own (owner, 31 Dec 2026: backtest every market): their prices are kept too, else nobody could ever say what they bring */
{ const P = { "225|220.5": [1.9, 1.9], "303:1|-1.5": [1.8, 2], "66|-3.5": [1.9, 1.9], "900961|45.5": [1.85, 1.95], "1174|226.5,-4.5": [3.1, 3.6, 3.3, 4.2], "1199|": [5, 1.2], "849|": [4, 4, 5, 6, 8, 12, 15] }, b = L.lhPackBook("bangbet", [kept("bangbet", 501, T0 + 6 * H, T0, P)], T0).g[0];
  ok("Bangbet: the new markets with two sides stand with the others", J(b.m["303.1"]) === J([[-1.5, 5263, 0, 180, 200]]) && J(b.m["66"]) === J([[-3.5, 5000, 0, 190, 190]]) && b.m["900961"].length === 1 && !b.m["1174"], b.m);
  ok("those with more sides have the price of every side", J(b.x) === J({ "1174|226.5,-4.5": [310, 360, 330, 420], "1199|": [500, 120], "849|": [400, 400, 500, 600, 800, 1200, 1500] }), b.x);
  const q = Object.assign(hcp(-1.5, 1.8, 2, 0.52, 1), { id: "303", specifier: "hcp=-1.5|quarternr=1" }), four = { id: "1174", specifier: "total=226.5|hcp=-4.5", status: 0, outcomes: [2035, 2036, 2037, 2038].map((i, n) => out(String(i), "x", 3 + n / 10, 0.25)) }, sb = (at, x4) => L.lhPackSporty(sbBody([sbGame(501, T0 + 6 * H, "Brooklyn Nets", "Portland Trail Blazers", [...ladder("225", 220.5), q, x4])]), 1, at);
  const one = sb(T0, four), two = sb(T0 + H, Object.assign({}, four, { outcomes: four.outcomes.map((o) => ({ ...o, odds: "3.5" })) })); ok("SportyBet: the same", J(one.g[0].m["303.1"]) === J([[-1.5, 5200, 1, 180, 200]]) && J(one.g[0].x) === J({ "1174|226.5,-4.5": [300, 310, 320, 330] }), one.g[0]);
  const st = F.newStore(); F.foldPiece(st, one); F.foldPiece(st, two); const g = Object.values(st.days.get(day(T0 + 6 * H)))[0].sb; ok("the day file holds the first and the last price of each", J(g.x) === J({ "1174|226.5,-4.5": { o: [T0, [300, 310, 320, 330]], c: [T0 + H, [350, 350, 350, 350]] } }) && g.m["303.1"].o[1][0][3] === 180, g);
  ok("a game written the other way round is turned, also in the parts of the game", J(F.turn({ "303.1": [[-1.5, 5200, 1, 180, 200]], 66: [[2.5, 5000, 0, 190, 180]], 900961: [[45.5, 5000, 0, 190, 180]] })) === J({ 66: [[-2.5, 5000, 0, 180, 190]], 900961: [[45.5, 5000, 0, 190, 180]], "303.1": [[1.5, 4800, 1, 200, 180]] })); }

/* ---- final scores */
const srGame = (id, t, h, a, x) => Object.assign({ _id: id, _dt: { uts: t / 1000 }, teams: { home: { name: h, mediumname: h, abbr: h.slice(0, 3), uid: id * 10 + 1 }, away: { name: a, mediumname: a, abbr: a.slice(0, 3), uid: id * 10 + 2 } } }, x);
const srFeed = (matches, tn = "NBA") => ({ doc: [{ data: { sport: { realcategories: [{ name: "USA", tournaments: [{ name: tn, _utid: 132, seasonid: 777, matches }] }] } } }] });
const done = (h, a, per, st = 100) => ({ status: { _id: st }, matchstatus: "result", result: { home: h, away: a, winner: h > a ? "home" : "away" }, periods: Object.fromEntries(per.map((x, i) => ["p" + (i + 1), { home: x[0], away: x[1] }])), neutralground: false });
const s1 = L.lhPackScores(srFeed([srGame(501, T0 + 6 * H, "Brooklyn Nets", "Portland Trail Blazers", done(112, 108, [[30, 25], [28, 27], [26, 30], [28, 26]])), srGame(510, T0 + 7 * H, "Later", "Tonight", { status: { _id: 0 }, result: { home: null, away: null } })]), day(T0 + 6 * H), T0 + 12 * H);
ok("scores: result, periods, season, team ids and neutral ground; a game without a score has none", J(s1.g[0].r) === "[112,108]" && J(s1.g[0].p) === J([[30, 25], [28, 27], [26, 30], [28, 26]]) && s1.g[0].si === 777 && s1.g[0].hi === 5011 && s1.g[0].ng === 0 && s1.g[1].r === undefined, s1.g);
ok("an answer that is not a day list gives no games", L.lhPackScores({ doc: [{ data: { message: "no" } }] }, "x", 1).g.length === 0 && L.lhPackScores(null, "x", 1).g.length === 0);

/* ---- the timer: one job per run, nothing twice, a failure is written down */
const bucket = () => { const m = new Map(); return { m, get: async (k) => (m.has(k) ? { text: async () => m.get(k), customMetadata: {} } : null), put: async (k, v) => { m.set(k, String(v)); }, delete: async (k) => { m.delete(k); }, list: async () => ({ objects: [], truncated: false }) }; };
const pieces = (B) => [...B.m.keys()].filter((k) => k.startsWith(L.LH_PREFIX + "raw/")).map((k) => k.slice((L.LH_PREFIX + "raw/").length)), stateOf = (B) => JSON.parse(B.m.get(L.LH_PREFIX + "state.json"));
{
  const B = bucket(), calls = []; let t = 0;
  const deps = (page) => ({ page, scores: async (d) => { calls.push([t, d]); return srFeed([srGame(501, T0, "A", "B", done(100, 90, []))]); } });
  for (let m = 0; m < 48 * 60; m += 5) { t = T0 + m * M; await L.lhTick({ BRAIN_BUCKET: B }, deps(m % 40 === 0 ? { body: sbBody([sbGame(501, t + 60 * H, "A", "B", ladder("225", 200.5))]), page: 1, at: t } : null), t); }
  const days = calls.map((c) => (Date.parse(c[1]) - Date.parse(day(c[0]))) / D), c = (k) => days.filter((x) => x === k).length;
  ok("the score lists are read every two hours; yesterday's games most often, today's and the day before too", calls.length === 24 && c(-1) === 12 && c(0) === 6 && c(-2) === 6, days);
  ok("every page of SportyBet that was read is saved", pieces(B).filter((k) => k.startsWith("sb-")).length === 72 && pieces(B).filter((k) => k.startsWith("sr-")).length === 24, pieces(B).length);
  const s0 = stateOf(B); ok("the state says how many reads worked, today and the day before", J(s0.sr.before) === J([day(T0 + D), 12, 12]) && s0.sr.day === day(T0 + 2 * D) && s0.sr.tries === s0.sr.oks && J(Object.keys(s0.last)) === J(["sr"]), s0);
  const done2 = await L.lhBooks({ BRAIN_BUCKET: B }, [kept("bangbet", 501, T0 + 6 * H, T0 + M, bbP), kept("superbet", 502, T0 + 6 * H, T0 + M, bbP)], T0 + M);
  ok("what the timer read at Bangbet and Superbet is saved as one piece each", J(done2) === J({ bb: 1, sp: 1 }) && JSON.parse(B.m.get(L.LH_PREFIX + "raw/bb-" + (T0 + M) + ".json")).g[0].i === 501 && pieces(B).includes("sp-" + (T0 + M) + ".json"), done2);
  const n = B.m.size; await L.lhBooks({ BRAIN_BUCKET: B }, [], T0 + 2 * M); ok("a run that read nothing there saves nothing", B.m.size === n && J(await L.lhBooks({}, [1], T0)) === "{}");
}
{
  const B = bucket(), env = { BRAIN_BUCKET: B }; B.m.set(L.LH_PREFIX + "state.json", J({ last: { "cb next": T0, sr: T0 - 3 * H }, cb: { tries: 9 }, sr: { okAt: T0 - 3 * H } }));
  let r = await L.lhTick(env, { scores: async () => { throw new Error("sr_http_403"); } }, T0);
  ok("a refused score list: nothing saved, the reason is kept, and the old bookmaker's notes are gone", !r.ok && r.why === "sr_http_403" && pieces(B).length === 0 && stateOf(B).sr.err === "sr_http_403" && stateOf(B).sr.okAt === T0 - 3 * H && !stateOf(B).cb && J(stateOf(B).last) === J({ sr: T0 }), stateOf(B));
  r = await L.lhTick(env, { scores: async () => null }, T0 + 2 * H); ok("no answer and an answer that is no list are failures", !r.ok && r.why === "no_answer" && (await L.lhTick(env, { scores: async () => ({ doc: [{ data: {} }] }) }, T0 + 4 * H)).why === "unexpected_answer" && stateOf(B).sr.oks === 0 && stateOf(B).sr.tries === 3, stateOf(B));
  let asked = 0; await Promise.race([L.lhTick(env, { scores: () => { asked++; return new Promise(() => {}); } }, T0 + 6 * H), new Promise((f) => setTimeout(f, 30))]); r = await L.lhTick(env, { scores: async () => { asked++; return null; } }, T0 + 6 * H + 5 * M);
  ok("a run that was cut off is not repeated at once and shows as a try without a success", asked === 1 && r.task === null && r.ok && stateOf(B).sr.tries === 4 && stateOf(B).sr.oks === 0, [asked, r]);
  ok("without storage nothing happens", (await L.lhTick({}, {}, T0)).why === "no_store");
  r = await L.lhTick(env, { page: { body: sbBody([]), page: 3, at: T0 + 42 * M } }, T0 + 6 * H + 10 * M);
  ok("a SportyBet page without a game is seen and not saved", !r.ok && r.page === 0 && !pieces(B).some((k) => k.startsWith("sb-")), r);
  const dead = { get: async () => { throw new Error("x"); }, put: async () => { asked = 99; } }; r = await L.lhTick({ BRAIN_BUCKET: dead }, { scores: async () => null }, T0 + 12 * H); ok("notes that can not be read: nothing is asked or written", r.why === "notes_not_read" && asked === 1);
}

/* ---- the real Worker's timer */
{
  const mod = await import("../new-worker.js"), W = mod.default, B = bucket(), dos = new Map(), realNow = Date.now, realFetch = globalThis.fetch, now = T0 + 12 * M, start = now + 5 * H, asked = [], extra = []; Date.now = () => now;
  const gate = new mod.SportyBetGate({ storage: { get: async (k) => dos.get(k), put: async (k, v) => { dos.set(k, v); }, delete: async (k) => dos.delete(k), list: async () => new Map(), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {} }, blockConcurrencyWhile: async (f) => f() }, {}); await gate.ready;
  const env = { BRAIN_BUCKET: B, SB_GATE: { idFromName: (n) => n, get: () => ({ fetch: (u, i) => gate.fetch(new Request(u, i)) }) } };
  globalThis.fetch = async (u, o) => { u = String(u);
    if (/bangbet/.test(u)) { extra.push([u, asked.length]); const g = { id: "sr:match:501", betradarId: "sr:match:501", scheduledTime: start, homeTeamName: "Brooklyn Nets", awayTeamName: "Portland Trail Blazers", tournamentName: "NBA", tournamentId: "sr:tournament:132" };
      return new Response(J(u.endsWith("/list") ? { data: { total: 1, data: [{ matchVoList: [g] }] } } : { data: Object.assign({ marketList: [{ id: 225, specifiers: "total=221.5", outcomes: [{ id: "12", odds: 1.9, active: true }, { id: "13", odds: 1.9, active: true }] }] }, g) }), { status: 200 }); }
    if (/superbet/.test(u)) { extra.push([u, asked.length]); return new Response("no", { status: 503 }); } asked.push(u);
    if (u.includes("sportybet.com")) return new Response(J(sbBody([sbGame(501, start, "Brooklyn Nets", "Portland Trail Blazers", ladder("225", 220.5))])), { status: 200 });
    if (u.includes("sport_matches")) return new Response(J(srFeed([srGame(501, start, "Brooklyn Nets", "Portland Trail Blazers", { status: { _id: 0 } })])), { status: 200 });
    throw new Error("unexpected " + u); };
  const run = async () => { const n = asked.length; await W.scheduled({}, env, { waitUntil() {} }); return asked.slice(n); };
  const a = await run(), sb = pieces(B).filter((k) => k.startsWith("sb-"));
  const sbPiece = sb.length && JSON.parse(B.m.get(L.LH_PREFIX + "raw/" + sb[0]));
  ok("timer: the page the snapshot read is recorded, beside the score list", a.length === 2 && a[0].includes("pcUpcomingEvents") && /sport_matches\/2\/\d{4}-\d\d-\d\d\/1$/.test(a[1]) && sb.length === 1 && sbPiece.g[0].m["225"].length === 5 && sbPiece.g[0].m["225"][2][1] === 5000, a);
  ok("timer: the snapshot itself is stored as before", JSON.parse(B.m.get("bb-sb-snapshot/v1/snap.json")).events.length === 1 && JSON.parse(B.m.get("bb-sb-snapshot/v1/meta.json")).lastCron.job === "snapshot" && !/probability/.test(B.m.get("bb-sb-snapshot/v1/snap.json")));
  const next = []; for (let i = 0; i < 4; i++) next.push(await run());
  const bb = pieces(B).filter((k) => k.startsWith("bb-")), piece = bb.length && JSON.parse(B.m.get(L.LH_PREFIX + "raw/" + bb[0]));
  ok("timer: then nothing until something is due again", J(next.map((x) => x.length)) === J([0, 0, 0, 0]), next);
  ok("timer: what Bangbet answered is in the line history", bb.length === 1 && piece.src === "bb" && J(piece.g[0].m["225"]) === J([[221.5, 5000, 0, 190, 190]]), [bb, piece]);
  ok("timer: Bangbet and Superbet are asked last, and one that does not answer is left alone after three tries", extra[0][1] === 2 && extra.filter((x) => x[0].includes("bangbet")).length === 2 && extra.filter((x) => x[0].includes("superbet")).length === 0, extra);
  Date.now = realNow; globalThis.fetch = realFetch; ok("timer: the real fetch is put back", globalThis.fetch === realFetch);
}

/* ---- folding */
ok("fair line: the point where the bookmaker sees 50%", F.fairLine([[219.5, 5139, 0], [220.5, 4908, 1], [221.5, 4679, 0]]) === 220.1 && F.fairLine([[-3.5, 4900, 0], [-2.5, 5300, 0]]) === -3.25 && F.fairLine([[200.5, 6000, 0], [201.5, 5800, 0]]) === null && F.fairLine([[200.5, 5000, 0]]) === 200.5 /* 50% on the line itself */ && F.fairLine([[200.5, 5100, 0]]) === null);
const tip = T0 + 6 * H;
const sbAt = (at, mid, x = {}) => L.lhPackSporty(sbBody([sbGame(501, x.start || tip, "Brooklyn Nets", "Portland Trail Blazers", [...ladder("225", mid, x.status || 0), hcp(-3.5, 1.9, 1.9, 0.5, 1), win(2.1, 1.7, 0.45)])]), 1, at);
const bbAt = (at, line, x = {}) => L.lhPackBook("bangbet", [kept("bangbet", 501, tip, at, x.shut ? {} : { ["225|" + line]: [1.9, 1.9], "223|-4.5": [1.8, 2], "219|": [1.7, 2.1], "227|110.5": [1.9, 1.9] }, Object.assign(x.shut ? { shut: { ["225|" + line]: at } } : {}, x.turned ? { home: "Portland Trail Blazers", away: "Brooklyn Nets" } : {}))], at);
const all = [sbAt(T0, 220.5), sbAt(T0 + H, 220.5), bbAt(T0 + H + M, 221.5), sbAt(T0 + 2 * H, 222.5), bbAt(tip - 20 * M, 223.5), sbAt(tip - 30 * M, 223.5), sbAt(tip - 10 * M, 223.5, { status: 2 }), s1];
const foldAll = (list) => { const st = F.newStore(); list.forEach((p) => F.foldPiece(st, p)); return st; };
const st1 = foldAll(all), dayKey = day(tip), games = st1.days.get(dayKey), g = games["501"];
ok("the bookmakers and the score end up in one game, by its number alone", J(Object.keys(games).sort()) === J(["501", "510"]) && g.sb && g.bb && !g.sp && g.h === "Brooklyn Nets" && J(g.r.r) === "[112,108]", Object.keys(games));
ok("first line, last open line and only the real moves", g.sb.m["225"].o[0] === T0 && g.sb.m["225"].o[1].length === 5 && g.sb.m["225"].c[0] === tip - 30 * M && J(g.sb.m["225"].mv.map((v) => [v[1], v[3], v[4]])) === J([[220.5, 220.5, 0], [222.5, 222.5, 0], [223.5, 223.5, 0], [223.5, 223.5, 1]]) && g.sb.m["223"].mv.length === 1 && g.sb.n === 5 && g.sb.last === tip - 10 * M, g.sb.m["225"].mv);
const times = (b) => { let x = 0; return J(b.s.map((d) => (x += d))); }, minutes = (...t) => J(t.map((x) => Math.round(x / M)));
ok("the time of every look is kept, also when no line moved", times(g.sb) === minutes(T0, T0 + H, T0 + 2 * H, tip - 30 * M, tip - 10 * M) && times(g.bb) === minutes(T0 + H + M, tip - 20 * M) && g.sb.s.length === g.sb.n, [g.sb.s, g.bb.s]);
{ const old = F.newStore(), file = JSON.parse(J({ games: foldAll([sbAt(T0, 220.5), sbAt(T0 + H, 220.5)]).days.get(dayKey) })); delete file.games["501"].sb.s; F.loadDay(old, dayKey, file); F.foldPiece(old, sbAt(T0 + 2 * H, 222.5));
  ok("a game saved before the times were kept goes on from its last look", times(old.days.get(dayKey)["501"].sb) === minutes(T0 + H, T0 + 2 * H), old.days.get(dayKey)["501"].sb.s); }
const c2 = foldAll(all.map((p) => (p.src === "bb" ? bbAt(p.at, p.g[0].m["225"][0][0], { turned: true }) : p))).days.get(dayKey)["501"], b2 = c2.bb;
ok("a bookmaker with the teams the other way round is turned: handicap, winner and team totals", c2.h === "Brooklyn Nets" && J(b2.m["223"].o[1]) === J([[4.5, 4737, 0, 200, 180]]) && b2.m["228"] && !b2.m["227"] && J(b2.m["219"].o[1]) === J([[0, 4474, 0, 210, 170]]) && J(b2.m["225"].o[1]) === J(g.bb.m["225"].o[1]), b2.m);
const shutThen = foldAll([bbAt(T0, 221.5), bbAt(T0 + H, 222.5), bbAt(T0 + 2 * H, 222.5, { shut: true })]).days.get(dayKey)["501"].bb;
ok("a market that Bangbet closes keeps its last open line, and the closing is a move", J(shutThen.m["225"].mv.map((v) => [v[1], v[4]])) === J([[221.5, 0], [222.5, 0], [222.5, 1]]) && shutThen.m["225"].c[1][0][0] === 222.5 && shutThen.last === T0 + H, shutThen.m["225"]);
const spOnly = L.lhPackBook("superbet", [kept("superbet", 501, tip + 9 * M, T0 + M, { "225|221.5": [1.9, 1.9] }, { league: "" })], T0 + M), sp1 = foldAll([sbAt(T0, 220.5), spOnly]).days.get(dayKey)["501"];
ok("Superbet stands under the same game and does not move its start or its league", sp1.sp && sp1.sp.n === 1 && sp1.t === tip && sp1.l === "NBA", sp1);
{ const f = F.newStore(); F.loadDay(f, dayKey, { games: { 501: { t: tip, h: "Brooklyn Nets", a: "Portland Trail Blazers", cb: { id: 9001, m: { 225: { mv: [] } } } }, cb77: { t: tip, h: "x", a: "y", cb: {} } } }); F.foldPiece(f, bbAt(T0, 221.5)); F.foldPiece(f, { v: 1, src: "cb", at: T0, g: [{ i: 5, t: tip, h: "x", a: "y", m: {} }] });
  const d = f.days.get(dayKey); ok("the lines saved from the bookmaker used before stay as they are, and nothing new is written under its mark", d["501"].cb.id === 9001 && d["501"].bb.n === 1 && !!d.cb77 && Object.keys(d).length === 2 && F.coverage(d, tip + 9 * H).of === 1, Object.keys(d)); }
const st2 = F.newStore(); for (const [d, gs] of st1.days) F.loadDay(st2, d, JSON.parse(J({ games: gs }))); const before = J([...st2.days]);
all.forEach((p) => F.foldPiece(st2, p));
ok("folding the same pieces twice changes nothing", J([...st2.days]) === before);
const st3 = foldAll([sbAt(T0, 220.5), sbAt(T0 + H, 220.5, { start: tip + 2 * D })]);
ok("a game moved to another day moves with its first line", !st3.days.get(dayKey)["501"] && st3.days.get(day(tip + 2 * D))["501"].sb.first === T0 && st3.changed.size === 2);
const cv = F.coverage(games, tip + 9 * H), late = F.coverage({ 1: { t: tip, sb: { first: tip - H, last: tip - 50 * M } }, 2: { t: tip, r: {} } }, tip + 9 * H);
ok("coverage: first line two hours before, last line in the last 45 minutes, score", cv.games === 1 && cv.sb.first === 100 && cv.sb.last === 100 && cv.bb.first === 100 && cv.bb.last === 100 && cv.sp.games === 0 && cv.score === 50 && cv.of === 2 /* one of the two finished games has no score yet */ && cv.both === 1 && late.games === 1 && late.of === 2 && late.sb.first === 0 && late.sb.last === 0 && late.score === 50 && F.coverage(games, tip + H).games === 0, [cv, late]);

/* ---- the whole job against a made-up storage */
{
  const files = new Map(all.map((p) => [L.LH_PREFIX + "raw/" + p.src + "-" + p.at + ".json", Buffer.from(J(p))])); files.set(L.LH_PREFIX + "raw/sb-" + (T0 + 7 * M) + ".json", Buffer.from("{broken")); files.set("learn/someone/b/1", Buffer.from("x")); files.set(L.LH_PREFIX + "state.json", Buffer.from(J({ sr: { okAt: Date.now() - 100 * M } }))); files.set("bb-books/v1/meta.json", Buffer.from(J({ bangbet: { okAt: Date.now() - 20 * M } })));
  const log = []; let busy = 1;
  const srv = http.createServer((q, s) => { const u = new URL(q.url, "http://x"), k = decodeURIComponent(u.pathname.split("/objects")[1] || "").slice(1), body = []; q.on("data", (c) => body.push(c)); q.on("end", () => {
    if (q.headers.authorization !== "Bearer tok") { s.writeHead(403); return s.end(); }
    if (busy && k.includes("/raw/bb-")) { busy--; s.writeHead(429); return s.end(); }
    log.push(q.method + " " + (k || "list")); if (q.method === "PUT") { files.set(k, Buffer.concat(body)); s.end("{}"); } else if (q.method === "DELETE") { files.delete(k); s.end("{}"); }
    else if (!k) { const keys = [...files.keys()].sort(), from = Number(u.searchParams.get("cursor") || 0); s.end(J({ result: keys.slice(from, from + 4).map((key) => ({ key })), result_info: from + 4 < keys.length ? { is_truncated: true, cursor: String(from + 4) } : { is_truncated: false } })); }
    else if (files.has(k)) s.end(files.get(k)); else { s.writeHead(404); s.end(); } }); });
  await new Promise((f) => srv.listen(0, "127.0.0.1", f));
  const job = (...args) => new Promise((f) => { const p = spawn(process.execPath, [new URL("../tools/line-history-job.mjs", import.meta.url).pathname, ...args], { env: Object.assign({}, process.env, { CF_TOKEN: "tok", CF_ACC: "acc", CF_API: "http://127.0.0.1:" + srv.address().port }) }); let o = ""; p.stdout.on("data", (x) => (o += x)); p.stderr.on("data", (x) => (o += x)); p.on("close", (code) => f({ code, o })); });
  const had = J([...files.keys()]), dry = await job();
  ok("without --write the job only reads", dry.code === 0 && J([...files.keys()]) === had && log.every((x) => x.startsWith("GET ")) && /Would store 1 day files/.test(dry.o), dry.o.slice(-500));
  const wet = await job("--write"), file = files.get(L.LH_PREFIX + "days/" + dayKey + ".json.gz"), saved = file && JSON.parse(zlib.gunzipSync(file)).games;
  ok("with --write the day file is stored, then the folded pieces go; a broken one and everything else stay", wet.code === 0 && saved && J(saved["501"].sb) === J(g.sb) && J(saved["501"].bb) === J(g.bb) && J([...files.keys()].filter((k) => k.includes("/raw/"))) === J([L.LH_PREFIX + "raw/sb-" + (T0 + 7 * M) + ".json"]) && files.has("learn/someone/b/1") && log.findIndex((x) => x.startsWith("DELETE")) > log.findIndex((x) => x.startsWith("PUT") && x.includes("/days/")), wet.o.slice(-600));
  ok("the report says what each source held", /SportyBet: 5 pieces, 1 games, 5 looks; full-game total open 4, without a price 0, closed 1\./.test(wet.o) && /Bangbet: 2 pieces, 1 games, 2 looks; full-game total open 2, without a price 0, closed 0\./.test(wet.o) && /Scores: 1 pieces, 2 games/.test(wet.o), wet.o);
  ok("the coverage is kept per day", J(JSON.parse(files.get(L.LH_PREFIX + "coverage.json")).days[dayKey] || null) === J(day(Date.now()) > dayKey ? { games: 1, of: 2, both: 1, sb: { games: 1, first: 100, last: 100, lastMin: 10 }, bb: { games: 1, first: 100, last: 100, lastMin: 20 }, sp: { games: 0, first: null, last: null, lastMin: null }, score: 50 } : null));
  files.delete(L.LH_PREFIX + "raw/sb-" + (T0 + 7 * M) + ".json"); const soon = await job("--write"), stateKey = L.LH_PREFIX + "state.json", state = (bb, sr) => { files.set(stateKey, Buffer.from(J({ sr: { okAt: sr ? Date.now() - sr * M : undefined } }))); files.set("bb-books/v1/meta.json", Buffer.from(J({ bangbet: { okAt: Date.now() - bb * M } }))); };
  ok("a second run right after the first finds nothing, and that is no alarm", soon.code === 0 && !/::error::/.test(soon.o), soon.o); state(400, 400); const none = await job("--write"); state(20, 100);
  ok("no pieces for hours makes the job fail, so it is seen", none.code === 1 && /The recorder is not working/.test(none.o), none.o);
  const again = (list) => list.forEach((p) => files.set(L.LH_PREFIX + "raw/" + p.src + "-" + p.at + ".json", Buffer.from(J(p))));
  again([bbAt(T0 + 3 * H, 221.5), s1]); const noSporty = await job("--write");
  ok("no SportyBet line is a warning, because SportyBet decides that", noSporty.code === 0 && /::warning::No SportyBet line/.test(noSporty.o) && !/::error::/.test(noSporty.o), noSporty.o);
  /* the score list comes only every two hours: an hour without one is normal, a recorder that stands still is not */
  again([sbAt(T0 + 3 * H + M, 220.5), bbAt(T0 + 3 * H + 2 * M, 221.5)]); const noScores = await job("--write"); ok("an hour without a score list is no alarm", noScores.code === 0 && !/::error::/.test(noScores.o), noScores.o);
  state(200, 100); again([sbAt(T0 + 3 * H + 3 * M, 220.5), s1]); const noCloud = await job("--write");
  ok("a Bangbet that does not answer for hours makes the job fail after everything else is stored", noCloud.code === 1 && /::error::A part of the recorder is not working: Bangbet last answered 200 min ago\./.test(noCloud.o) && ![...files.keys()].some((k) => k.includes("/raw/")), noCloud.o);
  state(20, 0); again([]); const still = await job("--write"); ok("so does a score list that never came, also when no piece waits", still.code === 1 && /a score list was last saved never/.test(still.o), still.o);
  srv.close();
}
{ /* how many games of SportyBet's list bring each of the newer markets */
  const now = 1.8e12, ev = (...ids) => ({ markets: ids.map((id) => ({ id })) }), file = { "meta.json": { lastAt: now, log: [{ at: now, page: 1, rows: 100, more: 7 }, { at: now, page: 2, rows: 50 }] }, "index.json": { gen: "b/", pages: 2, n: 3 }, "b/list-1.json": { events: [ev("225", "1174", "1174"), ev("225")] }, "b/list-2.json": { events: [ev("1174", "303")] } }, read = async (k) => JSON.stringify(file[k.replace("bb-sb-snapshot/v1/", "")]);
  const on = await F.sportyHealth(read, now); file["meta.json"].moreOffAt = now - 36e5; const off = await F.sportyHealth(read, now);
  ok("the report counts each newer market once per game, on every page", /newer markets: NOT asked, only the usual ones; .*\b303 1,.*\b1174 2,.*\b1178 0/.test(on[3]) && / 100 games \(7 with a newer market\) \|.* 50 games$/.test(on[2]), on); ok("and says when they are not asked", /NOT asked since 60 min ago/.test(off[3]), off[3]); }
console.log(`bb line history tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
