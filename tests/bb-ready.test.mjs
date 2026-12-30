import "./no-pin-open.mjs";
/* The ready predictions on their way to the app: which record counts, what stands in the file, what a broken storage may not do, and how the server hands the file out.
   Synthetic data only. */
import fs from "fs"; import { createRequire } from "module"; import { newest, readyRow, pack, unpack, readSlate, once, lineAt, movedSince, lineBook, againOf, triedOf, stepsOf, tagOf } from "../tools/ready-job.mjs"; import { reasonOf } from "../tools/slate-report.mjs";
const C = createRequire(import.meta.url)("../shared/bb-compact.js"), H = 36e5, now = Date.parse("2026-12-22T17:00:00Z");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 400))); } };
const m = (over = {}) => Object.assign({ id: "m1", marketKey: "ft", line: 220.5, projection: 215, pick: "UNDER 220.5", reason: "", features: { big: "y".repeat(500) } }, over);
const rec = (id, over = {}) => Object.assign({ id, rule: "meetings-form-1", league: "nba", homeTeam: "Alpha", awayTeam: "Beta", eventId: "sr:match:1", eventDateMs: now + 5 * H, capturedAtMs: now - H, shadowSlate: true, markets: [m()] }, over);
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
ok("the report says how many games there were instead of ten", reasonOf({ reason: "NO PLAY — INCOMPLETE VERIFIED L10: Alpha FTScored (9/10), Alpha 1HScored (9/10), Beta Q1Scored (7/10)" }, {})[0] === "last ten games: fewer than ten (FT 9, half 9, quarter 7)", reasonOf({ reason: "NO PLAY — INCOMPLETE VERIFIED L10: Alpha FTScored (9/10)" }, {}));

/* the file */
const withInputs = rec("in", { homeTeam: "C", fastInputs: { verified: true, at: now - H, fields: { x: 1 } }, autoTrackedPicks: [{ pick: "UNDER 220.5", autoPick: true }], modelInputs: { huge: "z".repeat(5000) } }), small = readyRow(withInputs, now);
ok("a ready row is small, keeps its picks for the tracker and marks its checked inputs", small.compact === 1 && !small.modelInputs && !small.fastInputs && small.readyInputs === now - H && small.autoTrackedPicks.length === 1 && small.markets[0].pick === "UNDER 220.5" && small.markets[0].line === 220.5 && small.markets[0].projection === 215 && !small.markets[0].features.big, small);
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
ok("the job writes one file with both games", got && got.rows.map((r) => r.id).sort().join() === "g1,g2" && got.head.n === 2, got && got.head);
ok("checked inputs lie beside it, those of past games are taken away", !!w1.files[base + "ready/in/g2.json.gz"] && !w1.files[base + "ready/in/g1.json.gz"] && !(base + "ready/in/oldgame.json.gz" in w1.files), w1.saved);
const again = live("g2", { capturedAtMs: T - 1000, fastInputs: { verified: true, at: T - 1000, fields: { a: 2 } } }); w1.files[base + "b/g2"] = again; await once(w1.store, true, U);
ok("a game that was predicted again gets its new inputs", w1.files[base + "ready/in/g2.json.gz"].at === T - 1000, w1.files[base + "ready/in/g2.json.gz"]);
const w2 = world(slate(Array.from({ length: 10 }, (_, i) => live("x" + i))), 4); w2.files[base + "ready/all.json.gz"] = "yesterday's file"; let threw = ""; await once(w2.store, true, U).catch((e) => { threw = String(e.message); });
ok("a storage that fails keeps the file that stands there", /could not be read/.test(threw) && w2.files[base + "ready/all.json.gz"] === "yesterday's file", threw);
const w4 = world(slate([live("m1"), live("m2")])), seen = new Map(); await readSlate(w4.store, U, T, 4, seen); w4.n = 0; const twice = await readSlate(w4.store, U, T, 4, seen), quiet = w4.n; w4.at[base + "shadow-index/" + dayOf(T + 5 * H) + "/m1.json"] = 2; w4.files[base + "b/m1"] = live("m1", { capturedAtMs: T }); const third = await readSlate(w4.store, U, T, 4, seen);
ok("a repeated look reads only what changed", twice.rows.length === 2 && quiet === 0 && w4.n === 1 && third.rows.find((b) => b.id === "m1").capturedAtMs === T, [quiet, w4.n]);
const w3 = world({ ...slate([live("z1")]), [base + "ready/all.json.gz"]: "x" }); await once(w3.store, false, U); ok("a dry run writes nothing", !w3.saved.length);

