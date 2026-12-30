/* 27 Dec 2026: the Cloudbet fix round was reversed by the owner the same night (lines blanked live); this test stands as it stood before that round. Locked notes 1383-1394 and 1404-1405. */
/* LOCKED #106: how often Cloudbet is asked, the owner's choice. */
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

/* ---- Cloudbet: five real games of 22 Dec 2026, shortened to their lines, against the Worker's own reader */
const realCb = JSON.parse(fs.readFileSync(new URL("./data/cloudbet-lines.json", import.meta.url), "utf8")), src = fs.readFileSync(new URL("../new-worker.js", import.meta.url), "utf8");
const own = (() => { const f = (n) => { const a = src.indexOf("function " + n + "("), b = src.indexOf("\n}\n", a); if (a < 0 || b < 0) throw new Error("not found: " + n); return src.slice(a, b + 3); }, map = /var CB_MARKET_MAP = \{[\s\S]*?\n\};/.exec(src)[0];
  return new Function("const __name = () => {};\n" + map + ["cbParseKv", "cbNum", "cbLineNum", "cbOutcome", "cbResolveTeamSide", "cbMapMarkets"].map(f).join("\n") + "\nreturn cbMapMarkets;")(); })();
const AT = Date.UTC(2026, 11, 22, 2, 57), realGames = realCb.competitions.flatMap((c) => c.events), packed = L.lhPackCloudbet(realCb, AT);
const ownRows = (e) => own(e).map((m) => { const q = /quarternr=(\d)/.exec(m.specifier), line = /(?:total|hcp)=(.*)$/.exec(m.specifier); return [m.id === "236" ? "236." + q[1] : m.id, line ? Number(line[1]) : 0, m.cbMain ? 1 : 0, ...(m.suspended ? [] : m.outcomes.map((o) => Math.round(o.odds * 100)))]; }).map(J).sort();
const myRows = (g) => Object.keys(g.m).flatMap((k) => { return g.m[k].map((r) => [k.replace("ot", ""), r[0], r[2] & L.LH_MAIN ? 1 : 0, ...(r[2] & (L.LH_CLOSED | L.LH_NO_PRICE) ? [] : r.slice(3))]); }).map(J).sort();
ok("Cloudbet, real games: the same markets, lines, main line and prices as the Worker's own reader", packed.g.length === 5 && packed.g.every((g, i) => J(myRows(g)) === J(ownRows(realGames[i]))) && packed.g.reduce((n, g) => n + Object.keys(g.m).length, 0) >= 36, packed.g.map((g, i) => [g.h, myRows(g).filter((x) => !ownRows(realGames[i]).includes(x)).slice(0, 3), ownRows(realGames[i]).filter((x) => !myRows(g).includes(x)).slice(0, 3)]));
/* and the chance of every open line, which the Worker's own reader leaves out: worked out from its two prices, within 0.1 percent */
const ownChance = (e) => own(e).map((m) => { const q = /quarternr=(\d)/.exec(m.specifier), line = /(?:total|hcp)=(.*)$/.exec(m.specifier), odds = m.suspended ? [] : m.outcomes.map((o) => o.odds); return [m.id === "236" ? "236." + q[1] : m.id, line ? Number(line[1]) : 0, odds.length === 2 ? Math.round(1e4 * odds[1] / (odds[0] + odds[1])) : null, m.cbMain ? 1 : 0, ...odds.map((o) => Math.round(o * 100))]; });
const rowsMatch = (a, b) => { const key = (r) => J([r[0], r[1], r[3], ...r.slice(4)]), A = [...a].sort((x, y) => (key(x) < key(y) ? -1 : 1)), B = [...b].sort((x, y) => (key(x) < key(y) ? -1 : 1)); return A.length === B.length && A.every((r, i) => key(r) === key(B[i]) && (r[2] === null && B[i][2] === null || r[2] !== null && B[i][2] !== null && Math.abs(r[2] - B[i][2]) <= 10)); };
const myChance = (g) => Object.keys(g.m).flatMap((k) => { return g.m[k].map((r) => [k.replace("ot", ""), r[0], r[1], r[2] & L.LH_MAIN ? 1 : 0, ...(r[2] & (L.LH_CLOSED | L.LH_NO_PRICE) ? [] : r.slice(3))]); });
ok("Cloudbet, real games: the same markets, lines, chances, main line and prices as the Worker's own reader", packed.g.length === 5 && packed.g.every((g, i) => rowsMatch(myChance(g), ownChance(realGames[i]))) && packed.g.reduce((n, g) => n + Object.keys(g.m).length, 0) >= 36, packed.g.map((g, i) => [g.h, myChance(g).length, ownChance(realGames[i]).length]));
const vichy = packed.g.find((g) => /Vichy/.test(g.h)), lakers = packed.g.find((g) => /Lakers/.test(g.h));
ok("Cloudbet: full names, league and start", lakers.h === "Los Angeles Lakers" && lakers.a === "Indiana Pacers" && lakers.l === "NBA" && lakers.li === "basketball-usa-nba" && lakers.t === Date.UTC(2026, 11, 22, 3) && lakers.i === 37814219, lakers);
ok("Cloudbet: an open line has its own chance and both prices, a line without a price is kept without a chance", vichy.m["225"][0].length === 5 && vichy.m["225"][0][1] > 4000 && vichy.m["225"][0][2] === L.LH_MAIN && J(lakers.m["223"][0]) === J([-10, null, L.LH_MAIN | L.LH_NO_PRICE]) && lakers.m["69"][0][0] === 59.5 && lakers.m["70"][0][0] === 53.5, [vichy.m["225"], lakers.m["223"][0]]);
ok("Cloudbet: the second half with and without overtime are two markets", packed.g.some((g) => g.m["90"] && g.m["90ot"] && g.m["90"][0][0] === 84.5 && g.m["90ot"][0][0] === 85.5));
ok("Cloudbet: started games, broken games and unknown markets are left out", L.lhPackCloudbet(realCb, Date.UTC(2026, 11, 22, 3)).g.length === 4 && [null, {}, { competitions: [null, { events: null }, { key: "x", name: "NBA SRL", events: realGames }, { name: "NBA", events: [{ id: 1 }, Object.assign({}, realGames[0], { away: null }), Object.assign({}, realGames[0], { markets: { "basketball.odd_even": realGames[0].markets["basketball.totals"] } }), Object.assign({}, realGames[0], { markets: {} })] }] }].every((x) => L.lhPackCloudbet(x, AT).g.length === 0));
/* made-up Cloudbet games in the same shape */
const cbSel = (o, params, price, p) => ({ outcome: o, params, price, probability: p, status: price ? "SELECTION_ENABLED" : "SELECTION_DISABLED" });
const cbTwo = (names, params, a, b) => { const p = a ? b / (a + b) : 0; return names.map((n, i) => cbSel(n, params, i ? b : a, i ? (a ? 1 - p : 0) : p)); }, OU = ["over", "under"], HA = ["home", "away"];
const cbGame = (n, start, h, a, m) => ({ id: n, type: "EVENT_TYPE_EVENT", status: "TRADING", cutoffTime: new Date(start).toISOString(), home: { name: h }, away: { name: a }, markets: Object.fromEntries(Object.entries(m).map(([k, subs]) => ["basketball." + k, { submarkets: subs }])) });
const cbAnswer = (events) => ({ competitions: [{ name: "NBA", key: "basketball-usa-nba", events }] }), FT = "period=ot&period=ft";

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
const someLines = { text: J(cbAnswer([cbGame(9001, T0 + 60 * H, "A", "B", { totals: { [FT]: { selections: cbTwo(OU, "total=221.5", 1.85, 1.95) } } })])) };
{
  const B = bucket(), calls = []; let t = 0;
  const deps = (page) => ({ page, cloudbet: async (path) => { calls.push([t, path]); return someLines; }, scores: async (d) => { calls.push([t, "sr " + d]); return srFeed([srGame(501, T0, "A", "B", done(100, 90, []))]); } });
  const step = (min, page) => { t = T0 + min * M; return L.lhRound({ BRAIN_BUCKET: B }, deps(page), t); };
  for (let m = 0; m < 48 * 60; m += 5) await step(m, m % 40 === 0 ? { body: sbBody([sbGame(501, T0 + m * M + 60 * H, "A", "B", ladder("225", 200.5))]), page: 1, at: T0 + m * M } : null);
  const q = (p, k) => Number(new RegExp("[?&]" + k + "=(\\d+)").exec(p)[1]) * 1000, win = (c) => [(q(c[1], "from") - c[0]) / H, (q(c[1], "to") - c[0]) / H, /2nd_half/.test(c[1]) ? "half" : "main"].join(" "), cbs = calls.filter((c) => c[1].startsWith("/events?")), day2 = (c) => c[0] >= T0 + D, count = (w) => cbs.filter((c) => day2(c) && win(c) === w).length;
  ok("the timer: how often each part of the next days is read in 24 hours", J(["0 3 main", "0 3 half", "3 10 main", "10 20 main", "20 30 main", "30 78 main", "3 78 half"].map(count)) === J([288, 48, 96, 24, 24, 24, 8]) && calls.filter((c) => day2(c) && c[1].startsWith("sr ")).length === 12, [...new Set(cbs.map(win))].map((w) => [w, count(w)]));
  ok("the timer: at most two reads per run, never the same one twice, and a SportyBet page is saved beside it", calls.every((c, i) => i < 2 || calls[i - 2][0] !== c[0]) && new Set(calls.map(J)).size === calls.length && pieces(B).filter((k) => k.startsWith("sb-")).length === 72 && pieces(B).filter((k) => k.startsWith("cb-")).length === cbs.length, [calls.length, pieces(B).length]);
  const min = (w) => J([...new Set(cbs.filter((c) => day2(c) && win(c) === w).map((c) => new Date(c[0]).getUTCMinutes()))].sort((a, b) => a - b));
  ok("the timer: the next games are read at every run (owner's order of 30 December 2026)", min("0 3 main") === "[0,5,10,15,20,25,30,35,40,45,50,55]" && min("0 3 half") === "[20,50]", [min("0 3 main"), min("0 3 half")]);
  /* every start in the second day has a full-game look within 5 minutes and one more than 2 hours before */
  let worst = 0, early = 1e9; for (let g = T0 + D + 6 * H; g < T0 + 2 * D; g += 5 * M) { const seen = cbs.filter((c) => c[0] < g && q(c[1], "from") <= g && q(c[1], "to") >= g && /half$/.test(win(c)) === false).map((c) => g - c[0]); worst = Math.max(worst, Math.min(...seen)); early = Math.min(early, Math.max(...seen)); }
  ok("the timer: whenever a game starts, its last look is at most 5 minutes old and its first at least 12 hours", worst <= 5 * M && early >= 12 * H, [worst / M, early / H]);
  ok("the timer: at most 7 markets in one read, as Cloudbet allows", cbs.every((c) => (c[1].match(/&markets=/g) || []).length <= 7 && c[1].startsWith("/events?sport=basketball&from=")));
  const days = calls.filter((c) => c[1].startsWith("sr ")).map((c) => [(Date.parse(c[1].slice(3)) - Date.parse(day(c[0]))) / D]).flat(), c = (k) => days.filter((x) => x === k).length;
  ok("yesterday's games are read most often, today's and the day before too", days.length === 24 && c(-1) === 12 && c(0) === 6 && c(-2) === 6, days);
  const s0 = stateOf(B); ok("the state says how many reads worked, today and the day before", s0.cb.before[0] === day(T0 + D) && s0.cb.before[1] === 512 && s0.cb.before[2] === 512 && s0.cb.day === day(T0 + 2 * D) && s0.cb.tries === s0.cb.oks && Object.keys(s0.last).length === 8, s0);
  const one = JSON.parse(B.m.get(L.LH_PREFIX + "raw/" + pieces(B).find((k) => k.startsWith("cb-"))));
  ok("Cloudbet's answer is saved as it came, with the time it was read", one.v === 1 && one.src === "cb" && one.at === T0 && one.task === "cb next" && J(one.raw) === someLines.text && L.lhPackCloudbet(one.raw, one.at).g.length === 1, one);
}
{
  const B = bucket(), env = { BRAIN_BUCKET: B }; let at = T0, asked = [];
  const only = (task, min) => { const k = L.LH_PREFIX + "state.json", st = B.m.has(k) ? stateOf(B) : {}; st.last = Object.fromEntries(Object.keys(L.LH_READS).map((x) => [x, x === task ? 0 : T0 + min * M])); B.m.set(k, J(st)); };
  const run = (min, cloudbet, scores) => { at = T0 + min * M; return L.lhTick(env, { cloudbet: async (p) => { asked.push(p); return cloudbet(p); }, scores: scores || (async () => { throw new Error("sr_http_403"); }) }, at); };
  let r = await run(0, () => ({ error: "cloudbet_http_403" }));
  ok("Cloudbet refuses: nothing saved, the reason is kept", !r.ok && r.why === "cloudbet_http_403" && pieces(B).length === 0 && stateOf(B).cb.err === "cloudbet_http_403" && !stateOf(B).cb.okAt, r);
  only("cb next half", 5); r = await run(5, () => ({ text: "<html>" })); ok("a page that is not an answer is a failure", !r.ok && r.task === "cb next half" && r.why === "unexpected_answer" && stateOf(B).cb.oks === 0, r);
  const bare = { text: J(cbAnswer([cbGame(1, T0 + H, "A", "B", {})])) };
  r = await run(10, () => bare); ok("games without a single line are a failure: that is how the first version stayed blind for four hours", !r.ok && r.task === "cb next" && r.why === "games_without_lines" && pieces(B).length === 0 && stateOf(B).cb.oks === 0, r);
  only("cb next half", 20); r = await run(20, () => bare); ok("only a few games have second-half lines, so none at all is no failure there", r.ok && r.task === "cb next half" && r.n === 0 && pieces(B).length === 0 && stateOf(B).cb.oks === 1, r);
  only("cb next", 25); r = await run(25, () => ({ text: '{"competitions":[]}' })); ok("hours without a game are an answer, not a failure, and save nothing", r.ok && r.n === 0 && pieces(B).length === 0 && stateOf(B).cb.oks === 2 && stateOf(B).cb.tries === 5, r);
  const st = stateOf(B); Object.keys(st.last).forEach((k) => { if (k !== "sr") st.last[k] = T0 + 25 * M; }); B.m.set(L.LH_PREFIX + "state.json", J(st));
  only("sr", 26); r = await run(26, () => bare); ok("the scores' reason for a failure is kept too", r.task === "sr" && r.why === "sr_http_403" && stateOf(B).sr.err === "sr_http_403" && stateOf(B).sr.oks === 0, r);
  asked = []; await Promise.race([run(40, () => new Promise(() => {})), new Promise((f) => setTimeout(f, 30))]); { const x = stateOf(B); ok("the read that was cut off is noted as asked", x.last["cb next"] === T0 + 40 * M || Object.values(x.last).includes(T0 + 40 * M), x); } only("none", 40); r = await run(40.5, () => someLines);
  ok("a run that was cut off is not repeated at once and shows as a try without a success", asked.length === 1 && r.task === null && stateOf(B).cb.tries === 6 && stateOf(B).cb.oks === 2, [asked, r, stateOf(B)]);
  ok("without storage nothing happens", (await L.lhTick({}, {}, T0)).why === "no_store");
  r = await L.lhTick(env, { page: { body: sbBody([]), page: 3, at: T0 + 42 * M }, cloudbet: async () => someLines }, T0 + 42 * M);
  ok("a SportyBet page without a game is seen and not saved", !r.ok && r.page === 0 && !pieces(B).some((k) => k.startsWith("sb-")), r);
}

