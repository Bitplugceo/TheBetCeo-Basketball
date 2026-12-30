/* The server reaches every finished game quickly: it re-reads only changed or still open records, a game that is not
   over yet keeps its attempts, and a failed lookup waits longer each time (test data only, no network). */
import { SportyBetGate } from "../new-worker.js";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
const U = "TEST_USER_KEY_1", P = "learn/" + U + "/b/", H = 3600000, now = Date.now();
const store = new Map(); let reads = 0;
const put = (k, v, at) => store.set(k, { v: typeof v === "string" ? v : JSON.stringify(v), at });
const bucket = {
  get: async (k) => { if (k.startsWith(P)) reads++; const o = store.get(k); return o ? { text: async () => o.v, json: async () => JSON.parse(o.v), uploaded: new Date(o.at) } : null; },
  put: async (k, v) => { put(k, v, Date.now()); return {}; }, delete: async (k) => { store.delete(k); }, head: async () => null,
  list: async (o) => ({ objects: [...store.keys()].filter((k) => k.startsWith(o.prefix)).sort().map((key) => ({ key, uploaded: new Date(store.get(key).at) })), truncated: false })
};
const rec = (id, ev, ko, result) => ({ id, eventId: ev, league: "acb", eventDateMs: ko, markets: [{ marketKey: "ft", result: result || null }] });
for (let i = 0; i < 40; i++) put(P + "done" + i, rec("done" + i, String(1000 + i), now - 90 * H, "WIN"), now - 80 * H);
put(P + "open1", rec("open1", "501", now - 5 * H), now - 30 * H);
put(P + "open2", rec("open2", "502", now - 2.2 * H), now - 30 * H);
put(P + "future", rec("future", "503", now + 5 * H), now - 30 * H);
put(P + "nokick", { id: "nokick", eventId: "504", league: "acb", eventDateMs: null, markets: [{ marketKey: "ft" }] }, now - 30 * H);
const mem = new Map();
const state = { storage: { get: async (k) => mem.get(k), put: async (k, v) => { mem.set(k, JSON.parse(JSON.stringify(v))); }, delete: async (k) => mem.delete(k), setAlarm: async () => {}, getAlarm: async () => null, list: async () => new Map() }, blockConcurrencyWhile: async (f) => f(), waitUntil() {} };
let answer = () => ({ status: 200, body: "{}" }), asked = [];
globalThis.fetch = async (u) => { asked.push(String(u)); const a = answer(String(u)); return new Response(a.body, { status: a.status }); };
const g = new SportyBetGate(state, { BRAIN_BUCKET: bucket });
await g.ready;
g.settleCfg = { enabled: true, userKey: U, gapMs: 20000 };
const scanAll = async (t) => { await g.settleScanStart(t); let n = 0; while (g.settleSt.phase === "scan" && n++ < 400) await g.settleScanStep(g.settleSt, t); };
await scanAll(now);
ok("first pass finds both finished games, also one that ended a little over 2 h after tip-off", JSON.stringify(g.settleSt.queue.map((q) => q.i).sort()) === '["501","502"]', JSON.stringify(g.settleSt.queue));
ok("open and future games are remembered; settled ones and one without a kickoff are not", JSON.stringify([...g.settleSt.openIds].sort()) === '["future","open1","open2"]', JSON.stringify(g.settleSt.openIds));
reads = 0; g.settleSt.queue = []; await scanAll(now + H);
ok("the next pass reads only the open records, not all of them", reads === 3 && g.settleSt.queue.length === 2, "reads " + reads);
put(P + "fresh", rec("fresh", "505", now - 3 * H), now + H);
await scanAll(now + 2 * H);
ok("a record saved since the last pass is read", g.settleSt.queue.some((q) => q.i === "505"), JSON.stringify(g.settleSt.queue));
/* found on 30 Dec 2026: the page of a finished game had the score but no quarters; the server kept it like that, and every pick on a quarter waited for ever */
{ const T = { home: { name: "A" }, away: { name: "B" } }, per = { p1: { home: 24, away: 19 }, p2: { home: 21, away: 20 }, p3: { home: 20, away: 18 }, p4: { home: 19, away: 27 } }, info = (o) => ({ status: 200, body: JSON.stringify({ doc: [{ data: { match: Object.assign({ _id: 700, teams: T, matchstatus: "result", status: { _id: 110 }, result: { home: 89, away: 97 }, periods: null }, o) } }] }) }), card = (r) => ({ status: 200, body: JSON.stringify({ doc: [{ data: { _id: 700, result: r, periods: per } }] }) });
  const ask = async (o, second) => { asked = []; answer = (u) => (/stats_match_get/.test(u) ? second : info(o)); const r = await g.settleFetchSr("700"); return [r.ok, !!(r.payload && r.payload.periods && r.payload.periods.p2), asked.length].join(); };
  const got = [await ask({}, card({ home: 89, away: 97 })), await ask({}, card({ home: 80, away: 97 })), await ask({}, { status: 500, body: "" }), await ask({ periods: per }, card({ home: 89, away: 97 }))];
  ok("a finished game without quarters gets them from its match card, only at the same score, and else the final alone is kept", got.join(" ") === "true,true,2 true,false,2 true,false,2 true,true,1", got.join(" ")); }
