/* The audit of 24 Dec 2026, server and tools: a game counts once, results are read when they come, a failed read is no loss, and the reports count the right team. Test data only, no network.
   Run: node tests/bb-audit-server.test.mjs */
import fs from "fs"; import { readSplit } from "../tools/split-text.mjs"; import { createRequire } from "module"; import { SportyBetGate } from "../new-worker.js"; import { playedBets } from "../tools/ratings-job.mjs"; import { look } from "../tools/book-check.mjs";
const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js"), T = require("../shared/bb-teams.js"), rd = (f) => readSplit(f, true), H = 36e5, now = Date.now();
let pass = 0, fail = 0; const eq = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) pass++; else { fail++; console.log("  FAIL " + n + " — " + JSON.stringify(a).slice(0, 700)); } };
const U = "TEST_USER_KEY_1", P = "learn/" + U + "/b/", R = "learn/" + U + "/r/", store = new Map(), mem = new Map(); let refuse = new Set();
const put = (k, v, at) => store.set(k, { v: typeof v === "string" ? v : JSON.stringify(v), at });
const bucket = { get: async (k) => { if (refuse.has(k)) throw new Error("away"); const o = store.get(k); return o ? { text: async () => o.v, json: async () => JSON.parse(o.v) } : null; }, put: async (k, v) => { put(k, v, Date.now()); return {}; }, delete: async (k) => { store.delete(k); }, head: async () => null,
  list: async (o) => ({ objects: [...store.keys()].filter((k) => k.startsWith(o.prefix)).sort().map((key) => ({ key, uploaded: new Date(store.get(key).at) })), truncated: false }) };
const state = { storage: { get: async (k) => mem.get(k), put: async (k, v) => { mem.set(k, JSON.parse(JSON.stringify(v))); }, delete: async (k) => mem.delete(k), setAlarm: async () => {}, getAlarm: async () => null, list: async (o) => new Map([...mem].filter(([k]) => k.startsWith((o && o.prefix) || ""))) }, blockConcurrencyWhile: async (f) => f(), waitUntil() {} };
globalThis.fetch = async () => new Response("{}", { status: 200 });
const g = new SportyBetGate(state, { BRAIN_BUCKET: bucket }); await g.ready;
/* 94, 110, 111: the server's own last five */
const rec = (i, a, b, no) => ({ id: "g" + i + (no ? "_" + no : ""), eventId: "e" + i, league: "nba", eventDateMs: now - (13 - i) * 24 * H, capturedAtMs: now - (13 - i) * 24 * H - H, teamAId: "1", teamAName: "One", teamBId: String(50 + i), teamBName: "T" + i, roleA: "home", markets: [{ id: "a", marketKey: "team_a", actualValue: a }, { id: "b", marketKey: "team_b", actualValue: b }] });
const listOf = () => { const s = mem.get("rep:idx/nba"), l = s && s.nba && s.nba.t["nba:id:1"]; return l ? l.map((x) => x[1]) : null; };
g.repCfg = { enabled: true, userKey: U, gapMs: 20000 }; mem.set("rep:idx/nba", { t: {}, nba: { t: { "nba:id:1": [[now, 55, 44, "old"]] } } });
const src = rd("new-worker.js"), cut = (n) => { const i = src.indexOf("function " + n + "("), a = src.lastIndexOf("async ", i) === i - 6 ? i - 6 : i; return src.slice(a, src.indexOf("\n}\n", i) + 2); };
const run = async () => { await g.repairRescan(Date.now()); const q = g.repSt.queue.length, M = new Function("SB_REPAIR_SHARD_KEEP", ["sbRepNormLg", "sbRepTeamKey", "sbRepShardAddGame", "sbRepAddBatchGames"].map(cut).join("\n") + "\nreturn sbRepAddBatchGames;")(40); for (const id of g.repSt.queue) { const b = JSON.parse(store.get(P + id).v), s = await g.repShardGet("nba"); M(s, b); await state.storage.put("rep:idx/nba", s); put(R + id, b, Date.now()); } return q; };
for (let i = 0; i < 12; i++) { put(P + "g" + i, rec(i, null, null), now - 20 * H); if (i < 4) { put(P + "g" + i + "_x", rec(i, null, null, "x"), now - 20 * H); put(P + "g" + i + "_y", rec(i, null, null, "y"), now - 20 * H); } }
eq("before the results: everything is read once, the old list is gone and no game stands as 0", [await run(), listOf()], [20, null]);
eq("nothing new, nothing read", await run(), 0);
for (const [k, o] of [...store]) if (k.startsWith(P)) { const b = JSON.parse(o.v), i = Number(b.eventId.slice(1)); b.markets[0].actualValue = 90 + i; b.markets[1].actualValue = 80 + i; put(k, b, Date.now() + 5000); }
eq("with the results each game counts once, the newest first", [await run(), listOf()], [20, [101, 100, 99, 98, 97, 96, 95, 94, 93, 92, 91, 90]]);
/* 146: an open prediction that could not be read once stays on the list */
{ store.clear(); put(P + "a", { id: "a", eventId: "7", league: "acb", eventDateMs: now + H, markets: [{ marketKey: "ft" }] }, now - 30 * H); g.settleCfg = { enabled: true, userKey: U, gapMs: 20000 };
  const scan = async (t) => { await g.settleScanStart(t); let n = 0; while (g.settleSt.phase === "scan" && n++ < 400) await g.settleScanStep(g.settleSt, t); }; await scan(now); refuse.add(P + "a"); await scan(now + H); const kept = [...g.settleSt.openIds]; refuse = new Set(); await scan(now + 5 * H);
  eq("a failed read is no loss", [kept, g.settleSt.queue.map((q) => q.i)], [["a"], ["7"]]); }