/* when a game is predicted again */
const FIXED = C.FIXED_AT_MS; C.FIXED_AT_MS = now - H; ok("made before the last fix: once more, at once; made after it: it stands; begun: never", C.again({ id: "x", rule: "meetings-form-1", capturedAtMs: now - 1.1 * H, eventDateMs: now + H, hasLine: true, broken: false }, now, { line: true, moved: 0 }) === "engine fixed" && C.again({ id: "x", rule: "meetings-form-1", capturedAtMs: now - 0.9 * H, eventDateMs: now + H, hasLine: true, broken: false }, now, { line: true, moved: 0 }) === "" && C.again({ id: "x", rule: "meetings-form-1", capturedAtMs: 1, eventDateMs: now - 1 }, now) === "" && FIXED >= Date.UTC(2026, 11, 23, 19, 24) && FIXED <= Date.now() + H); C.FIXED_AT_MS = 0;
const L = (over = {}) => Object.assign({ id: "x", rule: "meetings-form-1", capturedAtMs: now - 10 * H, eventDateMs: now + 20 * H, hasLine: true, broken: false }, over), quietLine = { line: true, moved: 0.5, played: false };
ok("a real answer stands for three hours while the line and the teams stand", C.again(L({ capturedAtMs: now - 2.9 * H }), now, { line: true, moved: 0, played: false }) === "" && C.again(L({ eventDateMs: now + H }), now, { line: true, moved: 0, played: false }) === "time is up");
ok("a line that moved by half a point, or a team that has played since, makes it due", C.again(L(), now, { line: true, moved: 0.5 }) === "line moved" && C.again(L(), now, { line: true, moved: 0, played: true }) === "new result");
ok("LOCKED #33 a line that moved counts at the next look, every ten minutes; a team that has played since does not wait", C.again(L({ capturedAtMs: now - 0.1 * H }), now, { line: true, moved: 9, played: false }) === "" && C.again(L({ capturedAtMs: now - 0.17 * H }), now, { line: true, moved: 0.5, played: false }) === "line moved" && C.again(L({ capturedAtMs: now - 0.2 * H }), now, { line: true, moved: 0, played: true }) === "new result");
ok("an answer that was not checked is due after two hours", C.again(L({ broken: true }), now, quietLine) === "not checked" && C.again(L({ broken: true, capturedAtMs: now - H }), now, quietLine) === "");
ok("one without a line is due as soon as a line is there, else after three hours", C.again(L({ hasLine: false, capturedAtMs: now - H }), now, quietLine) === "no line" && C.again(L({ hasLine: false, capturedAtMs: now - H }), now, { line: false }) === "" && C.again(L({ hasLine: false, capturedAtMs: now - 3 * H }), now) === "no line");
ok("a game the recorder does not know is due after three hours too", C.again(L({ eventDateMs: now + 5 * H }), now) === "time is up" && C.again(L({ eventDateMs: now + 5 * H, capturedAtMs: now - 2 * H }), now) === "");
ok("a game that has begun is never predicted again", C.again(L({ eventDateMs: now - 1, broken: true }), now, { moved: 9 }) === "");
/* what the recorder knows */
const mv = (...x) => ({ mv: x.map(([t, line, state]) => [now + t * H, line, 5000, line, state || 0]) }), book = (tot, hcp) => ({ m: { 225: mv(...tot), 223: mv(...(hcp || [])) } });
const B = book([[-12, 220.5], [-6, 222.5], [-3, 999, 1], [-1, 223.5]], [[-12, -3.5], [-1, -4.5]]);
ok("the line at one moment, a closed look aside", lineAt(B, "225", now - 7 * H) === 220.5 && lineAt(B, "225", now - 2 * H) === 222.5 && lineAt(B, "225", Infinity) === 223.5 && lineAt(B, "68", now) === null);
ok("before the first look the first line counts", lineAt(B, "225", now - 30 * H) === 220.5);
ok("the larger move of total and handicap counts", movedSince([B], now - 10 * H) === 3 && movedSince([B, undefined], now - 5 * H) === 1 && movedSince([], now) === 0);
const game = (over) => Object.assign({ t: now + 5 * H, h: "Alpha", a: "Beta", l: "NBA", hi: 11, ai: 12 }, over);
const files = [{ games: { 900: { t: now - 6 * H, h: "Beta", a: "Gamma", hi: 12, ai: 13, r: { r: [90, 80] } } } }, { games: { 1: game({ sb: book([[-12, 210.5]]) }), cb77: game({ h: "Alpha", a: "Beta BC", hi: undefined, ai: undefined, cb: B }), 2: game({ h: "Delta", a: "Epsilon", hi: 21, ai: 22, cb: book([[-12, 200.5]]) }) } }], find = lineBook(files);
const alpha = rec("r1", { capturedAtMs: now - 10 * H }), k1 = find(alpha), delta = rec("r2", { homeTeam: "Epsilon", awayTeam: "Delta", eventId: "espn-5", capturedAtMs: now - 2 * H }), k2 = find(delta);
ok("a game is found by number and by name, both bookmakers together", k1 && k1.line && k1.moved === 3 && k2 && k2.moved === 0, [k1, k2]);
ok("a team that has played since the prediction is seen, one that played before it is not", k1.played === true && k2.played === false && find(rec("r1", { capturedAtMs: now - 2 * H })).played === false);
ok("an unknown game is said to be unknown", find(rec("r3", { homeTeam: "Omega", awayTeam: "Sigma", eventId: "zz" })) === null && find(rec("r4", { eventId: "zz", eventDateMs: now + 40 * H })) === null);
const due = againOf([alpha, delta, rec("r5", { homeTeam: "Delta", awayTeam: "Epsilon", eventId: "e9", markets: NOPLAY(FAULT), capturedAtMs: now - 3 * H })], find, now);
ok("the list names the game, the reason and which prediction is meant", JSON.stringify(due.ids) === JSON.stringify({ r1: ["new result", now - 10 * H], r5: ["not checked", now - 3 * H] }) && due.known === 3, due);
const tried = triedOf({ old: [now - H, "NO_STATS", now + H], gone: [now - H, "NO_STATS", now - 1], back: [now - H, "NO_STATS", now + H] }, { any: { finishedAtMs: now - 5, games: [{ cloudId: "n1", outcome: "NO_STATS", startMs: now + H }, { cloudId: "back", outcome: "CAPTURED", startMs: now + H }, { cloudId: "", outcome: "NO_STATS", startMs: now + H }, { cloudId: "e1", outcome: "ERROR", startMs: now + H }] } }, now);
ok("games that gave nothing are kept until they start; one that worked leaves", Object.keys(tried).sort().join() === "n1,old" && tried.n1[0] === now - 5, tried);
const w5 = world(Object.assign(slate([live("q1", { capturedAtMs: T - 5 * H, eventId: "sr:match:500" }), live("q2")]), { ["bb-lines/v1/days/" + dayOf(T + 5 * H) + ".json.gz"]: { games: { 500: { t: T + 5 * H, h: "Hq1", a: "Beta", cb: { m: { 225: { mv: [[T - 6 * H, 220.5, 5000, 220.5, 0], [T - H, 224.5, 5000, 224.5, 0]] } } } } } } }));
await once(w5.store, true, U, undefined, { games: [{ cloudId: "c9", outcome: "NO_STATS", startMs: T + 9 * H }] }); const list5 = w5.files[base + "ready/again.json"];
ok("the job writes the list beside the file", list5 && list5.ok === true && list5.at >= T && list5.ids.q1[0] === "line moved" && !list5.ids.q2 && list5.tried.c9[1] === "NO_STATS", list5);
/* only what changed: from every file of the last three hours a small one leads to the newest */
{
  const F = ["s1", "s2", "s3", "t1", "t2", "t3", "t4", "t5", "t6"].map((x) => live(x)), w = world(slate(F)), kept = (n) => base + "ready/step/" + n + ".json.gz", now_ = () => w.files[base + "ready/all.json.gz"], ids = (gz) => unpack(gz).rows.map((r) => r.id).join();
  /* the way applied by hand: what a phone does with it */
  const walk = (gz, way) => { const o = unpack(gz), n = unpack(way), m = new Map(o.rows.map((r) => [r.id, r])); n.head.gone.forEach((id) => m.delete(id)); n.rows.forEach((r) => m.set(r.id, r)); return [...m.values()].sort((a, b) => a.eventDateMs - b.eventDateMs || (a.id < b.id ? -1 : 1)); };
  const big = "q".repeat(300) + Math.random(); for (const x of F) { x.note = Array.from({ length: 40 }, () => Math.random().toString(36)).join(""); w.files[base + "b/" + x.id] = x; } await once(w.store, true, U); const one = now_(), t1 = tagOf(one);
  ok("the first file has no way to it yet", !Object.keys(w.files).some((k) => /\/step\//.test(k)) && w.files[base + "ready/hist.json.gz"].length === 1);
  w.files[base + "b/s2"] = Object.assign({}, F[1], { capturedAtMs: T - 5, note: big }); w.files[base + "tombstones.json"] = ["s3"]; w.files[base + "b/s4"] = live("s4"); w.files[base + "shadow-index/" + dayOf(T + 5 * H) + "/s4.json"] = {}; await new Promise((r) => setTimeout(r, 5)); await once(w.store, true, U); const two = now_(), t2 = tagOf(two), way = w.files[kept(t1)];
  ok("the way holds the new and the changed game and names the one that is gone", !!way && ids(way) === "s2,s4" && unpack(way).head.gone.join() === "s3" && unpack(way).head.from === t1 && unpack(way).head.to === t2, way && unpack(way).head);
  ok("it leads exactly to the new file and is smaller", JSON.stringify(walk(one, way)) === JSON.stringify(unpack(two).rows) && way.length < two.length, [way.length, two.length]);
  w.files[base + "b/s1"] = Object.assign({}, F[0], { capturedAtMs: T - 4 }); await new Promise((r) => setTimeout(r, 5)); await once(w.store, true, U); const three = now_();
  ok("a phone that missed one file gets there in one step as well", JSON.stringify(walk(two, w.files[kept(t2)])) === JSON.stringify(unpack(three).rows) && ids(w.files[kept(t2)]) === "s1" && (!w.files[kept(t1)] || JSON.stringify(walk(one, w.files[kept(t1)])) === JSON.stringify(unpack(three).rows)));
  w.files[base + "ready/hist.json.gz"].forEach((v) => { v.at -= 3.1 * H; }); await new Promise((r) => setTimeout(r, 5)); await once(w.store, true, U); ok("after three hours a way is taken away", !Object.keys(w.files).some((k) => /\/step\//.test(k)) && w.files[base + "ready/hist.json.gz"].length === 1, Object.keys(w.files).filter((k) => /step/.test(k)));
  const rows = [F[0], F[1]].map((b) => readyRow(b, T)), gz = pack(rows, T), same = stepsOf([{ tag: "a".repeat(32), at: T - H, sums: Object.fromEntries(rows.map((r) => [r.id, "other"])) }], rows, gz, T); ok("where nearly everything changed there is no way: the complete file is as short", !same.steps["a".repeat(32)] && same.hist.length === 2); ok("a damaged list of old files does no harm", stepsOf("broken", rows, gz, T).hist.length === 1);
}

/* the server hands the file out as it is */
const W = (await import("../new-worker.js")).default, objects = new Map(), etag = "0123456789abcdef0123456789abcdef";
const BUCKET = { reads: [], async head(k) { return objects.has(k) ? { etag } : null; }, async get(k, o) { this.reads.push(k); if (!objects.has(k)) return null; const same = o && o.onlyIf && o.onlyIf.etagDoesNotMatch === etag; return same ? { etag } : { etag, body: objects.get(k), text: async () => { throw new Error("the file was read"); }, json: async () => { throw new Error("the file was read"); } }; }, async put() {}, async list() { return { objects: [] }; }, async delete() {} };
const user = "ready-user-123456", ask = async (q) => { const r = await W.fetch(new Request("https://worker.test/learn-sync/v1/ready" + q, { headers: { "X-Engine-User": user } }), { BRAIN_BUCKET: BUCKET }, { waitUntil() {} }); return r; };
let r = await ask(""); ok("nothing ready yet is said plainly", r.status === 404 && (await r.json()).error === "nothing_ready", r.status);
const key = BUCKET.reads.find((k) => /ready\/all\.json\.gz$/.test(k)); ok("it looks where the job writes", /^learn\/.+\/ready\/all\.json\.gz$/.test(String(key)), BUCKET.reads);
objects.set(key, all); const g2bytes = pack([{ id: "g2" }], T); objects.set(key.replace("all.json.gz", "in/g2.json.gz"), g2bytes);
r = await ask(""); const body = Buffer.from(await r.arrayBuffer()); ok("the file arrives untouched, with its tag", r.status === 200 && body.equals(all) && r.headers.get("X-Ready-Tag") === etag && /X-Ready-Tag/i.test(r.headers.get("Access-Control-Expose-Headers") || "") && r.headers.get("content-type") === "application/gzip", [r.status, body.length]);
r = await ask("?have=" + etag); ok("a device that has this file gets only a short answer", r.status === 200 && (await r.json()).same === true);
r = await ask("?have=" + "f".repeat(32)); ok("a device with an older file gets the new one", r.status === 200 && Buffer.from(await r.arrayBuffer()).equals(all));
objects.set(key.replace("all.json.gz", "step/" + "e".repeat(32) + ".json.gz"), "the changes"); r = await ask("?have=" + "e".repeat(32)); ok("a device with a file of the last hours gets only the changes to it, without the tag of the complete file", r.status === 200 && (await r.text()) === "the changes" && !r.headers.get("X-Ready-Tag") && r.headers.get("content-type") === "application/gzip");
r = await ask("?have=../../x"); ok("a tag that is none gets the complete file", r.status === 200 && Buffer.from(await r.arrayBuffer()).equals(all));
r = await ask("?id=g2"); ok("the inputs of one game are handed out by the record's name", r.status === 200 && Buffer.from(await r.arrayBuffer()).equals(g2bytes) && r.headers.get("content-type") === "application/gzip"); r = await ask("?id=../../secret"); ok("another name is refused", r.status === 400);
r = await ask("?again=1"); ok("without a list it says so", r.status === 404 && (await r.json()).error === "nothing_ready");
objects.set(key.replace("all.json.gz", "again.json"), JSON.stringify(list5)); r = await ask("?again=1"); ok("the list of games to predict again arrives as it is", r.status === 200 && JSON.stringify(await r.json()) === JSON.stringify(list5));
/* found on 30 Dec 2026: a new prediction became a second pick on a phone that had not read the saved picks yet; now it waits for them, and comes in as soon as they are there */
{ const src = fs.readFileSync(new URL("../parts/10-tracked-picks/34-auto-picks.js", import.meta.url), "utf8"), a = src.indexOf("var waiting = 0;"), body = src.slice(a, src.indexOf("window.bbAutoPicks =", a)), timers = new Set(), W = { __bbALState: { batches: [{}] } }; let added = 0, n = 0;
  const M = new Function("window", "AppState", "addTrackedPicks", "forceTrackerSaveNow", "toMainLine", "collect", "loadDone", "saveDone", "setInterval", "clearInterval", "let g_bbHydrateGood = false, g_bbHydrateMiss = false;\n" + body + "\nreturn { go: importAuto, set: (g, m) => { g_bbHydrateGood = g; g_bbHydrateMiss = m; } };")(W, { tracker: { state: { activePicks: [], archivedPicks: [] } } }, async (l) => { added += l.length; }, async () => {}, async () => {}, () => (n++ ? { ids: [], picks: [] } : { ids: ["a"], picks: [{}] }), () => ({}), () => {}, (f) => { timers.add(f); return f; }, (f) => timers.delete(f)), tick = async () => { for (const f of [...timers]) f(); await new Promise((r) => setTimeout(r, 5)); };
  await M.go(); await M.go(); await tick(); const before = [added, timers.size]; M.set(true, false); await tick(); const after = [added, timers.size]; n = 0; added = 0; M.set(false, true); await M.go(); ok("new picks wait for the saved ones and come in right after them; a server that hands out none is not waited for", JSON.stringify([before, after, added]) === "[[0,1],[1,0],1]", [before, after, added]); }
console.log("Ready predictions tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
