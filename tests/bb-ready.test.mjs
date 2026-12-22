/* The ready predictions on their way to the app: which record counts, what stands in the file, what a broken storage may not do, and how the server hands the file out.
   Synthetic data only. */
import { createRequire } from "module"; import { newest, readyRow, pack, unpack, readSlate, once } from "../tools/ready-job.mjs"; import { reasonOf } from "../tools/slate-report.mjs";
const C = createRequire(import.meta.url)("../shared/bb-compact.js"), H = 36e5, now = Date.parse("2026-12-22T17:00:00Z");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 400))); } };
const m = (over = {}) => Object.assign({ id: "m1", marketKey: "ft", line: 220.5, projection: 215, pick: "UNDER 220.5", reason: "", features: { big: "y".repeat(500) } }, over);
const rec = (id, over = {}) => Object.assign({ id, league: "nba", homeTeam: "Alpha", awayTeam: "Beta", eventId: "sr:match:1", eventDateMs: now + 5 * H, capturedAtMs: now - H, shadowSlate: true, markets: [m()] }, over);
const NOPLAY = (reason) => [m({ pick: "NO PLAY", reason })], FAULT = "NO PLAY — INCOMPLETE VERIFIED L10: Beta: BBLast10 store read-back failed";

/* what is a fault and what is an answer */
ok("a stored-window, competition, head-to-head or fetch fault is a fault", [FAULT, "NO PLAY — competition identity unverified (season window)", "H2H_PROVIDER_INCOMPLETE", "Bookmaker lines were not loaded for this game", "stats could not be read", "request timed out"].every(C.technical));
ok("an edge that is too small, a pause, a trap or too few games is an answer", ["Edge 2.1 below required 5", "Automatic pause: NCAA Team B", "Trap block", "INCOMPLETE VERIFIED L10: Beta (9/10)", "Quarter markets unavailable", ""].every((t) => !C.technical(t)), ["Edge 2.1 below required 5", "Quarter markets unavailable"].map(C.technical));
ok("a record is broken only without any pick and with a fault", C.broken(rec("a", { markets: NOPLAY(FAULT) })) && !C.broken(rec("a", { markets: [m(), ...NOPLAY(FAULT)] })) && !C.broken(rec("a", { markets: NOPLAY("Edge 1 below required 5") })) && !C.broken({}));
ok("the report calls the same things technical", reasonOf(NOPLAY(FAULT)[0], {})[1] === true && reasonOf(NOPLAY("Edge 2.1 below required 5")[0], {})[1] === false && reasonOf(NOPLAY("NO PLAY — INCOMPLETE VERIFIED L10: Beta (9/10)")[0], {})[1] === false);

/* which record of a game counts */
const pickIds = (rows) => newest(rows, now).map((b) => b.id).join();
ok("the newest record of a game counts", pickIds([rec("old", { capturedAtMs: now - 5 * H }), rec("new", { eventId: "other-number", homeTeam: "BETA", awayTeam: "Álpha", eventDateMs: now + 5 * H + 6e4 })]) === "new");
ok("a newer fault never hides an older real answer", pickIds([rec("real", { capturedAtMs: now - 5 * H, markets: NOPLAY("Edge 1 below required 5") }), rec("fault", { markets: NOPLAY(FAULT) })]) === "real");
ok("a record with a line goes before one without", pickIds([rec("line", { capturedAtMs: now - 5 * H }), rec("none", { markets: [m({ line: null, pick: "NO PLAY" })] })]) === "line");
ok("a second game of the same teams another day stays its own game", newest([rec("d1"), rec("d2", { eventDateMs: now + 30 * H })], now).length === 2);
ok("games that started are gone, the next one stands first", pickIds([rec("late", { homeTeam: "C", eventDateMs: now + 9 * H }), rec("past", { eventDateMs: now - 1 }), rec("soon")]) === "soon,late");

/* the file */
const withInputs = rec("in", { homeTeam: "C", fastInputs: { verified: true, at: now - H, fields: { x: 1 } }, autoTrackedPicks: [{ pick: "UNDER 220.5", autoPick: true }], modelInputs: { huge: "z".repeat(5000) } }), small = readyRow(withInputs, now);
ok("a ready row is small, keeps its picks for the tracker and marks its checked inputs", small.compact === 1 && !small.modelInputs && !small.fastInputs && small.readyInputs === now - H && small.autoTrackedPicks.length === 1 && small.markets[0].pick === "UNDER 220.5" && !small.markets[0].features.big, small);
ok("refused inputs leave no mark", readyRow(rec("x", { fastInputsRejected: { at: now } }), now).readyInputs === undefined && !("fastInputsRejected" in readyRow(rec("x", { fastInputsRejected: { at: now } }), now)));
const file = unpack(pack([small, readyRow(rec("b"), now)], now)); ok("the file gives back what was packed", file.head.v === 1 && file.head.at === now && file.head.n === 2 && file.rows.length === 2 && file.rows[1].id === "b", file.head);

