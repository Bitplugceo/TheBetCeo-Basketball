/* Design: the line history of both bookmakers and the final scores. Test data only, shaped like the real replies; everything outside is faked. */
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

/* ---- Cloudbet, through the Worker's own reader further down */
const cbM = (id, spec, a, b, x = {}) => Object.assign({ id, specifier: spec, status: 0, suspended: false, outcomes: [{ id: id === "219" || id === "223" ? "1" : "12", odds: a, isActive: 1 }, { id: id === "219" || id === "223" ? "2" : "13", odds: b, isActive: 1 }] }, x);
const cbGame = (n, start, h, a, markets) => ({ eventId: "sr:match:" + n, estimateStartTime: start, homeTeamName: h, awayTeamName: a, markets });
const cbTour = (events) => [{ id: "basketball-usa-nba", name: "NBA", category: { name: "USA" }, events }];
const c1 = L.lhPackCloudbet(cbTour([cbGame(9001, T0 + 6 * H, "Brooklyn Nets", "Portland Trail Blazers", [cbM("225", "total=221.5", 1.85, 1.95), cbM("225", "total=1", 1.9, 1.9, { derived: true })]), cbGame(9002, T0 - M, "In", "Play", [cbM("225", "total=150.5", 1.9, 1.9)])]), T0);
ok("Cloudbet: chance is the two prices without the margin; made-up lines and running games are left out", c1.g.length === 1 && J(c1.g[0].m["225"]) === J([[221.5, 5132, 0, 185, 195]]), c1.g);
ok("Cloudbet: its first listed line counts as its main line", L.lhRow(cbM("225", "total=221.5", 1.85, 1.95, { cbMain: true }))[2] === L.LH_MAIN);

/* ---- final scores */
const srGame = (id, t, h, a, x) => Object.assign({ _id: id, _dt: { uts: t / 1000 }, teams: { home: { name: h, mediumname: h, abbr: h.slice(0, 3), uid: id * 10 + 1 }, away: { name: a, mediumname: a, abbr: a.slice(0, 3), uid: id * 10 + 2 } } }, x);
const srFeed = (matches, tn = "NBA") => ({ doc: [{ data: { sport: { realcategories: [{ name: "USA", tournaments: [{ name: tn, _utid: 132, seasonid: 777, matches }] }] } } }] });
const done = (h, a, per, st = 100) => ({ status: { _id: st }, matchstatus: "result", result: { home: h, away: a, winner: h > a ? "home" : "away" }, periods: Object.fromEntries(per.map((x, i) => ["p" + (i + 1), { home: x[0], away: x[1] }])), neutralground: false });
const s1 = L.lhPackScores(srFeed([srGame(501, T0 + 6 * H, "Brooklyn Nets", "Portland Trail Blazers", done(112, 108, [[30, 25], [28, 27], [26, 30], [28, 26]])), srGame(510, T0 + 7 * H, "Later", "Tonight", { status: { _id: 0 }, result: { home: null, away: null } })]), day(T0 + 6 * H), T0 + 12 * H);
ok("scores: result, periods, season, team ids and neutral ground; a game without a score has none", J(s1.g[0].r) === "[112,108]" && s1.g[0].p.length === 4 && s1.g[0].si === 777 && s1.g[0].hi === 5011 && s1.g[0].ng === 0 && s1.g[1].r === undefined, s1.g);
ok("an answer that is not a day list gives no games", L.lhPackScores({ doc: [{ data: { message: "no" } }] }, "x", 1).g.length === 0 && L.lhPackScores(null, "x", 1).g.length === 0);

