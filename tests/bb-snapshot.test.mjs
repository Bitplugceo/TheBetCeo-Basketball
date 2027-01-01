/* BB-SB-SNAPSHOT-V1 tests. Test data only (shaped like SportyBet's pcUpcomingEvents reply); nothing here is stored. */
import * as S from "../worker/bb-snapshot.js";
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const store = new Map(); const R2 = { get: async (k) => store.has(k) ? { text: async () => store.get(k) } : null, put: async (k, v) => { store.set(k, String(v)); } };
const ENV = { BRAIN_BUCKET: R2 };
const T0 = Date.UTC(2026, 11, 17, 18), M = 60e3;
const mk = (id, spec, fav, oa, ob, ids) => ({ id, desc: id === "223" ? "Handicap" : id === "219" ? "Winner" : "Over/Under", specifier: spec, status: 0, favourite: fav, outcomes: [{ id: ids[0], desc: ids[0] === "12" ? "Over" : "Home", odds: oa, isActive: 1 }, { id: ids[1], desc: ids[1] === "13" ? "Under" : "Away", odds: ob, isActive: 1 }] });
const ev = (n, t, tn, cat) => ({ eventId: "sr:match:" + n, homeTeamName: "Home " + n, awayTeamName: "Away " + n, estimateStartTime: t, status: 0, sport: { category: { id: "c" + cat, name: cat, tournament: { id: "sr:tournament:" + tn, name: "League " + tn } } },
  markets: [mk("225", "total=160.5", 1, "1.87", "1.93", ["12", "13"]), mk("225", "total=162.5", 0, "2.05", "1.75", ["12", "13"]), mk("223", "hcp=-4.5", 1, "1.9", "1.9", ["1714", "1715"]), mk("999", "", 0, "2", "2", ["1", "2"])] });
const body = (events, total) => ({ bizCode: 10000, data: { totalNum: total, tournaments: [{ id: "x", name: "y", events }] } });
const many = [ev(1, T0 + 120 * M, 1, "Spain"), ev(2, T0 + 180 * M, 2, "Italy"), ev(3, T0 + 60 * M, 3, "Simulated Reality League")];
for (let i = 10; many.length < 100; i++) many.push(ev(i, T0 + (200 + i) * M, 1, "Spain"));
const page1 = body(many, 101);
const page2 = body([ev(4, T0 + 300 * M, 1, "Spain")], 101);

ok("list path: basketball, the engine's markets, one 100-row page", S.bbsListPath(2) === "pcUpcomingEvents?sportId=sr%3Asport%3A2&marketId=219,223,225,68,90,227,228,69,70,236,756,757,1193,1195&pageSize=100&pageNum=2");
const m0 = S.bbsMarket(page1.data.tournaments[0].events[0].markets[0]);
ok("market: favourite -> cbMain, open with two prices -> not suspended", m0.cbMain === true && m0.suspended === false && m0.outcomes[0].odds === "1.87");
{ const m1 = page1.data.tournaments[0].events[0].markets[0]; ok("market: one side off, at 1.00, or without a price is suspended", [0, "1.00", undefined].every((v) => S.bbsMarket(Object.assign({}, m1, { outcomes: [m1.outcomes[0], Object.assign({}, m1.outcomes[1], v === 0 ? { isActive: 0 } : { odds: v })] })).suspended === true)); ok("market: no favourite is no main line", S.bbsMarket(Object.assign({}, m1, { favourite: 0 })).cbMain === false); }
ok("market: unknown id dropped", S.bbsMarket({ id: "999" }) === null);
ok("market: closed market is suspended", S.bbsMarket(Object.assign({}, page1.data.tournaments[0].events[0].markets[0], { status: 2 })).suspended === true);

