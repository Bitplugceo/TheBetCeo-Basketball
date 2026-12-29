import "./no-pin-open.mjs";
/* LOCKED NOTES of the second round: LOCKED #1521 (issue 824) */
/* The tracker stays small, asks only for games that can be over, and removed picks never return. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), html = fs.readFileSync(path.join(root, "index.html"), "utf8");
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("FAIL " + n + (d ? " | " + d : "")); } };
const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error("page part missing: " + a); return html.slice(i, j); };
const slim = new Function(cut("const BB_TRACKER_SETTLED_DROP", "function ensureTrackedPickKeys") + "\nreturn bbTrackerSlimPick;")();
const now = Date.now(), H = 36e5, iso = (h) => new Date(now + h * H).toISOString();
const base = (i, x) => ({ pickId: "p" + i, signature: "p" + i, eventId: "e" + i, league: "nba", homeTeam: "A" + i, awayTeam: "B" + i, marketKey: "game", side: "Over", line: 220.5, createdAt: iso(-50), eventDate: iso(-48), resultStatus: "win", grade: "A", edgePct: 5, actualScore: 230, ...x });
const heavy = { windowIdentities: { a: "x".repeat(3000) }, resolvedConfig: { b: "y".repeat(500) }, h2hCompetition: { c: "z".repeat(800) }, evPerUnit: 0.1, oppositePrice: 1.9, godsEyeMemory: { pace: 98, netA: 1, edgePct: 5, notes: "n".repeat(500) } };
const s1 = slim(base(1, heavy), now), p1 = slim(base(2, { ...heavy, resultStatus: "pending", eventDate: iso(5), createdAt: iso(-1), snapshot: { q: 1 } }), now), o1 = slim(base(3, { createdAt: iso(-200), eventDate: iso(-190), snapshot: { q: 1 }, _hasSnap: true }), now);
ok("a settled pick drops its working data", JSON.stringify(s1).length < 500 && s1.line === 220.5 && s1.grade === "A" && s1.actualScore === 230 && s1.godsEyeMemory.pace === 98, String(JSON.stringify(s1).length));
ok("no price stays on a settled pick", !("evPerUnit" in s1) && !("oppositePrice" in s1)); ok("a pick that is still to play keeps everything", !!p1.windowIdentities && !!p1.snapshot); ok("an old settled pick has no line-up copy", !("snapshot" in o1));
/* results are asked for only when a game can be over */
const due = new Function("safeParseDate", cut("const BB_GAME_CAN_END_MS", "async function refreshTrackedPickResults") + "\nreturn { due: bbTrackerResultDue, asked: g_bbResultAskedAt };")((v) => Date.parse(v) || 0);
ok("a game that has not started is not asked for", !due.due({ eventId: "1", eventDate: iso(3) }, now) && !due.due({ eventId: "1", eventDate: iso(-0.5) }, now)); ok("a game that can be over is", due.due({ eventId: "1", eventDate: iso(-2.5) }, now));
due.asked.set("1", now - 6e4); ok("and not again a minute later", !due.due({ eventId: "1", eventDate: iso(-2.5) }, now) && due.due({ eventId: "1", eventDate: iso(-2.5) }, now, true));
/* the live clock */
const live = new Function("g_trackerState", "safeParseDate", "normalizeLeagueKey", "isTrackerSupportedLeague", "window", cut("function pendingTrackedEventIdsByLeague", "\n}\n") + "\n}\nreturn pendingTrackedEventIdsByLeague();")({ activePicks: [["1", 20], ["2", -1], ["3", -30]].map(([e, h]) => ({ eventId: e, league: "nba", resultStatus: "pending", eventDate: iso(h) })) }, (v) => Date.parse(v) || 0, (x) => x, () => true, {});
ok("the live clock follows only the game that is on", JSON.stringify([...live].map(([k, v]) => [k, [...v]])) === '[["nba",["2"]]]', JSON.stringify([...live].map(([k, v]) => [k, [...v]])));
/* a pick without a game date, and one whose result nobody has */
const seen = new Map(), stale = new Function("window", "safeParseDate", "BB_RESULT_SEEN", "bbResultKey", cut("const BB_TRACKER_STALE_ANSWERED_MS", "\n") + "\n" + cut("function bbTrackerRepairIsStalePending", "function bbTrackerRepairSweep") + "\nreturn bbTrackerRepairIsStalePending;")({ __bbSettlePassAt: 1 }, (v) => Date.parse(v) || 0, seen, (p) => p.k), open_ = (h, k) => stale({ resultStatus: "pending", createdAt: iso(-h), k }, now);
seen.set("ended", { at: now }); seen.set("early", { at: now - 95 * H });
ok("an open pick leaves 72 hours after its game when the source was asked long after it", open_(80, "ended") && !open_(60, "ended") && !open_(100, "early")); ok("and after seven days when the source never knew it, never without having asked", open_(24 * 8, "early") && !open_(24 * 8, "never asked"));
ok("a settled pick never does", !stale({ resultStatus: "win", createdAt: iso(-400), k: "ended" }, now));
/* the tracker in small parts, on the real worker */
const mem = new Map(); let seq = 0;
const obj = (k) => { const e = mem.get(k); return e ? { key: k, etag: e.t, httpEtag: '"' + e.t + '"', size: e.v.length, uploaded: new Date(), customMetadata: {}, get body() { return new Response(e.v).body; }, text: async () => e.v, json: async () => JSON.parse(e.v), arrayBuffer: async () => new TextEncoder().encode(e.v).buffer } : null; };
const bucket = { get: async (k) => obj(k), head: async (k) => obj(k), delete: async (k) => { [].concat(k).forEach((x) => mem.delete(x)); }, list: async (o) => ({ objects: [...mem.keys()].filter((k) => k.startsWith(o && o.prefix || "")).sort().map(obj), truncated: false }),
  put: async (k, v, o) => { const e = mem.get(k), c = o && o.onlyIf, m = c && (c.etagMatches || (c.get && (c.get("If-Match") || "").replace(/"/g, ""))), nm = c && (c.etagDoesNotMatch || (c.get && c.get("If-None-Match"))); if (m && (!e || e.t !== m)) return null; if (nm && e && (nm === "*" || nm === e.t)) return null; mem.set(k, { v: typeof v === "string" ? v : new TextDecoder().decode(v), t: "t" + ++seq }); return obj(k); } };
const env = { BRAIN_BUCKET: bucket, CONFIG_KV: { get: async (k, t) => { const e = mem.get("kv/" + k); const v = e ? e.v : null; const j = t === "json" || t && t.type === "json"; return v && j ? JSON.parse(v) : v; }, put: async (k, v) => { mem.set("kv/" + k, { v: String(v), t: "t" + ++seq }); }, delete: async (k) => { mem.delete("kv/" + k); }, list: async () => ({ keys: [], list_complete: true }) } };
const picks = [base(900, { resultStatus: "pending", eventDate: iso(-2) }), base(901, { resultStatus: "pending", eventDate: iso(8), createdAt: iso(-2) })];
const W = (await import("../new-worker.js")).default, U = "TEST_USER_LIGHT_1";
const req = async (p, b) => { const r = await W.fetch(new Request("https://w.test" + p, { method: b ? "POST" : "GET", headers: { "X-Engine-User": U, "Content-Type": "text/plain" }, body: b ? JSON.stringify(b) : undefined }), env, { waitUntil() {} }); return { s: r.status, j: await r.json().catch(() => null) }; };
const first = await req("/cloud-sync/v3/delta", { picks }), gone = await req("/cloud-sync/v3/delta", { picks: [], deletes: [{ key: "p900", day: picks[0].createdAt.slice(0, 10) }] }), after = await req("/cloud-sync/v3/manifest");
ok("two picks are taken and one is removed", first.s === 200 && first.j.accepted.length === 2 && gone.s === 200 && after.s === 200 && after.j.stats?.total === 1 && after.j.tomb.includes("p900"), JSON.stringify([first.j, gone.j, after.j]).slice(0, 300));
const back = await req("/cloud-sync/v3/delta", { picks: [{ ...picks[0], line: 1.5 }] });
ok("a removed pick cannot come back", !(Array.isArray(back.j && back.j.accepted) ? back.j.accepted : []).some((x) => String(x.key || x) === "p900") && !(Number(back.j && back.j.accepted) > 0), JSON.stringify(back.j).slice(0, 200));
mem.clear(); mem.set("kv/tracker_state_v2:" + U, { v: JSON.stringify({ activePicks: picks, archivedPicks: [] }), t: "t0" }); mem.set("tracker_state_v2:" + U, { v: JSON.stringify({ activePicks: picks, archivedPicks: [] }), t: "t0" });
ok("nothing gets past the old form any more", (await req("/cloud-sync/v3/delta", { migrate: true, picks })).s === 409);
{ const f = cut("function bbBrRepairLegacyActuals()", "return fixed;"); ok("reading old scores back uploads nothing", f.includes("touched.forEach(b => bbALPutBatch(b))") && !f.includes("bbALSaveBatch")); }
console.log(`bb tracker light tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