/* ---- the real Worker's timer */
{
  const mod = await import("../new-worker.js"), W = mod.default, B = bucket(), dos = new Map(), realNow = Date.now, realFetch = globalThis.fetch, now = T0 + 12 * M, start = now + 5 * H, asked = [], extra = []; Date.now = () => now;
  const gate = new mod.SportyBetGate({ storage: { get: async (k) => dos.get(k), put: async (k, v) => { dos.set(k, v); }, delete: async (k) => dos.delete(k), list: async () => new Map(), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {} }, blockConcurrencyWhile: async (f) => f() }, {}); await gate.ready;
  const env = { BRAIN_BUCKET: B, CLOUDBET_API_KEY: "test", SB_GATE: { idFromName: (n) => n, get: () => ({ fetch: (u, i) => gate.fetch(new Request(u, i)) }) } };
  const listed = Object.assign({}, realGames[0], { id: 9001, cutoffTime: new Date(start).toISOString() }), keys = [];
  globalThis.fetch = async (u, o) => { u = String(u); if (/bangbet|superbet/.test(u)) { extra.push([u, asked.length]); return new Response("no", { status: 503 }); } asked.push(u);
    if (u.includes("sportybet.com")) return new Response(J(sbBody([sbGame(501, start, "Brooklyn Nets", "Portland Trail Blazers", ladder("225", 220.5))])), { status: 200 });
    if (u.startsWith("https://sports-api.cloudbet.com/pub/v2/odds/events?")) { const q = new URL(u).searchParams; keys.push(o.headers["X-API-Key"]); return new Response(J({ competitions: Number(q.get("from")) * 1000 <= start && start <= Number(q.get("to")) * 1000 && q.getAll("markets").includes("basketball.totals") ? [{ key: "basketball-france-pro-b", name: "Pro B", events: [listed] }] : [] }), { status: 200 }); }
    if (u.includes("sport_matches")) return new Response(J(srFeed([srGame(501, start, "Brooklyn Nets", "Portland Trail Blazers", { status: { _id: 0 } })])), { status: 200 });
    throw new Error("unexpected " + u); };
  const run = async () => { const n = asked.length; await W.scheduled({}, env, { waitUntil() {} }); return asked.slice(n); };
  const a = await run(), sb = pieces(B).filter((k) => k.startsWith("sb-"));
  const sbPiece = sb.length && JSON.parse(B.m.get(L.LH_PREFIX + "raw/" + sb[0]));
  ok("timer: the page the snapshot read is recorded, beside two reads of Cloudbet", a.length === 3 && a[2].includes("cloudbet.com") && a[0].includes("pcUpcomingEvents") && a[1].includes("cloudbet.com") && sb.length === 1 && sbPiece.g[0].m["225"].length === 5 && sbPiece.g[0].m["225"][2][1] === 5000, a);
  ok("timer: the snapshot itself is stored as before", JSON.parse(B.m.get("bb-sb-snapshot/v1/snap.json")).events.length === 1 && JSON.parse(B.m.get("bb-sb-snapshot/v1/meta.json")).lastCron.job === "snapshot" && !/probability/.test(B.m.get("bb-sb-snapshot/v1/snap.json")));
  const next = []; for (let i = 0; i < 9; i++) next.push(await run());
  const cb = pieces(B).filter((k) => k.startsWith("cb-")), cbPiece = cb.length && JSON.parse(B.m.get(L.LH_PREFIX + "raw/" + cb[0])), st = stateOf(B);
  ok("timer: then two requests per run until everything is read once, then none", J(next.map((x) => x.length)) === J([2, 2, 2, 0, 0, 0, 0, 0, 0]) && next.flat().filter((u) => u.includes("cloudbet.com")).length === 5 && next.flat().filter((u) => /sport_matches\/2\/\d{4}-\d\d-\d\d\/1$/.test(u)).length === 1 && keys.length === 7 && keys.every((k) => k === "test"), next);
  ok("timer: Cloudbet's answer is stored and gives the game's lines; every read counted as good", cb.length === 1 && L.lhPackCloudbet(cbPiece.raw, cbPiece.at).g[0].m["225"].length === vichy.m["225"].length && st.cb.tries === 7 && st.cb.oks === 7 && !st.cb.err && pieces(B).filter((k) => k.startsWith("sr-")).length === 1, [cb, st]);
  ok("timer: the two extra bookmakers are asked last, and one that does not answer is left alone after three tries", extra[0][1] === 3 && extra.filter((x) => x[0].includes("bangbet")).length === 3 && extra.filter((x) => x[0].includes("superbet")).length === 3, extra);
  Date.now = realNow; globalThis.fetch = realFetch; ok("timer: the real fetch is put back", globalThis.fetch === realFetch);
}