/* ---- the timer: one job per run, nothing twice, a failure is written down */
const bucket = () => { const m = new Map(); return { m, get: async (k) => (m.has(k) ? { text: async () => m.get(k), customMetadata: {} } : null), put: async (k, v) => { m.set(k, String(v)); }, delete: async (k) => { m.delete(k); }, list: async () => ({ objects: [], truncated: false }) }; };
const pieces = (B) => [...B.m.keys()].filter((k) => k.startsWith(L.LH_PREFIX + "raw/")).map((k) => k.slice((L.LH_PREFIX + "raw/").length)), stateOf = (B) => JSON.parse(B.m.get(L.LH_PREFIX + "state.json"));
{
  const B = bucket(), calls = [], deps = (page) => ({ page, cloudbet: async (d) => { calls.push("cb " + d); return { tournaments: cbTour([cbGame(9001, T0 + 60 * H, "A", "B", [cbM("225", "total=221.5", 1.85, 1.95)])]) }; }, scores: async (d) => { calls.push(d); return srFeed([srGame(501, T0, "A", "B", done(100, 90, []))]); } });
  const step = async (min, page) => (await L.lhTick({ BRAIN_BUCKET: B }, deps(page), T0 + min * M)).src;
  const page = { body: sbBody([sbGame(501, T0 + 60 * H, "A", "B", ladder("225", 200.5))]), page: 1, at: T0 };
  ok("a run with a SportyBet page saves that page and does nothing else", (await step(0, page)) === "sb" && calls.length === 0 && J(pieces(B)) === J(["sb-" + T0 + ".json"]), calls);
  const seq = []; for (let m = 5; m <= 260; m += 5) seq.push(m % 10 === 0 ? await step(m, Object.assign({}, page, { at: T0 + m * M })) : await step(m, null));
  const n = (s) => seq.filter((x) => x === s).length;
  const cbOf = (k, list = calls) => list.filter((x) => x === "cb " + day(T0 + k * D)).length;
  ok("free runs: today's Cloudbet games every 20 minutes, tomorrow's every 2 hours, the day after every 4, scores every 2, else nothing", n("sb") === 26 && cbOf(0) === 12 && cbOf(1) === 3 && cbOf(2) === 1 && n("sr") === 2 && n(null) === 8, [n("sb"), cbOf(0), cbOf(1), cbOf(2), n("sr"), n(null)]);
  const from = calls.length; for (let m = 605; m < 720; m += 10) await step(m, null); /* 22:05 to 23:55 */
  ok("before midnight tomorrow's games come as often as today's: they start next", cbOf(1, calls.slice(from)) >= 5 && cbOf(0, calls.slice(from)) >= 5, calls.slice(from));
  const night = calls.length; for (let m = 725; m < 1200; m += 10) await step(m, null); /* 00:05 to 07:55 */
  const early = calls.slice(night), max = (k) => Math.max(...early.map((x, i) => (x === "cb " + day(T0 + k * D) ? i : -1)).filter((i) => i >= 0).map((i, j, a) => (j ? i - a[j - 1] : 0)));
  ok("after midnight the day before is still read, for late games in America, and nothing is starved", cbOf(0, early) >= 18 && cbOf(1, early) >= 18 && cbOf(2, early) >= 2 && early.filter((x) => !x.startsWith("cb")).length >= 2 && max(0) <= 3 && max(1) <= 3, [cbOf(0, early), cbOf(1, early), cbOf(2, early), early.filter((x) => !x.startsWith("cb")).length, max(0), max(1)]);
  for (let m = 1205; m <= 725 + 24 * 60; m += 10) await step(m, null);
  const days = calls.filter((x) => !x.startsWith("cb")), c = (k) => days.filter((x) => x === day(T0 + k * D)).length;
  ok("yesterday's games are read most often, today's and the day before too", days.length >= 12 && c(-1) + c(0) + c(1) + c(-2) === days.length && c(0) > c(1), days);
  const s0 = stateOf(B); ok("the state says how many reads worked, today and the day before", s0.cb.before[0] === day(T0 + D) && s0.cb.before[1] > 90 && s0.cb.before[1] === s0.cb.before[2] && s0.cb.day === day(T0 + 2 * D) && s0.cb.tries === 1 && s0.cb.oks === 1 && Object.keys(s0.last).length === 5, s0);
}
{
  const B = bucket(), env = { BRAIN_BUCKET: B }; let r = await L.lhTick(env, { cloudbet: async () => ({ error: "cloudbet_http_403" }) }, T0);
  ok("Cloudbet refuses: nothing saved, the reason is kept", !r.ok && r.why === "cloudbet_http_403" && pieces(B).length === 0 && stateOf(B).cb.err === "cloudbet_http_403" && !stateOf(B).cb.okAt, r);
  const asked = [], run = (min, cloudbet) => L.lhTick(env, { cloudbet: async (d) => { asked.push(d); return cloudbet(d); }, scores: async () => { throw new Error("sr_http_403"); } }, T0 + min * M);
  const none = () => ({ tournaments: cbTour([]) });
  r = await run(1, none);
  ok("a day without games is an answer, not a failure, and saves nothing", r.ok && r.n === 0 && pieces(B).length === 0 && stateOf(B).cb.oks === 1 && stateOf(B).cb.tries === 2, r);
  r = await run(2, none); ok("the scores' reason for a failure is kept too", r.src === "sr" && r.why === "sr_http_403" && stateOf(B).sr.err === "sr_http_403" && stateOf(B).sr.oks === 0, r);
  await run(3, none); await Promise.race([run(20, () => new Promise(() => {})), new Promise((f) => setTimeout(f, 30))]); r = await run(25, none);
  ok("a run that was cut off is not repeated at once and shows as a try without a success", J(asked) === J([day(T0 + D), day(T0 + 2 * D), day(T0)]) && r.src === null && stateOf(B).cb.tries === 4 && stateOf(B).cb.oks === 2, [asked, r, stateOf(B)]);
  r = await run(40, () => ({ tournaments: cbTour([cbGame(1, T0 + 9 * H, "A", "B", [cbM("225", "total=200.5", 1.9, 1.9)])]), ageMs: 3 * M }));
  ok("a copy a few minutes old is saved with the time it was read", r.ok && J(pieces(B)) === J(["cb-" + (T0 + 37 * M) + ".json"]) && stateOf(B).cb.n === 1, pieces(B));
  ok("without storage nothing happens", (await L.lhTick({}, {}, T0)).why === "no_store");
}

