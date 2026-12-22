/* The tracker stays small, asks only for games that can be over, and removed picks never return. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { slim, plan, migrate } from "../tools/tracker-migrate.mjs";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), html = fs.readFileSync(path.join(root, "index.html"), "utf8");
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("FAIL " + n + (d ? " | " + d : "")); } };
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error("page part missing: " + a); return html.slice(i, j); };
const now = Date.now(), H = 36e5, iso = (h) => new Date(now + h * H).toISOString();
const base = (i, x) => ({ pickId: "p" + i, signature: "p" + i, eventId: "e" + i, league: "nba", homeTeam: "A" + i, awayTeam: "B" + i, marketKey: "game", side: "Over", line: 220.5, createdAt: iso(-50), eventDate: iso(-48), resultStatus: "win", grade: "A", edgePct: 5, actualScore: 230, ...x });
const heavy = { windowIdentities: { a: "x".repeat(3000) }, resolvedConfig: { b: "y".repeat(500) }, h2hCompetition: { c: "z".repeat(800) }, evPerUnit: 0.1, oppositePrice: 1.9, godsEyeMemory: { pace: 98, netA: 1, edgePct: 5, notes: "n".repeat(500) } };
const s1 = slim(base(1, heavy), now), p1 = slim(base(2, { ...heavy, resultStatus: "pending", eventDate: iso(5), createdAt: iso(-1), snapshot: { q: 1 } }), now), o1 = slim(base(3, { createdAt: iso(-200), eventDate: iso(-190), snapshot: { q: 1 } }), now);
ok("a settled pick drops its working data", JSON.stringify(s1).length < 500 && s1.line === 220.5 && s1.grade === "A" && s1.actualScore === 230 && s1.godsEyeMemory.pace === 98, String(JSON.stringify(s1).length));
ok("no price stays on a settled pick", !("evPerUnit" in s1) && !("oppositePrice" in s1)); ok("a pick that is still to play keeps everything", !!p1.windowIdentities && !!p1.snapshot); ok("an old settled pick has no line-up copy", !("snapshot" in o1));
/* results are asked for only when a game can be over */
const due = new Function("safeParseDate", cut("const BB_GAME_CAN_END_MS", "async function refreshTrackedPickResults") + "\nreturn { due: bbTrackerResultDue, asked: g_bbResultAskedAt };")((v) => Date.parse(v) || 0);
ok("a game that has not started is not asked for", !due.due({ eventId: "1", eventDate: iso(3) }, now) && !due.due({ eventId: "1", eventDate: iso(-0.5) }, now)); ok("a game that can be over is", due.due({ eventId: "1", eventDate: iso(-2.5) }, now));
due.asked.set("1", now - 6e4); ok("and not again a minute later", !due.due({ eventId: "1", eventDate: iso(-2.5) }, now) && due.due({ eventId: "1", eventDate: iso(-2.5) }, now, true));
/* the live clock */
const live = new Function("g_trackerState", "safeParseDate", "normalizeLeagueKey", "isTrackerSupportedLeague", "window", cut("function pendingTrackedEventIdsByLeague", "\n}\n") + "\n}\nreturn pendingTrackedEventIdsByLeague();")({ activePicks: [["1", 20], ["2", -1], ["3", -30]].map(([e, h]) => ({ eventId: e, league: "nba", resultStatus: "pending", eventDate: iso(h) })) }, (v) => Date.parse(v) || 0, (x) => x, () => true, {});
ok("the live clock follows only the game that is on", JSON.stringify([...live].map(([k, v]) => [k, [...v]])) === '[["nba",["2"]]]', JSON.stringify([...live].map(([k, v]) => [k, [...v]])));
/* a pick without a game date */
const stale = new Function("window", "safeParseDate", "BB_TRACKER_STALE_PENDING_DELETE_MS", cut("function bbTrackerRepairIsStalePending", "function bbTrackerRepairSweep") + "\nreturn bbTrackerRepairIsStalePending;")({ __bbSettlePassAt: 1 }, (v) => Date.parse(v) || 0, 36 * H);
ok("an open pick without a game date leaves after 36 hours", stale({ resultStatus: "pending", createdAt: iso(-40) }, now) && !stale({ resultStatus: "pending", createdAt: iso(-10) }, now)); ok("a settled pick never does", !stale({ resultStatus: "win", createdAt: iso(-400) }, now));
/* moving the tracker to small parts, on the real worker */
const mem = new Map(); let seq = 0;
const obj = (k) => { const e = mem.get(k); return e ? { key: k, etag: e.t, httpEtag: '"' + e.t + '"', size: e.v.length, uploaded: new Date(), customMetadata: {}, get body() { return new Response(e.v).body; }, text: async () => e.v, json: async () => JSON.parse(e.v), arrayBuffer: async () => new TextEncoder().encode(e.v).buffer } : null; };
const bucket = { get: async (k) => obj(k), head: async (k) => obj(k), delete: async (k) => { [].concat(k).forEach((x) => mem.delete(x)); }, list: async (o) => ({ objects: [...mem.keys()].filter((k) => k.startsWith(o && o.prefix || "")).sort().map(obj), truncated: false }),
  put: async (k, v, o) => { const e = mem.get(k), c = o && o.onlyIf, m = c && (c.etagMatches || (c.get && (c.get("If-Match") || "").replace(/"/g, ""))), nm = c && (c.etagDoesNotMatch || (c.get && c.get("If-None-Match"))); if (m && (!e || e.t !== m)) return null; if (nm && e && (nm === "*" || nm === e.t)) return null; mem.set(k, { v: typeof v === "string" ? v : new TextDecoder().decode(v), t: "t" + ++seq }); return obj(k); } };
const env = { BRAIN_BUCKET: bucket, CONFIG_KV: { get: async (k, t) => { const e = mem.get("kv/" + k); const v = e ? e.v : null; const j = t === "json" || t && t.type === "json"; return v && j ? JSON.parse(v) : v; }, put: async (k, v) => { mem.set("kv/" + k, { v: String(v), t: "t" + ++seq }); }, delete: async (k) => { mem.delete("kv/" + k); }, list: async () => ({ keys: [], list_complete: true }) } };
const state = { activePicks: [base(900, { resultStatus: "pending", eventDate: "", createdAt: iso(-24 * 80), line: null }), base(901, { resultStatus: "pending", eventDate: iso(8), createdAt: iso(-2) })], archivedPicks: Array.from({ length: 95 }, (_, i) => base(i, { ...heavy, createdAt: iso(-50 - i * 9) })) };
const pl = plan(state, now);
ok("each part is small", pl.posts.length > 3 && pl.posts.every((b) => b.picks.length <= 30 && JSON.stringify(b).length < 15e4 && new Set(b.picks.map((p) => p.createdAt.slice(0, 10))).size <= 2)); ok("the pick that can never settle is left out", pl.stale.length === 1 && pl.stale[0].pickId === "p900");
const W = (await import("../new-worker.js")).default, U = "TEST_USER_LIGHT_1";
mem.set("kv/tracker_state_v2:" + U, { v: JSON.stringify(state), t: "t0" }); mem.set("tracker_state_v2:" + U, { v: JSON.stringify(state), t: "t0" });
const req = async (p, b) => { const r = await W.fetch(new Request("https://w.test" + p, { method: b ? "POST" : "GET", headers: { "X-Engine-User": U, "Content-Type": "text/plain" }, body: b ? JSON.stringify(b) : undefined }), env, { waitUntil() {} }); return { s: r.status, j: await r.json().catch(() => null) }; };
const before = await req("/cloud-sync/v3/delta", { picks: pl.posts[0].picks });
const res = await migrate(state, async (b) => (await req("/cloud-sync/v3/delta", b)).j), after = await req("/cloud-sync/v3/manifest");
ok("without the move the server refuses small parts", before.s === 409, before.s + " " + JSON.stringify(before.j)); ok("every other pick is moved", res.picks === 96 && res.accepted === 96 && res.staleRemoved === 1, JSON.stringify(res));
ok("the phone sees the new form", after.s === 200 && !after.j.notMigrated && after.j.manifest?.stats?.total !== 0, JSON.stringify(after.j).slice(0, 160));
const back = await req("/cloud-sync/v3/delta", { picks: [{ ...state.activePicks[0], line: 1.5 }] });
ok("a removed pick cannot come back", !(back.j && back.j.accepted || []).some((x) => String(x.key || x) === "p900"), JSON.stringify(back.j).slice(0, 200));
{ const f = cut("function bbBrRepairLegacyActuals()", "return fixed;"); ok("reading old scores back uploads nothing", f.includes("touched.forEach(b => bbALPutBatch(b))") && !f.includes("bbALSaveBatch")); }
console.log(`bb tracker light tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