/* ---- folding */
ok("fair line: the point where the bookmaker sees 50%", F.fairLine([[219.5, 5139, 0], [220.5, 4908, 1], [221.5, 4679, 0]]) === 220.1 && F.fairLine([[-3.5, 4900, 0], [-2.5, 5300, 0]]) === -3.25 && F.fairLine([[200.5, 6000, 0], [201.5, 5800, 0]]) === null && F.fairLine([[200.5, 5000, 0]]) === 200.5 /* 50% on the line itself */ && F.fairLine([[200.5, 5100, 0]]) === null);
const tip = T0 + 6 * H;
const sbAt = (at, mid, x = {}) => L.lhPackSporty(sbBody([sbGame(501, x.start || tip, "Brooklyn Nets", "Portland Trail Blazers", [...ladder("225", mid, x.status || 0), hcp(-3.5, 1.9, 1.9, 0.5, 1), win(2.1, 1.7, 0.45)])]), 1, at);
const cbRawAt = (line, turned, bare) => cbAnswer([cbGame(9001, tip + 5 * M, turned ? "Portland Trail Blazers" : "Brooklyn Nets", turned ? "Brooklyn Nets" : "Portland Trail Blazers", { totals: { [FT]: { selections: cbTwo(OU, "total=" + line, bare ? 0 : 1.9, bare ? 0 : 1.9) } },
  handicap: { [FT]: { selections: cbTwo(HA, "handicap=" + (turned ? 4.5 : -4.5), 1.8, 2) } }, team_totals: { [FT + "&team=home"]: { selections: cbTwo(OU, "team=home&total=110.5", 1.9, 1.9) } }, moneyline: { [FT]: { selections: cbTwo(HA, "", 1.7, 2.1) } } })]);