/* ---- the real Worker's timer */
{
  const mod = await import("../new-worker.js"), W = mod.default, B = bucket(), dos = new Map(), now = Date.now(), start = now + 5 * H, asked = [];
  const gate = new mod.SportyBetGate({ storage: { get: async (k) => dos.get(k), put: async (k, v) => { dos.set(k, v); }, delete: async (k) => dos.delete(k), list: async () => new Map(), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {} }, blockConcurrencyWhile: async (f) => f() }, {}); await gate.ready;
  const env = { BRAIN_BUCKET: B, CLOUDBET_API_KEY: "test", SB_GATE: { idFromName: (n) => n, get: () => ({ fetch: (u, i) => gate.fetch(new Request(u, i)) }) } };
  const sel = (line, o, price) => ({ outcome: o, params: "total=" + line, price, status: "SELECTION_ENABLED" });
  const cbRaw = { id: 9001, home: { name: "Brooklyn Nets" }, away: { name: "Portland Trail Blazers" }, status: "TRADING", startTime: new Date(start).toISOString(), markets: { "basketball.totals": { submarkets: { "period=ft": { selections: [sel("221.5", "over", 1.85), sel("221.5", "under", 1.95)] } } } } };
  globalThis.fetch = async (u) => { u = String(u); asked.push(u);
    if (u.includes("sportybet.com")) return new Response(J(sbBody([sbGame(501, start, "Brooklyn Nets", "Portland Trail Blazers", ladder("225", 220.5))])), { status: 200 });
    if (u.includes("cloudbet.com")) return new Response(J({ competitions: u.includes(day(start)) ? [{ key: "basketball-usa-nba", name: "NBA", events: [cbRaw] }] : [] }), { status: 200 });
    if (u.includes("sport_matches")) return new Response(J(srFeed([srGame(501, start, "Brooklyn Nets", "Portland Trail Blazers", { status: { _id: 0 } })])), { status: 200 });
    throw new Error("unexpected " + u); };
  const run = async () => { const n = asked.length; await W.scheduled({}, env, { waitUntil() {} }); return asked.slice(n); };
  const a = await run(), sb = pieces(B).filter((k) => k.startsWith("sb-"));
  const sbPiece = sb.length && JSON.parse(B.m.get(L.LH_PREFIX + "raw/" + sb[0]));
  ok("timer: the page the snapshot read is recorded, with one request in all", a.length === 1 && a[0].includes("pcUpcomingEvents") && sb.length === 1 && sbPiece.g[0].m["225"].length === 5 && sbPiece.g[0].m["225"][2][1] === 5000, a);
  ok("timer: the snapshot itself is stored as before", JSON.parse(B.m.get("bb-sb-snapshot/v1/snap.json")).events.length === 1 && JSON.parse(B.m.get("bb-sb-snapshot/v1/meta.json")).lastCron.job === "snapshot" && !/probability/.test(B.m.get("bb-sb-snapshot/v1/snap.json")));
  /* until 08:00 UTC yesterday's games are read as well */
  const days = new Date().getUTCHours() < 8 ? 4 : 3, next = []; for (let i = 0; i < days + 2; i++) next.push(await run());
  const cb = pieces(B).filter((k) => k.startsWith("cb-")), cbPiece = cb.length && JSON.parse(B.m.get(L.LH_PREFIX + "raw/" + cb[0]));
  ok("timer: free runs make one request each: every day of Cloudbet and the scores, then nothing", next.slice(0, days + 1).every((x) => x.length === 1) && next[days + 1].length === 0 && next.flat().filter((u) => /cloudbet\.com.*fixtures\?sport=basketball&date=\d{4}-\d\d-\d\d$/.test(u)).length === days && next.flat().filter((u) => /sport_matches\/2\/\d{4}-\d\d-\d\d\/1$/.test(u)).length === 1, next);
  ok("timer: Cloudbet's lines go through the Worker's own reader", cb.length === 1 && cbPiece.g[0].h === "Brooklyn Nets" && J(cbPiece.g[0].m) === J({ 225: [[221.5, 5132, 1, 185, 195]] }) && pieces(B).filter((k) => k.startsWith("sr-")).length === 1, cbPiece);
}