/* 140, 142: the price and the line of the right team and market */
const pb = (m, side, line, actual, back) => { const x = playedBets([{ eventKey: "e", market: m, side, line, actual, decision: "PLAY", capturedAtMs: 1, eventMs: 2, qualityReasons: back ? ["home_away_reversed_warning"] : [] }])[0]; return [x.k, x.side, x.line, x.won]; };
eq("a pick with the teams turned round asks for the right price", [pb("team_a", "OVER", 80.5, 85), pb("team_a", "OVER", 80.5, 85, true), pb("handicap", "TEAM_A", -3.5, 5), pb("handicap", "TEAM_A", -3.5, 5, true), pb("handicap", "TEAM_B", -3.5, 5, true), pb("ft", "UNDER", 160.5, 150, true)], [["team_a", 1, 80.5, 1], ["team_b", 1, 80.5, 1], ["handicap", 1, -3.5, 1], ["handicap", -1, 3.5, 0], ["handicap", 1, 3.5, 0], ["ft", -1, 160.5, 0]]);
{ const a = (id) => ({ data: { markets: [{ id, specifier: "total=110.5" }] } }), r = { markets: [{ marketKey: "h1", pick: "OVER 110.5", line: 110.5 }] }; eq("a line counts only in its own market", [look(r, a("227")).line, look(r, a("68")).line], [0, 1]); }
eq("the reports about lines of totals leave handicaps out, and a handicap's miss has the right sign", [rd("tools/record-job.mjs").includes('r.settled && r.market !== "handicap"'), rd("tools/backtest-job.mjs").includes('r.actual - (r.market === "handicap" ? -r.line : r.line)')], [true, true]);
/* 137, 154: the reasons of refused picks, and the text of the lowest win rate */
const why = ["H2H_SUPPORT_FAIL — 3 of 10 do not meet the support threshold", "FORM_FAIL 4/10", "auto-paused: 12 losses", "no bookmaker line", "market line missing", "OMEGA trap 62%", "h2 not eligible in this league", "edge 1.2 pts below required 4", "grade C", "Only 4 games, insufficient data", "home away reversed", "Validated trap"];
eq("each reason in its own group", E.NO_PLAY_CATEGORIES ? why.map((w) => (E.NO_PLAY_CATEGORIES.find((c) => c.re.test(w)) || { id: "OTHER" }).id) : 0, ["MEETINGS_FORM", "MEETINGS_FORM", "AUTO_PAUSE", "LINE_MISSING", "LINE_MISSING", "BRAIN_VETO", "DISABLED_SCOPE", "THRESHOLD", "GRADE", "DATA_QUALITY", "IDENTITY", "BRAIN_VETO"]);
eq("the lowest win rate reads 55%", (E.policyMetrics([], 1).basis.match(/of ([\d.]+%)/) || [])[1], "55%");
/* 138 */
eq("Northeastern is not Northwestern", [T.sure("Northeastern Huskies", "Northwestern Wildcats"), T.sure("Northeastern", "Northwestern"), T.sure("Southeastern Louisiana", "Southwestern Louisiana"), T.teamScore("Bamberg", "Bamberger") > 0.9], [false, false, false, true]);
/* 143: what is over is gone */
eq("finished one-time jobs are gone", ["tools/tracker-migrate.mjs", ".github/workflows/account-cleanup.yml"].filter((f) => fs.existsSync(new URL("../" + f, import.meta.url))).concat(/body\.migrate/.test(src) ? ["migrate"] : [], /paused/i.test(rd("tools/r2-cleanup.py")) ? ["paused"] : []), []);
console.log((fail ? "FAIL" : "PASS") + " audit of 24 Dec, server and tools: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