let calls = [];
const deps = (reply) => ({ fetchPage: async (p, size) => { calls.push(p + "/" + size); return reply(p); } });
let r = await S.bbsRefresh(ENV, deps(() => ({ status: 200, text: JSON.stringify(page1) })), T0);
ok("run 1: one request (page 1), simulated league dropped, 2 pages known", r.ok && r.job === "snapshot" && calls.join() === "1/100" && r.n === 99 && r.nPages === 2 && r.partial && r.skipped.simulated === 1, JSON.stringify(r));
r = await S.bbsRefresh(ENV, deps(() => ({ status: 200, text: JSON.stringify(page2) })), T0 + 5 * M);
ok("5 min later: nothing sent (10 minutes between two reads)", r.job === null && r.why === "gap" && calls.length === 1);
r = await S.bbsRefresh(ENV, deps(() => ({ status: 200, text: JSON.stringify(page2) })), T0 + 10 * M);
ok("10 min later: page 2, merged, complete", r.job === "snapshot" && calls.join() === "1/100,2/100" && r.n === 100 && !r.partial && r.next === 1, JSON.stringify(r));
{ const m = JSON.parse(store.get(S.BBS_PREFIX + "meta.json")); m.soon = { unknown: true, at: T0 }; store.set(S.BBS_PREFIX + "meta.json", JSON.stringify(m)); } /* the pages in turn; the reads of the next hours have their own tests below */
r = await S.bbsRefresh(ENV, deps(() => ({ status: 200, text: JSON.stringify(page1) })), T0 + 25 * M);
ok("complete 2-page snapshot: nothing sent at 25 min (each page every 30 minutes)", r.job === null && calls.length === 2 && S.bbsDue(JSON.parse(store.get(S.BBS_PREFIX + "snap.json")), { soon: { unknown: true, at: T0 } }, T0 + 25 * M).why === "fresh");
r = await S.bbsRefresh(ENV, deps(() => ({ status: 200, text: '{"bizCode":19411,"message":"Rate limit exceeded. Please try again later."}' })), T0 + 30 * M);
ok("30 min: page 1 due; a refusal pauses snapshot reads for 10 min", calls.length === 3 && r.error === "rate_limited" && r.pausedMs === 10 * M);
r = await S.bbsRefresh(ENV, deps(() => ({ status: 200, text: JSON.stringify(page1) })), T0 + 39 * M);
ok("no request while paused", r.job === null && r.why === "paused" && calls.length === 3);
r = await S.bbsRefresh(ENV, deps((p) => ({ status: 200, text: JSON.stringify(p === 1 ? page1 : page2) })), T0 + 41 * M);
ok("after the pause: page 2 comes first, the refused page 1 waits its turn", calls.length === 4 && calls[3] === "2/100" && r.job === "snapshot" && r.ok && r.n === 100, JSON.stringify(r));
r = await S.bbsRefresh(ENV, deps(() => ({ status: 200, text: '{"bizCode":19411}' })), T0 + 55 * M);
const meta = JSON.parse(store.get(S.BBS_PREFIX + "meta.json"));
ok("a clean answer reset the pause; the next refusal starts at 10 min again", r.pausedMs === 10 * M && meta.limitedTotal === 2 && calls[4] === "1/100");