/* ---- folding */
ok("fair line: the point where the bookmaker sees 50%", F.fairLine([[219.5, 5139, 0], [220.5, 4908, 1], [221.5, 4679, 0]]) === 220.1 && F.fairLine([[-3.5, 4900, 0], [-2.5, 5300, 0]]) === -3.25 && F.fairLine([[200.5, 6000, 0], [201.5, 5800, 0]]) === null && F.fairLine([[200.5, 5000, 0]]) === null);
const find = F.workerMatcher(fs.readFileSync(new URL("../new-worker.js", import.meta.url), "utf8")), tip = T0 + 6 * H;
const sbAt = (at, mid, x = {}) => L.lhPackSporty(sbBody([sbGame(501, x.start || tip, "Brooklyn Nets", "Portland Trail Blazers", [...ladder("225", mid, x.status || 0), hcp(-3.5, 1.9, 1.9, 0.5, 1), win(2.1, 1.7, 0.45)])]), 1, at);
const cbAt = (at, line, turned) => L.lhPackCloudbet(cbTour([cbGame(9001, tip + 5 * M, turned ? "Portland Trail Blazers" : "Brooklyn Nets", turned ? "Brooklyn Nets" : "Portland Trail Blazers", [cbM("225", "total=" + line, 1.9, 1.9), cbM("223", "hcp=" + (turned ? 4.5 : -4.5), 1.8, 2), cbM("227", "total=110.5", 1.9, 1.9), cbM("219", "", 1.7, 2.1)])]), at);
const all = [sbAt(T0, 220.5), sbAt(T0 + H, 220.5), cbAt(T0 + H + M, 221.5), sbAt(T0 + 2 * H, 222.5), cbAt(tip - 20 * M, 223.5), sbAt(tip - 30 * M, 223.5), sbAt(tip - 10 * M, 223.5, { status: 2 }), s1];
const foldAll = (list) => { const st = F.newStore(); list.forEach((p) => F.foldPiece(st, p)); st.j = F.joinCloudbet(st, find); return st; };
const st1 = foldAll(all), dayKey = day(tip), games = st1.days.get(dayKey), g = games["501"];
ok("both bookmakers and the score end up in one game", J(Object.keys(games).sort()) === J(["501", "510"]) && st1.j.joined === 1 && g.sb && g.cb && g.cb.id === 9001 && J(g.r.r) === "[112,108]", [Object.keys(games), st1.j]);
ok("first line, last open line and only the real moves", g.sb.m["225"].o[0] === T0 && g.sb.m["225"].o[1].length === 5 && g.sb.m["225"].c[0] === tip - 30 * M && J(g.sb.m["225"].mv.map((v) => [v[1], v[3], v[4]])) === J([[220.5, 220.5, 0], [222.5, 222.5, 0], [223.5, 223.5, 0], [223.5, 223.5, 1]]) && g.sb.m["223"].mv.length === 1 && g.sb.n === 5 && g.sb.last === tip - 10 * M, g.sb.m["225"].mv);
const c2 = foldAll(all.map((p) => (p.src === "cb" ? cbAt(p.at, p.g[0].m["225"][0][0], true) : p))).days.get(dayKey)["501"].cb;
ok("a bookmaker with the teams the other way round is turned: handicap, winner and team totals", c2.rev === 1 && J(c2.m["223"].o[1]) === J([[-4.5, 4737, 0, 200, 180]]) && c2.m["228"] && !c2.m["227"] && J(c2.m["219"].o[1]) === J([[0, 4474, 0, 210, 170]]) && J(c2.m["225"].o[1]) === J(g.cb.m["225"].o[1]) && c2.m["223"].mv[0][1] === -4.5 && c2.m["223"].mv[0][2] === 4737, c2.m);
const st2 = F.newStore(); for (const [d, gs] of st1.days) F.loadDay(st2, d, JSON.parse(J({ games: gs }))); const before = J([...st2.days]);
all.forEach((p) => F.foldPiece(st2, p)); F.joinCloudbet(st2, find);
ok("folding the same pieces twice changes nothing", J([...st2.days]) === before && !st2.at.has("cb9001"));
F.foldPiece(st2, cbAt(tip - 5 * M, 224.5)); const g2 = st2.days.get(dayKey)["501"];
ok("a later Cloudbet piece finds the joined game again and keeps the game's own start", g2.cb.m["225"].c[1][0][0] === 224.5 && g2.t === tip && !st2.at.has("cb9001"));
const st3 = foldAll([sbAt(T0, 220.5), sbAt(T0 + H, 220.5, { start: tip + 2 * D })]);
ok("a game moved to another day moves with its first line", !st3.days.get(dayKey)["501"] && st3.days.get(day(tip + 2 * D))["501"].sb.first === T0 && st3.changed.size === 2);
const other = foldAll([cbAt(T0, 221.5), L.lhPackScores(srFeed([srGame(601, tip, "Boston Celtics", "Miami Heat", done(100, 90, []))]), dayKey, tip + 6 * H)]);
ok("a game that is not the same is never joined", other.j.joined === 0 && other.j.open === 1 && !other.days.get(dayKey)["601"].cb);
const cv = F.coverage(games, tip + 9 * H), late = F.coverage({ x: { t: tip, sb: { first: tip - H, last: tip - 50 * M } }, y: { t: tip, r: {} } }, tip + 9 * H);
ok("coverage: first line two hours before, last line in the last 45 minutes, score", cv.games === 1 && cv.sb.first === 100 && cv.sb.last === 100 && cv.cb.last === 100 && cv.score === 100 && cv.both === 1 && late.games === 1 && late.sb.first === 0 && late.sb.last === 0 && late.score === 0 && F.coverage(games, tip + H).games === 0, [cv, late]);