const cbAt = (at, line, turned, bare) => Object.assign(L.lhPackCloudbet(cbRawAt(line, turned, bare), at), { stored: J({ v: 1, src: "cb", at, task: "cb next", raw: cbRawAt(line, turned, bare) }) });
const all = [sbAt(T0, 220.5), sbAt(T0 + H, 220.5), cbAt(T0 + H + M, 221.5), sbAt(T0 + 2 * H, 222.5), cbAt(tip - 20 * M, 223.5), sbAt(tip - 30 * M, 223.5), sbAt(tip - 10 * M, 223.5, { status: 2 }), s1];
const foldAll = (list) => { const st = F.newStore(); list.forEach((p) => F.foldPiece(st, p)); st.j = F.joinCloudbet(st); return st; };
const st1 = foldAll(all), dayKey = day(tip), games = st1.days.get(dayKey), g = games["501"];
ok("both bookmakers and the score end up in one game", J(Object.keys(games).sort()) === J(["501", "510"]) && st1.j.joined === 1 && g.sb && g.cb && g.cb.id === 9001 && J(g.r.r) === "[112,108]", [Object.keys(games), st1.j]);
ok("first line, last open line and only the real moves", g.sb.m["225"].o[0] === T0 && g.sb.m["225"].o[1].length === 5 && g.sb.m["225"].c[0] === tip - 30 * M && J(g.sb.m["225"].mv.map((v) => [v[1], v[3], v[4]])) === J([[220.5, 220.5, 0], [222.5, 222.5, 0], [223.5, 223.5, 0], [223.5, 223.5, 1]]) && g.sb.m["223"].mv.length === 1 && g.sb.n === 5 && g.sb.last === tip - 10 * M, g.sb.m["225"].mv);
const times = (b) => { let x = 0; return J(b.s.map((d) => (x += d))); }, minutes = (...t) => J(t.map((x) => Math.round(x / M)));
ok("the time of every look is kept, also when no line moved", times(g.sb) === minutes(T0, T0 + H, T0 + 2 * H, tip - 30 * M, tip - 10 * M) && times(g.cb) === minutes(T0 + H + M, tip - 20 * M) && g.sb.s.length === g.sb.n, [g.sb.s, g.cb.s]);
{ const old = F.newStore(), file = JSON.parse(J({ games: foldAll([sbAt(T0, 220.5), sbAt(T0 + H, 220.5)]).days.get(dayKey) })); delete file.games["501"].sb.s; F.loadDay(old, dayKey, file); F.foldPiece(old, sbAt(T0 + 2 * H, 222.5));
  ok("a game saved before the times were kept goes on from its last look", times(old.days.get(dayKey)["501"].sb) === minutes(T0 + H, T0 + 2 * H), old.days.get(dayKey)["501"].sb.s); }