/* not over yet */
g.settleSt.queue = [{ i: "501", l: "acb", k: now - 5 * H, a: 0 }]; g.settleSt.dead = {};
answer = () => ({ status: 200, body: JSON.stringify({ doc: [{ data: { match: { teams: { home: {}, away: {} }, matchstatus: "live", status: { _id: 5 } } } }] }) });
let t = now; for (let i = 0; i < 12; i++) { await g.settleFetchStep(g.settleSt, t, g.settleCfg); t += 16 * 60000; }
ok("a game still being played keeps all its attempts and stays in line", g.settleSt.queue.length === 1 && g.settleSt.queue[0].a === 0 && !g.settleSt.dead["501"], JSON.stringify(g.settleSt.queue));
asked = []; const n0 = g.settleSt.queue[0].n; await g.settleFetchStep(g.settleSt, n0 - 1000, g.settleCfg);
ok("it is not asked again before its waiting time", asked.length === 0, String(asked.length));
/* a source that fails */
g.settleSt.queue = [{ i: "502", l: "acb", k: now - 5 * H, a: 0 }]; answer = () => ({ status: 503, body: "" });
await g.settleFetchStep(g.settleSt, now, g.settleCfg); const w1 = g.settleSt.queue[0].n - now;
await g.settleFetchStep(g.settleSt, now + w1, g.settleCfg); const w2 = g.settleSt.queue[0].n - now - w1;
ok("a failed lookup waits longer each time instead of using up every attempt in minutes", g.settleSt.queue[0].a === 2 && w2 > w1, w1 + " " + w2);
/* a waiting game must not hold up the next one */
g.settleSt.queue = [{ i: "502", l: "acb", k: now - 5 * H, a: 1, n: now + H }, { i: "501", l: "acb", k: now - 5 * H, a: 0 }];
answer = () => ({ status: 200, body: JSON.stringify({ doc: [{ data: { match: { teams: { home: {}, away: {} }, matchstatus: "result", status: { _id: 100 }, result: { home: 80, away: 70 } } } }] }) });
asked = []; await g.settleFetchStep(g.settleSt, now, g.settleCfg); const stored = JSON.parse((store.get("learn/" + U + "/settle/501") || { v: "{}" }).v);
ok("it asked for this game and stored this game's score", asked.some((u) => u.includes("event=501")) && asked.some((u) => u.endsWith("match_info/501")) && stored.eventId === "501" && stored.source === "sportradar" && stored.payload.result.home === 80 && stored.payload.result.away === 70, JSON.stringify([asked, stored]).slice(0, 400));
ok("a finished game behind a waiting one is stored", store.has("learn/" + U + "/settle/501") && g.settleSt.queue.length === 1 && g.settleSt.queue[0].i === "502", JSON.stringify(g.settleSt.queue));
/* round 2, group 41: only the game that was asked for, a full list forgets nothing, broken notes, one refusal once */
{ const SR = (m) => ({ status: 200, body: JSON.stringify({ doc: [{ data: { match: Object.assign({ _id: 700, teams: { home: { name: "Real Madrid" }, away: { name: "Barcelona" } }, _dt: { uts: (now - 5 * H) / 1000 }, matchstatus: "result", status: { _id: 100 }, result: { home: 80, away: 70 } }, m) } }] }) });
  const q = () => ({ i: "700", l: "euroleague", k: now - 5 * H, a: 0, h: "Real Madrid", w: "FC Barcelona" }), one = async (m, item) => { g.settleSt.queue = [item || q()]; store.delete("learn/" + U + "/settle/700"); answer = () => SR(m); await g.settleFetchStep(g.settleSt, now, g.settleCfg); return store.has("learn/" + U + "/settle/700"); };
  const r = []; for (const m of [{}, { _id: 701 }, { teams: { home: { name: "Lakers" }, away: { name: "Celtics" } } }, { _dt: { uts: now / 1000 + 9e5 }, teams: { home: { name: "Real Betis" }, away: { name: "Celtics" } } }, { _dt: { uts: now / 1000 + 9e5 } }, { result: { home: "", away: 70 } }, { result: { home: "98", away: "101" } }, { result: { home: -1, away: 70 } }, { result: { home: true, away: 70 } }]) r.push(await one(m));
  ok("only the game that was asked for, with two whole scores", JSON.stringify(r) === "[true,false,false,false,true,false,true,false,false]", JSON.stringify(r));
  ok("an old note without names still works", await one({}, { i: "700", l: "euroleague", k: now - 5 * H, a: 0 }));
  put("learn/" + U + "/settle/700", { v: 1, source: "sportradar", eventId: "700", payload: { _id: 5, teams: {}, result: { home: 1, away: 2 } } }, now); g.settleSt.queue = [q()]; answer = () => SR({}); await g.settleFetchStep(g.settleSt, now, g.settleCfg);
  ok("a wrong result that was taken before is replaced", JSON.parse(store.get("learn/" + U + "/settle/700").v).payload._id === 700);
  /* #189 */
  for (const k of [...store.keys()]) store.delete(k); mem.delete("settle_left"); for (let i = 0; i < 700; i++) put(P + "f" + i, rec("f" + i, String(20000 + i), now - (300 + i / 100) * H), now - 30 * H); g.settleSt = null; await scanAll(now);
  const first = new Set(g.settleSt.queue.map((x) => x.i)), left = (mem.get("settle_left") || []).length; g.settleSt.queue = []; await scanAll(now + H); const second = g.settleSt.queue.filter((x) => !first.has(x.i)).length;
  ok("what did not fit comes in the next round", first.size === 600 && left === 100 && second === 100, [first.size, left, second].join());
  /* #667 */
  g.settleSt = { phase: "scan", scanIds: "x", scanCursor: "bad", queue: null, counts: null, dead: [] }; g.settleCfg = { enabled: true, userKey: U, gapMs: 20000 }; store.set("maintenance", {}); await g.settleTick(); const st = g.settleSt; ok("broken notes are put right", Array.isArray(st.queue) && st.counts && !Array.isArray(st.counts) || st.phase === "scan", JSON.stringify(st).slice(0, 200));
  /* #188 #664 #665 */
  const op = async (o) => (await g.fetch(new Request("https://g/", { method: "POST", body: JSON.stringify(o) }))).json(); g.repCfg = { enabled: true, userKey: U }; const diag = JSON.stringify(await op({ op: "diag" })); ok("the name is covered", !diag.includes(U) && diag.includes("<redacted>"), diag.slice(0, 200));
  let free; const list = state.storage.list; state.storage.list = () => new Promise((res) => { free = () => res(new Map()); }); const slow = op({ op: "storageInventory" }); await new Promise((res) => setTimeout(res, 20)); const quick = await Promise.race([op({ op: "state" }), new Promise((res) => setTimeout(() => res(null), 500))]); free(); state.storage.list = list; ok("nothing waits for the list of the store", !!quick && (await slow).ok === true);
  g.consec = 0; g.countedReports = {}; const rep = (s) => op({ op: "report", key: "k1", kind: "event", rateLimited: true, httpStatus: 429, upstreamRequestStartEpochMs: s, upstreamResponseEndEpochMs: s + 5 }); await rep(now); await rep(now); const c1 = g.consec; await rep(now + 1000); ok("the same refusal counts once", c1 === 1 && g.consec === 2, c1 + " " + g.consec);
  /* #668 #669 the repair of the records */
  for (const k of [...store.keys()]) store.delete(k); for (const k of [...mem.keys()]) mem.delete(k); put(P + "bad", "{not json", now - H); put(P + "good", rec("good", "31", now - 9 * H, "WIN"), now - H); g.repSt = null; g.repCfg = { enabled: true, userKey: U, gapMs: 10000 }; g.settleCfg = { enabled: false, set: true, userKey: U };
  const run = async () => { for (let i = 0; i < 12 && g.repSt.phase !== "done"; i++) { g.repSt.lastTickAt = 0; await g.repairTick(); } }; await g.repairRescan(now); const q1 = g.repSt.queue.slice().sort(); const sput = state.storage.put; let fails = 1; state.storage.put = async (k, v) => { if (String(k).startsWith("rep:idx/") && fails-- > 0) throw new Error("full"); return sput(k, v); }; await run(); state.storage.put = sput; const cnt = g.repSt.counts;
  await g.repairRescan(now); const q2 = g.repSt.queue.slice(); put(P + "bad", rec("bad", "32", now - 9 * H, "WIN"), now + H); await g.repairRescan(now); const q3 = g.repSt.queue.slice();
  ok("a record that is tried again is counted once", cnt.indexed === 1 && cnt.twinsWritten === 1, JSON.stringify(cnt)); ok("a record that can not be read waits until it is written anew", q1.join() === "bad,good" && q2.join() === "" && q3.join() === "bad", JSON.stringify([q1, q2, q3]));
}
console.log(`bb settle-server tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