/* ---- the whole job against a made-up storage */
{
  const files = new Map(all.map((p) => [L.LH_PREFIX + "raw/" + p.src + "-" + p.at + ".json", Buffer.from(J(p))])); files.set(L.LH_PREFIX + "raw/sb-" + (T0 + 7 * M) + ".json", Buffer.from("{broken")); files.set("learn/someone/b/1", Buffer.from("x")); files.set(L.LH_PREFIX + "state.json", Buffer.from('{"cb":{"tries":3,"oks":2}}'));
  const log = []; let busy = 1;
  const srv = http.createServer((q, s) => { const u = new URL(q.url, "http://x"), k = decodeURIComponent(u.pathname.split("/objects")[1] || "").slice(1), body = []; q.on("data", (c) => body.push(c)); q.on("end", () => {
    if (q.headers.authorization !== "Bearer tok") { s.writeHead(403); return s.end(); }
    if (busy && k.includes("/raw/cb-")) { busy--; s.writeHead(429); return s.end(); }
    log.push(q.method + " " + (k || "list")); if (q.method === "PUT") { files.set(k, Buffer.concat(body)); s.end("{}"); } else if (q.method === "DELETE") { files.delete(k); s.end("{}"); }
    else if (!k) { const keys = [...files.keys()].sort(), from = Number(u.searchParams.get("cursor") || 0); s.end(J({ result: keys.slice(from, from + 4).map((key) => ({ key })), result_info: from + 4 < keys.length ? { is_truncated: true, cursor: String(from + 4) } : { is_truncated: false } })); }
    else if (files.has(k)) s.end(files.get(k)); else { s.writeHead(404); s.end(); } }); });
  await new Promise((f) => srv.listen(0, "127.0.0.1", f));
  const job = (...args) => new Promise((f) => { const p = spawn(process.execPath, [new URL("../tools/line-history-job.mjs", import.meta.url).pathname, ...args], { env: Object.assign({}, process.env, { CF_TOKEN: "tok", CF_ACC: "acc", CF_API: "http://127.0.0.1:" + srv.address().port }) }); let o = ""; p.stdout.on("data", (x) => (o += x)); p.stderr.on("data", (x) => (o += x)); p.on("close", (code) => f({ code, o })); });
  const had = J([...files.keys()]), dry = await job();
  ok("without --write the job only reads", dry.code === 0 && J([...files.keys()]) === had && log.every((x) => x.startsWith("GET ")) && /Would store 1 day files/.test(dry.o), dry.o.slice(-500));
  const wet = await job("--write"), file = files.get(L.LH_PREFIX + "days/" + dayKey + ".json.gz"), saved = file && JSON.parse(zlib.gunzipSync(file)).games;
  ok("with --write the day file is stored, then the folded pieces go; a broken one and everything else stay", wet.code === 0 && saved && J(saved["501"].sb) === J(g.sb) && J(saved["501"].cb) === J(g.cb) && J([...files.keys()].filter((k) => k.includes("/raw/"))) === J([L.LH_PREFIX + "raw/sb-" + (T0 + 7 * M) + ".json"]) && files.has("learn/someone/b/1") && log.findIndex((x) => x.startsWith("DELETE")) > log.findIndex((x) => x.startsWith("PUT") && x.includes("/days/")), wet.o.slice(-600));
  ok("the coverage is kept per day", J(JSON.parse(files.get(L.LH_PREFIX + "coverage.json")).days[dayKey] || null) === J(day(Date.now()) > dayKey ? F.coverage(g && games, Date.now()) : null));
  files.delete(L.LH_PREFIX + "raw/sb-" + (T0 + 7 * M) + ".json"); const none = await job("--write");
  ok("no pieces at all makes the job fail, so it is seen", none.code === 1 && /recorder is not working/.test(none.o), none.o);
  srv.close();
}
console.log(`bb line history tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