const c2 = foldAll(all.map((p) => (p.src === "cb" ? cbAt(p.at, p.g[0].m["225"][0][0], true) : p))).days.get(dayKey)["501"].cb;
ok("a bookmaker with the teams the other way round is turned: handicap, winner and team totals", c2.rev === 1 && J(c2.m["223"].o[1]) === J([[-4.5, 4737, 1, 200, 180]]) && c2.m["228"] && !c2.m["227"] && J(c2.m["219"].o[1]) === J([[0, 4474, 1, 210, 170]]) && J(c2.m["225"].o[1]) === J(g.cb.m["225"].o[1]) && c2.m["223"].mv[0][1] === -4.5 && c2.m["223"].mv[0][2] === 4737, c2.m);
const bareThen = foldAll([cbAt(T0, 221.5, false, true), cbAt(T0 + H, 222.5, false, true), cbAt(T0 + 2 * H, 223.5), cbAt(T0 + 3 * H, 224.5), cbAt(tip - 4 * M, 230.5, false, true)]).days.get(dayKey).cb9001.cb, bareOnly = foldAll([cbAt(T0, 221.5, true, true), cbAt(T0 + H, 222.5, true, true), s1]).days.get(dayKey)["501"].cb;
ok("a line without a price counts until the market opens; then the first and last open lines are kept, and every move with its state", J(bareThen.m["225"].mv.map((v) => [v[1], v[4]])) === J([[221.5, 2], [222.5, 2], [223.5, 0], [224.5, 0], [230.5, 2]]) && bareThen.m["225"].o[1][0][0] === 223.5 && bareThen.m["225"].c[1][0][0] === 224.5 && bareThen.first === T0 && bareThen.last === tip - 4 * M, bareThen.m["225"]);
ok("a market that never opened keeps its first and last line, also turned round", bareOnly.rev === 1 && bareOnly.m["225"].o[1][0][0] === 221.5 && bareOnly.m["225"].c[1][0][0] === 222.5 && bareOnly.m["225"].c[1][0][1] === null && J(F.turn({ 223: [[-4.5, null, 5]] })) === J({ 223: [[4.5, null, 5]] }), bareOnly);
const halfOnly = L.lhPackCloudbet(cbAnswer([cbGame(9001, tip + 5 * M, "Brooklyn Nets", "Portland Trail Blazers", { "2nd_half_total": { "period=2h": { selections: cbTwo(OU, "total=110.5", 1.9, 1.9) } } })]), tip - M), half = foldAll([cbAt(T0, 221.5), halfOnly]).days.get(dayKey).cb9001.cb;
ok("a second-half look does not pass for a look at the game's own line", half.last === T0 && half.m["90"].mv.length === 1);
const st2 = F.newStore(); for (const [d, gs] of st1.days) F.loadDay(st2, d, JSON.parse(J({ games: gs }))); const before = J([...st2.days]);
all.forEach((p) => F.foldPiece(st2, p)); F.joinCloudbet(st2);
ok("folding the same pieces twice changes nothing", J([...st2.days]) === before && !st2.at.has("cb9001"));
F.foldPiece(st2, cbAt(tip - 5 * M, 224.5)); const g2 = st2.days.get(dayKey)["501"];
ok("a later Cloudbet piece finds the joined game again and keeps the game's own start", g2.cb.m["225"].c[1][0][0] === 224.5 && g2.t === tip && !st2.at.has("cb9001"));
const st3 = foldAll([sbAt(T0, 220.5), sbAt(T0 + H, 220.5, { start: tip + 2 * D })]);
ok("a game moved to another day moves with its first line", !st3.days.get(dayKey)["501"] && st3.days.get(day(tip + 2 * D))["501"].sb.first === T0 && st3.changed.size === 2);
const other = foldAll([cbAt(T0, 221.5), L.lhPackScores(srFeed([srGame(601, tip, "Boston Celtics", "Miami Heat", done(100, 90, []))]), dayKey, tip + 6 * H)]);
ok("a game that is not the same is never joined", other.j.joined === 0 && other.j.open === 1 && !other.days.get(dayKey)["601"].cb);
/* Cloudbet's short names, and a team no rule can recognise but whose number the names job knows */
const shortCb = (h, a) => L.lhPackCloudbet(cbAnswer([Object.assign(cbGame(9001, tip, "x", "y", { totals: { [FT]: { selections: cbTwo(OU, "total=221.5", 1.9, 1.9) } } }), { home: { name: h[0], key: h[1], abbreviation: h[2] }, away: { name: a[0], key: a[1], abbreviation: a[2] } })]), T0 + H);
const brief = foldAll([sbAt(T0, 220.5), shortCb(["BKN Nets", "c1-brooklyn-nets", "BKN"], ["POR Trail Blazers", "c2-portland-trail-blazers", "POR"])]); ok("Cloudbet's short names join the game too", brief.j.joined === 1 && brief.days.get(dayKey)["501"].cb.id === 9001, brief.j);
const odd = [sbAt(T0, 220.5), shortCb(["Brooklyn Nets", "c1", "BKN"], ["Old Sponsor", "c2", "OLD"])], st4 = F.newStore(); odd.forEach((p) => F.foldPiece(st4, p)); const openFirst = F.joinCloudbet(st4), withNumber = F.joinCloudbet(st4, { 9001: ["501", ""] });
ok("one team alone joins only when the game's number is known", openFirst.joined === 0 && withNumber.joined === 1 && !!st4.days.get(dayKey)["501"].cb, [openFirst, withNumber]);
const cv = F.coverage(games, tip + 9 * H), late = F.coverage({ x: { t: tip, sb: { first: tip - H, last: tip - 50 * M } }, y: { t: tip, r: {} } }, tip + 9 * H);
ok("coverage: first line two hours before, last line in the last 45 minutes, score", cv.games === 1 && cv.sb.first === 100 && cv.sb.last === 100 && cv.cb.first === 100 && cv.cb.last === 100 && cv.score === 50 && cv.of === 2 /* one of the two finished games has no score yet */ && cv.both === 1 && late.games === 1 && late.of === 2 && late.sb.first === 0 && late.sb.last === 0 && late.score === 50 && F.coverage(games, tip + H).games === 0, [cv, late]);