/* the job on a made-up storage */
function world(files, broken = 0) {
  const w = { files: Object.assign({}, files), at: {}, saved: [], n: 0 };
  w.store = { list: async (p, meta) => Object.keys(w.files).filter((k) => k.startsWith(p)).map((k) => (meta ? { key: k, at: w.at[k] || 1, size: 1 } : k)), json: async (k) => { if (/\/b\//.test(k) && w.n++ < broken) throw new Error("storage answered 500"); return w.files[k] === undefined ? null : w.files[k]; }, remove: async (k) => delete w.files[k], raw: async (k, b) => { w.files[k] = b; w.saved.push(k); }, save: async (k, v) => { w.files[k] = v; w.saved.push(k); } };
  return w;
}
const U = "user-1", base = "learn/" + U + "/", T = Date.now(), dayOf = (t) => new Date(t).toISOString().slice(0, 10), slate = (list) => { const f = {}; for (const b of list) { f[base + "b/" + b.id] = b; f[base + "shadow-index/" + dayOf(b.eventDateMs) + "/" + b.id + ".json"] = {}; } return f; };
const live = (id, over) => rec(id, Object.assign({ eventDateMs: T + 5 * H, capturedAtMs: T - H, homeTeam: "H" + id }, over)), list = [live("g1"), live("g2", { fastInputs: { verified: true, at: T - H, fields: { a: 1 } } }), live("dead"), live("gone")];
const w1 = world(Object.assign(slate(list), { [base + "tombstones.json"]: ["dead"], [base + "retired.json"]: { ids: ["gone"] }, [base + "ready/in/oldgame.json.gz"]: {}, [base + "shadow-index/" + dayOf(T) + "/_backfill.json"]: {} }));
const read = await readSlate(w1.store, U, T, 4); ok("deleted and retired records are left out", read.rows.map((b) => b.id).sort().join() === "g1,g2" && !read.bad.length, read.rows.map((b) => b.id));
await once(w1.store, true, U); const all = w1.files[base + "ready/all.json.gz"], got = all && unpack(all);
ok("the job writes one file with both games", got && got.rows.length === 2 && got.head.n === 2, got && got.head);
ok("checked inputs lie beside it, those of past games are taken away", !!w1.files[base + "ready/in/g2.json.gz"] && !w1.files[base + "ready/in/g1.json.gz"] && !(base + "ready/in/oldgame.json.gz" in w1.files), w1.saved);
const again = live("g2", { capturedAtMs: T - 1000, fastInputs: { verified: true, at: T - 1000, fields: { a: 2 } } }); w1.files[base + "b/g2"] = again; await once(w1.store, true, U);
ok("a game that was predicted again gets its new inputs", w1.files[base + "ready/in/g2.json.gz"].at === T - 1000, w1.files[base + "ready/in/g2.json.gz"]);
const w2 = world(slate(Array.from({ length: 10 }, (_, i) => live("x" + i))), 4); w2.files[base + "ready/all.json.gz"] = "yesterday's file"; let threw = ""; await once(w2.store, true, U).catch((e) => { threw = String(e.message); });
ok("a storage that fails keeps the file that stands there", /could not be read/.test(threw) && w2.files[base + "ready/all.json.gz"] === "yesterday's file", threw);
const w4 = world(slate([live("m1"), live("m2")])), seen = new Map(); await readSlate(w4.store, U, T, 4, seen); w4.n = 0; const twice = await readSlate(w4.store, U, T, 4, seen), quiet = w4.n; w4.at[base + "shadow-index/" + dayOf(T + 5 * H) + "/m1.json"] = 2; w4.files[base + "b/m1"] = live("m1", { capturedAtMs: T }); const third = await readSlate(w4.store, U, T, 4, seen);
ok("a repeated look reads only what changed", twice.rows.length === 2 && quiet === 0 && w4.n === 1 && third.rows.find((b) => b.id === "m1").capturedAtMs === T, [quiet, w4.n]);
const w3 = world({ [base + "ready/all.json.gz"]: "x" }); await once(w3.store, false, U); ok("a dry run writes nothing", !w3.saved.length);

/* the server hands the file out as it is */
const W = (await import("../new-worker.js")).default, objects = new Map(), etag = "0123456789abcdef0123456789abcdef";
const BUCKET = { reads: [], async get(k, o) { this.reads.push(k); if (!objects.has(k)) return null; const same = o && o.onlyIf && o.onlyIf.etagDoesNotMatch === etag; return same ? { etag } : { etag, body: objects.get(k), text: async () => { throw new Error("the file was read"); }, json: async () => { throw new Error("the file was read"); } }; }, async put() {}, async list() { return { objects: [] }; }, async delete() {} };
const user = "ready-user-123456", ask = async (q) => { const r = await W.fetch(new Request("https://worker.test/learn-sync/v1/ready" + q, { headers: { "X-Engine-User": user } }), { BRAIN_BUCKET: BUCKET }, { waitUntil() {} }); return r; };
let r = await ask(""); ok("nothing ready yet is said plainly", r.status === 404 && (await r.json()).error === "nothing_ready", r.status);
const key = BUCKET.reads.find((k) => /ready\/all\.json\.gz$/.test(k)); ok("it looks where the job writes", /^learn\/.+\/ready\/all\.json\.gz$/.test(String(key)), BUCKET.reads);
objects.set(key, all); objects.set(key.replace("all.json.gz", "in/g2.json.gz"), pack([], T));
r = await ask(""); const body = Buffer.from(await r.arrayBuffer()); ok("the file arrives untouched, with its tag", r.status === 200 && body.equals(all) && r.headers.get("X-Ready-Tag") === etag && /X-Ready-Tag/i.test(r.headers.get("Access-Control-Expose-Headers") || "") && !/json/.test(r.headers.get("content-type")), [r.status, body.length]);
r = await ask("?have=" + etag); ok("a device that has this file gets only a short answer", r.status === 200 && (await r.json()).same === true);
r = await ask("?have=" + "f".repeat(32)); ok("a device with an older file gets the new one", r.status === 200 && Buffer.from(await r.arrayBuffer()).equals(all));
r = await ask("?id=g2"); ok("the inputs of one game are handed out by the record's name", r.status === 200 && (await r.arrayBuffer()).byteLength > 0); r = await ask("?id=../../secret"); ok("another name is refused", r.status === 400);
console.log("Ready predictions tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
