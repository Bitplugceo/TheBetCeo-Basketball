/* LOCKED NOTES of the second round: LOCKED #1518 (issue 821) */
/* The server reaches every finished game quickly: it re-reads only changed or still open records, a game that is not
   over yet keeps its attempts, and a failed lookup waits longer each time (test data only, no network). */
import { SportyBetGate } from "../new-worker.js";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
const U = "TEST_USER_KEY_1", P = "learn/" + U + "/b/", H = 3600000, now = Date.now();
const store = new Map(); let reads = 0;
const put = (k, v, at) => store.set(k, { v: typeof v === "string" ? v : JSON.stringify(v), at });
const bucket = {
  get: async (k) => { if (k.startsWith(P)) reads++; const o = store.get(k); return o ? { text: async () => o.v, json: async () => JSON.parse(o.v) } : null; },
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
console.log(`bb settle-server tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