/* ---- the whole job against a made-up storage */
{
  const files = new Map(all.map((p) => [L.LH_PREFIX + "raw/" + p.src + "-" + p.at + ".json", Buffer.from(p.stored || J(p))])); files.set(L.LH_PREFIX + "raw/sb-" + (T0 + 7 * M) + ".json", Buffer.from("{broken")); files.set("learn/someone/b/1", Buffer.from("x")); files.set(L.LH_PREFIX + "state.json", Buffer.from(J({ cb: { tries: 3, oks: 2, okAt: Date.now() - 20 * M }, sr: { okAt: Date.now() - 100 * M } })));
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
  ok("the report says what each source held", /SportyBet: 5 pieces, 1 games, 5 looks; full-game total open 4, without a price 0, closed 1\./.test(wet.o) && /Cloudbet: 2 pieces, 1 games, 2 looks; full-game total open 2, without a price 0, closed 0\./.test(wet.o) && /Scores: 1 pieces, 2 games/.test(wet.o), wet.o);
  ok("the coverage is kept per day", J(JSON.parse(files.get(L.LH_PREFIX + "coverage.json")).days[dayKey] || null) === J(day(Date.now()) > dayKey ? { games: 1, of: 2, both: 1, sb: { games: 1, first: 100, last: 100, lastMin: 10 }, cb: { games: 1, first: 100, last: 100, lastMin: 20 }, score: 50 } : null));
  files.delete(L.LH_PREFIX + "raw/sb-" + (T0 + 7 * M) + ".json"); const soon = await job("--write"), stateKey = L.LH_PREFIX + "state.json", state = (cb, sr) => files.set(stateKey, Buffer.from(J({ cb: { okAt: Date.now() - cb * M }, sr: { okAt: sr ? Date.now() - sr * M : undefined } })));
  ok("a second run right after the first finds nothing, and that is no alarm", soon.code === 0 && !/::error::/.test(soon.o), soon.o); state(400, 400); const none = await job("--write"); state(20, 100);
  ok("no pieces for hours makes the job fail, so it is seen", none.code === 1 && /The recorder is not working/.test(none.o), none.o);
  const again = (list) => list.forEach((p) => files.set(L.LH_PREFIX + "raw/" + p.src + "-" + p.at + ".json", Buffer.from(p.stored || J(p))));
  again([cbAt(T0 + 3 * H, 221.5), s1]); const noSporty = await job("--write");
  ok("no SportyBet line is a warning, because SportyBet decides that", noSporty.code === 0 && /::warning::No SportyBet line/.test(noSporty.o) && !/::error::/.test(noSporty.o), noSporty.o);
  /* the score list comes only every two hours: an hour without one is normal, a recorder that stands still is not */
  again([sbAt(T0 + 3 * H + M, 220.5), cbAt(T0 + 3 * H + 2 * M, 221.5)]); const noScores = await job("--write"); ok("an hour without a score list is no alarm", noScores.code === 0 && !/::error::/.test(noScores.o), noScores.o);
  state(200, 100); again([sbAt(T0 + 3 * H + 3 * M, 220.5), s1]); const noCloud = await job("--write");
  ok("a Cloudbet reader that stands still makes the job fail after everything else is stored", noCloud.code === 1 && /::error::A part of the recorder is not working: Cloudbet's lines were last saved 200 min ago\./.test(noCloud.o) && ![...files.keys()].some((k) => k.includes("/raw/")), noCloud.o);
  state(20, 0); again([]); const still = await job("--write"); ok("so does a score list that never came, also when no piece waits", still.code === 1 && /a score list was last saved never/.test(still.o), still.o);
  srv.close();
}
/* weak tests of the list, part 12 */
{ const go = async (text) => { const m = new Map(), B = { get: async (k) => (m.has(k) ? { text: async () => m.get(k) } : null), put: async (k, v) => { m.set(k, String(v)); } }; const at = Date.UTC(2026, 11, 22, 12, 10), r = await L.lhTick({ BRAIN_BUCKET: B }, { cloudbet: async () => ({ text }), scores: async () => null }, at); return [r.ok, r.n, r.why, JSON.parse(m.get(L.LH_PREFIX + "state.json")).cb]; };
  const bad = await go('{"error":"bad key"}'), none = await go('{"competitions":[]}'), empty = await go("{}"); ok("an error in a good envelope is a failure, written down: " + JSON.stringify(bad), bad[0] === false && bad[1] === null && bad[2] === "unexpected_answer" && bad[3].err === "unexpected_answer" && bad[3].oks === 0); ok("a time without games is none: " + JSON.stringify([none, empty]), [none, empty].every((x) => x[0] === true && x[1] === 0 && x[3].oks === 1)); }
/* weak tests of the list, part 12 */
{ const T0 = Date.UTC(2026, 11, 20, 18), day = "2026-12-20", M = 6e4, row = (l) => ({ 225: [[l, 5000, 1, 190, 190]] }), st = F.newStore(), look = (i, at, l) => F.foldPiece(st, { v: 1, src: "cb", at, g: [{ i, t: T0, h: "Boston Celtics", a: "Miami Heat", l: "NBA", li: "basketball-usa-nba", m: row(l) }] }); st.days.set(day, { 555: { t: T0, h: "Boston Celtics", a: "Miami Heat", l: "NBA" } }); st.at.set("555", day);
  look(1, T0 - 180 * M, 220.5); F.joinCloudbet(st); look(1, T0 - 150 * M, 221.5); look(2, T0 - 120 * M, 221.5); F.joinCloudbet(st); look(2, T0 - 90 * M, 222.5); const b = st.days.get(day)["555"].cb; ok("the same line under a new number of the bookmaker is no move: " + JSON.stringify(b && b.m[225].mv), !!b && b.n === 4 && JSON.stringify(b.m[225].mv.map((v) => [v[0], v[1]])) === JSON.stringify([[T0 - 180 * M, 220.5], [T0 - 150 * M, 221.5], [T0 - 90 * M, 222.5]])); }
console.log(`bb line history tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