/* reads */
const L = await S.bbsListResponse(ENV, 1, T0 + 57 * M);
ok("/sporty/list page 1: SportyBet events in the old envelope (__tn, markets, tournaments)", L.status === 200 && L.body.ok && L.body.provider === "sportybet-snapshot" && L.body.events.length === 100 && L.body.events[0].__tn === "League 1" && L.body.data.tournaments.length === 2 && L.body.endOfData === true && L.body.totalNum === 100, JSON.stringify(L.body).slice(0, 300));
const E = await S.bbsEventResponse(ENV, "sr:match:2", T0 + 57 * M);
ok("/sporty/event: one match with its markets, main line flagged", E.status === 200 && E.body.data.homeTeamName === "Home 2" && E.body.markets.length === 3 && E.body.markets.filter((m) => m.cbMain).length === 2 && E.body.data.tournament.name === "League 2" && E.body.data.awayTeamName === "Away 2" && E.body.data.estimateStartTime === T0 + 180 * M && new Set(L.body.events.map((e) => e.eventId)).size === 100 && E.body.markets.some((m) => m.specifier === "total=162.5"));
const E2 = await S.bbsEventResponse(ENV, "777", T0 + 57 * M);
ok("/sporty/event for a match not listed: 404 with a reason", E2.status === 404 && E2.body.error === "event_not_in_snapshot");
ok("bad id refused", (await S.bbsEventResponse(ENV, "abc")).status === 400);
/* BB-SB-SNAPSHOT-V3: the pause doubles up to 30 minutes; a request the worker's gate held back is a wait, not a refusal */
{
  const st2 = new Map(); const E3 = { BRAIN_BUCKET: { get: async (k) => st2.has(k) ? { text: async () => st2.get(k) } : null, put: async (k, v) => { st2.set(k, String(v)); } } };
  const c2 = []; const lim = { fetchPage: async (p, z) => { c2.push(p); return { status: 200, text: '{"bizCode":19411}' }; } };
  let t = T0, last = null; const seen = [];
  for (let i = 0; i < 9; i++) { last = await S.bbsRefresh(E3, lim, t); seen.push(last.pausedMs / M); t += Math.max(last.pausedMs, S.BBS_GAP_MS) + M; }
  ok("refusals: 10, 20, then 30 minutes at most", JSON.stringify(seen) === JSON.stringify([10, 20, 30, 30, 30, 30, 30, 30, 30]) && c2.length === 9, JSON.stringify(seen));
  const meta2 = JSON.parse(st2.get(S.BBS_PREFIX + "meta.json"));
  const gw = await S.bbsRefresh(E3, { fetchPage: async () => ({ status: 0, text: "", gateWait: "cooldown", retryAfterMs: 30 * M, error: "gate_cooldown" }) }, t);
  const meta3 = JSON.parse(st2.get(S.BBS_PREFIX + "meta.json"));
  ok("gate held the request: no refusal counted, pause not doubled, waits the gate's retry time", gw.waited === true && meta3.limitedTotal === meta2.limitedTotal && meta3.pauseMs === meta2.pauseMs && meta3.pausedUntil === t + 30 * M && meta3.log.length === meta2.log.length, JSON.stringify(gw));
}
/* BB-SB-SNAPSHOT-V3: headers stay as they are while SportyBet refuses; the first answer switches to the tennis headers */
{
  const st = new Map(); const E = { BRAIN_BUCKET: { get: async (k) => st.has(k) ? { text: async () => st.get(k) } : null, put: async (k, v) => { st.set(k, String(v)); } } };
  const hs = []; let reply = '{"bizCode":19411}';
  const d = { fetchPage: async (p, z, o) => { hs.push(o && o.headers); return { status: 200, text: reply }; } };
  let t = T0, x;
  for (let i = 0; i < 3; i++) { x = await S.bbsRefresh(E, d, t); t += Math.max(x.pausedMs || 0, S.BBS_GAP_MS) + M; }
  ok("while refused: every read keeps the old headers (never switched to get an answer)", hs.join() === "kept,kept,kept", hs.join());
  reply = JSON.stringify(page1); x = await S.bbsRefresh(E, d, t);
  const m1 = JSON.parse(st.get(S.BBS_PREFIX + "meta.json"));
  ok("the first answer is still read with the old headers and records the lift", hs[3] === "kept" && x.ok && m1.liftedAt === t, JSON.stringify(m1.liftedAt));
  t += 60 * M; x = await S.bbsRefresh(E, d, t);
  ok("after the lift: reads go out with the tennis headers", hs[4] === "tennis" && x.ok);
  reply = '{"bizCode":19411}'; t += 60 * M; x = await S.bbsRefresh(E, d, t);
  ok("a later refusal pauses as usual but keeps the tennis headers (no switching back and forth)", hs[5] === "tennis" && x.error === "rate_limited");
  const m2 = JSON.parse(st.get(S.BBS_PREFIX + "meta.json"));
  ok("reads are counted per day", m2.dayCount === 6 && m2.day === new Date(t).toISOString().slice(0, 10), JSON.stringify([m2.dayCount, m2.day]));
  m2.dayCount = S.BBS_DAILY_CAP; m2.pausedUntil = 0; st.set(S.BBS_PREFIX + "meta.json", JSON.stringify(m2));
  const n0 = hs.length; x = await S.bbsRefresh(E, d, t + 35 * M);
  ok("daily cap of 400 (tennis): nothing sent once reached", x.job === null && x.why === "daily_cap" && hs.length === n0, JSON.stringify(x));
}
/* a page SportyBet refuses never keeps the others waiting (21 Dec 2026: 15 hours without a line, because only page 3 was asked for again and again) */
{
  const three = (p) => body(many.map((e, i) => Object.assign({}, e, { eventId: "sr:match:" + (p * 1000 + i), estimateStartTime: T0 + 72 * 60 * M })), 219);
  const day = async (refused) => {
    const st = new Map(), E = { BRAIN_BUCKET: { get: async (k) => st.has(k) ? { text: async () => st.get(k) } : null, put: async (k, v) => { st.set(k, String(v)); } } }, got = { 1: 0, 2: 0, 3: 0 }; let sent = 0, gap = 0, last = T0;
    for (let t = T0; t < T0 + 24 * 60 * M; t += 5 * M) { const r = await S.bbsRefresh(E, { fetchPage: async (p) => { sent++; return { status: 200, text: refused(p, sent) ? '{"bizCode":19411}' : JSON.stringify(three(p)) }; } }, t); if (r.ok && r.job) { got[r.page]++; gap = Math.max(gap, (t - last) / M); last = t; } }
    return { got, sent, gap, log: JSON.parse(st.get(S.BBS_PREFIX + "meta.json")).log };
  };
  const a = await day((p) => p === 3), b = await day((p, n) => n % 2 === 0), c = await day(() => false);
  ok("page 3 always refused: pages 1 and 2 still come all day long, never more than 90 min apart", a.got[1] >= 15 && a.got[2] >= 15 && a.got[3] === 0 && a.gap <= 90, JSON.stringify([a.got, a.gap]));
  ok("every second read refused: all three pages come, at most one read in 10 min", b.got[1] >= 7 && b.got[2] >= 7 && b.got[3] >= 7 && b.sent <= 144, JSON.stringify([b.got, b.sent]));
  ok("nothing refused: the pages come in turn, each every 30 min", c.sent === 144 && [1, 2, 3].every((p) => c.got[p] >= 47), JSON.stringify(c.got));
}
/* the owner, 30 Dec 2026: lines of games that start soon may not be too old. Three pages or more: two of three reads ask for the next hours only; no read is added */
{
  ok("soon: the same list, with the hours", S.bbsListPath(S.BBS_SOON, 100, 6) === S.bbsListPath(1) + "&timeline=6");
  const world = (now, keep = 56) => { const all = []; for (let i = 0; i < 480; i++) all.push(ev(5000 + i, T0 + i * 15 * M, 1, "Spain")); return all.filter((e) => e.estimateStartTime > now && e.estimateStartTime <= now + keep * 60 * M); };
  const run = async (knows, refused, hours = 24, keep = 56, old = false) => {
    const st = new Map(), E = { BRAIN_BUCKET: { get: async (k) => st.has(k) ? { text: async () => st.get(k) } : null, put: async (k, v) => { st.set(k, String(v)); } } }, asked = {}, ages = []; let sent = 0; if (old) st.set(S.BBS_PREFIX + "meta.json", JSON.stringify({ soon: { unknown: true, at: T0 + 9e9 } }));
    for (let t = T0; t < T0 + hours * 60 * M; t += 5 * M) {
      await S.bbsRefresh(E, { fetchPage: async (p, z, o) => { sent++; asked[p] = (asked[p] || 0) + 1; if (refused(sent)) return { status: 200, text: '{"bizCode":19411}' }; let l = world(t, keep); if (p === "soon" && knows) l = l.filter((e) => e.estimateStartTime <= t + o.hours * 60 * M); const at = p === "soon" ? 0 : (p - 1) * 100; return { status: 200, text: JSON.stringify(body(l.slice(at, at + 100), l.length)) }; } }, t);
      if (t > T0 + 2 * 60 * M) { const next = world(t)[2], r = await S.bbsEventResponse(E, next.eventId, t); ages.push(r.status === 200 ? r.ageMs / M : 999); }
    }
    ages.sort((x, y) => x - y); return { asked, sent, st, mid: ages[ages.length >> 1], most: ages[Math.floor(ages.length * 0.9)], snap: JSON.parse(st.get(S.BBS_PREFIX + "snap.json")), meta: JSON.parse(st.get(S.BBS_PREFIX + "meta.json")) };
  };
  const good = await run(true, () => false), half = await run(true, (n) => (n * 7919 + 13) % 101 < 50, 32), no = await run(false, () => false), was = await run(false, (n) => (n * 7919 + 13) % 101 < 50, 32);
  ok("soon: two of three reads go to the next hours, never more than one read in 10 minutes", good.sent <= 144 && good.asked.soon > good.sent * 0.6 && good.asked[1] >= 14 && good.asked[2] >= 14 && good.asked[3] >= 14, JSON.stringify(good.asked));
  ok("soon: a game about to start is minutes old, also when every second read is refused", good.most <= 20 && half.mid <= 40 && half.most <= 90 && half.mid < was.mid && half.most < was.most, JSON.stringify([good.mid, good.most, half.mid, half.most, was.mid, was.most]));
  ok("soon: the later games stay in the store, all pages stay known", good.snap.nPages === 3 && !good.snap.partial && good.snap.events.length >= world(T0 + 24 * 60 * M).length - 8 && !half.snap.partial, JSON.stringify([good.snap.events.length, world(T0 + 24 * 60 * M).length, half.snap.partial]));
  ok("soon: when SportyBet does not know the question, its answer is kept as page 1 and it is never asked again", no.asked.soon === 1 && no.meta.soon.unknown === true && no.asked[1] + no.asked[2] + (no.asked[3] || 0) >= 90, JSON.stringify(no.asked));
  const few = (n) => (n * 7919 + 13) % 101 < 50, two = await run(true, few, 32, 40), twoOld = await run(true, few, 32, 40, true), calm = await run(true, () => false, 24, 40), calmOld = await run(true, () => false, 24, 40, true);
  ok("soon: a list of two pages is read as often as before, and the games of the next hours are younger", two.snap.nPages === 2 && calm.sent <= calmOld.sent + 1 && two.sent <= twoOld.sent && two.asked.soon > two.sent * 0.6 && two.mid < twoOld.mid && two.most < twoOld.most, JSON.stringify([calm.sent, calmOld.sent, two.sent, twoOld.sent, two.mid, two.most, twoOld.mid, twoOld.most]));
  const thr = await run(true, few, 32), thrOld = await run(true, few, 32, 56, true); ok("soon: a list of three pages is read as often as before", thr.sent <= thrOld.sent, JSON.stringify([thr.sent, thrOld.sent]));
  /* one merge by hand */
  const snap0 = S.bbsMerge(null, body([ev(1, T0 + 60 * M, 1, "Spain"), ev(2, T0 + 90 * M, 1, "Spain"), ev(3, T0 + 20 * 60 * M, 1, "Spain")], 3), 1, T0 - 60 * M), m1 = S.bbsMergeSoon(snap0, body([ev(1, T0 + 60 * M, 1, "Spain")], 1), T0, 6);
  ok("soon: a game taken off a whole answer goes, a later game stays with its own age", m1.events.map((e) => e.eventId).join() === "sr:match:1,sr:match:3" && m1.events[0].pg === "soon" && m1.events[1].pg === 1 && m1.pageAt[1] === T0 - 60 * M && m1.pageAt.soon === T0 && S.bbsFiles(m1, T0)["index.json"].soonAt === T0);
  const snap9 = Object.assign({}, snap0, { events: snap0.events.map((e) => Object.assign({}, e, { pgAt: T0 - 5 * 60 * M })) }), m3 = S.bbsMergeSoon(snap9, body([ev(1, T0 + 60 * M, 1, "Spain")], 140), T0, 6);
  ok("soon: a copy of 5 hours of a game that starts soon is thrown away, of a later game it stays", m3.events.map((e) => e.eventId).join() === "sr:match:1,sr:match:3", JSON.stringify(m3.events.map((e) => e.eventId)));
  for (const [name, answer] of [["an empty answer", body([], 0)], ["an answer with a few of many games", body([ev(5001, T0 + 160 * M, 1, "Spain")], 1)]]) {
    const st = new Map(), E = { BRAIN_BUCKET: { get: async (k) => st.has(k) ? { text: async () => st.get(k) } : null, put: async (k, v) => { st.set(k, String(v)); } } }; let l = world(T0), p = 0; const ask = [];
    for (const t of [0, 10, 20]) await S.bbsRefresh(E, { fetchPage: async (q) => (ask.push(q), { status: 200, text: JSON.stringify(body(l.slice((q - 1) * 100, q * 100), l.length)) }) }, T0 + t * M);
    const before = JSON.parse(st.get(S.BBS_PREFIX + "snap.json")).events.length; await S.bbsRefresh(E, { fetchPage: async (q) => (ask.push(q), { status: 200, text: JSON.stringify(answer) }) }, T0 + 30 * M);
    ok("soon: " + name + " takes no game off", ask.join() === "1,2,3,soon" && JSON.parse(st.get(S.BBS_PREFIX + "snap.json")).events.length >= before - 2, JSON.stringify([ask, before, JSON.parse(st.get(S.BBS_PREFIX + "snap.json")).events.length]));
  }
  const m2 = S.bbsMergeSoon(snap0, body([ev(1, T0 + 60 * M, 1, "Spain")], 140), T0, 6); ok("soon: when more games came than fit, none is taken off", m2.events.length === 3);
}
/* the gate in front of it keeps to the same rule: one good answer to a line read ends the pause */
{
  const { SportyBetGate } = await import("../new-worker.js"), real = Date.now; let now = T0; Date.now = () => now;
  const open = async (saved) => { const m = new Map(saved ? [["gate_state", saved]] : []); const g = new SportyBetGate({ storage: { get: async (k) => m.get(k), put: async (k, v) => { m.set(k, v); }, delete: async (k) => m.delete(k) }, blockConcurrencyWhile: async (f) => f() }, {}); await g.ready; return { g, m }; };
  const tell = async (g, x) => (await (await g.fetch(new Request("https://gate/op", { method: "POST", body: JSON.stringify(Object.assign({ op: "report", key: "k", kind: "list", httpStatus: 200 }, x)) }))).json()).cooldownRemainingMs / M, no = { rateLimited: true, appCode: 19411 }, yes = { appCode: 10000 };
  const { g, m } = await open(), pauses = []; for (let i = 0; i < 10; i++) { pauses.push(await tell(g, no)); now += 5 * 60 * M; }
  ok("gate: refusals in a row still lead to longer and longer pauses, 4 h at most", pauses[0] === 1 && pauses[4] === 16 && pauses[8] === 240 && pauses[9] === 240, JSON.stringify(pauses));
  await tell(g, yes); ok("gate: after one good answer the next refusal pauses for a minute, the snapshot's own 30 min then count", (await tell(g, no)) === 1 && m.get("gate_state").rule === 2);
  now += 5 * 60 * M; for (let i = 0; i < 6; i++) { await tell(g, no); now += 5 * 60 * M; } await tell(g, Object.assign({}, yes, { kind: "live" })); ok("gate: a good answer of another kind does not end the pause for lines", (await tell(g, no)) > 60);
  now += 5 * 60 * M; const again = await open(m.get("gate_state")); ok("gate: refusals are remembered over a restart", (await tell(again.g, no)) > 60);
  const old = await open({ consec: 20, okStreak: 3, cooldownUntil: now + 30 * M }); now += 31 * M;
  ok("gate: the count from before this rule is dropped once, a running pause is kept", old.g.consec === 0 && old.g.cooldownUntil === now - M && (await tell(old.g, no)) === 1);
  Date.now = real;
}
console.log(`bb-snapshot tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
