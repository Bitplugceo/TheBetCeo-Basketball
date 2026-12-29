import "./no-pin-open.mjs";
/* BB-EVIDENCE-BASE-V2 tests: which records the evidence job downloads again. Test data only. */
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const J = require("../tools/evidence-job.js");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
const V = require("../shared/bb-evidence-engine.js").SLIM_VERSION;
const saved = { batches: { a: { id: "a", slimV: V }, b: { id: "b", slimV: V }, c: { id: "c", slimV: V }, old: { id: "old", slimV: V } }, up: { a: 100, b: 200, c: 0 } };
const ids = ["a", "b", "c", "d"];
const want = J.needsDownload(ids, { a: 100, b: 250, c: 300, d: 400 }, saved);
ok("unchanged record is not downloaded again", !want.includes("a"));
ok("record written again since it was learnt is downloaded again", want.includes("b"));
ok("record with an unknown write time is downloaded again (never trusted blindly)", want.includes("c"));
ok("new record is downloaded", want.includes("d"));
ok("record kept only in the base (raw copy removed) is not asked for", !want.includes("old"));
ok("a listing without write times downloads everything listed", J.needsDownload(ids, {}, saved).length === 4);
ok("a copy saved in the older slim shape is read once more", J.needsDownload(["a"], { a: 100 }, { batches: { a: { id: "a" } }, up: { a: 100 } }).includes("a"));
ok("records are learnt in id order, as the storage listing always gave them", J.ordered({ b: 2, a: 1, c: 3 }).join() === "1,2,3");

/* The real job against the real server code: every record is listed, a page that is too heavy is asked for in halves, what
   was read is kept when the server stops answering, and full records arrive exactly as they are stored. */
import http from "http"; import { spawn } from "child_process"; import zlib from "zlib";
import W from "../new-worker.js";
const U = "TEST_USER_KEY_1", store = new Map(), P = "learn/" + U + "/b/", enc = new TextEncoder(), H = 3600e3;
const bytes = async (v) => typeof v === "string" ? enc.encode(v) : v instanceof Uint8Array ? v : new Uint8Array(await new Response(v).arrayBuffer());
const obj = (k, e) => ({ key: k, size: e.v.length, uploaded: new Date(e.t), etag: "e", text: async () => new TextDecoder().decode(e.v), json: async () => JSON.parse(new TextDecoder().decode(e.v)), arrayBuffer: async () => e.v.slice().buffer, get body() { return new Response(e.v).body; } });
const env = { BRAIN_BUCKET: {
  get: async (k) => store.has(k) ? obj(k, store.get(k)) : null, head: async (k) => store.has(k) ? obj(k, store.get(k)) : null, delete: async (k) => { [].concat(k).forEach((x) => store.delete(x)); },
  put: async (k, v) => { store.set(k, { v: await bytes(v), t: Date.now() }); return { etag: "e" }; },
  list: async (o) => { const all = Array.from(store.keys()).filter((k) => k.startsWith(o.prefix)).sort(), from = o.cursor ? Number(o.cursor) : 0, n = Math.min(o.limit || 1000, 1000), part = all.slice(from, from + n); return { objects: part.map((k) => ({ key: k, uploaded: new Date(store.get(k).t) })), truncated: from + n < all.length, cursor: String(from + n) }; } } };
globalThis.FixedLengthStream = globalThis.FixedLengthStream || class { constructor() { const t = new TransformStream(); this.readable = t.readable; this.writable = t.writable; } };
const T0 = Date.now() - 60 * 864e5, put = (id, x) => store.set(P + id, { v: enc.encode(typeof x === "string" ? x : JSON.stringify(x)), t: T0 });
const rec = (i) => ({ id: "BBAL-" + String((i * 7919) % 100000).padStart(5, "0"), league: "l" + (i % 5), eventId: String(7000 + i), eventIdVerified: true, eventIdentityVerified: true, competitionId: "c1", eventDateMs: T0 + i * H / 2, capturedAtMs: T0 + (i / 2 - 2) * H, teamAName: "Žalgiris " + i, teamBName: "B" + i,
  markets: [{ id: "m1", marketKey: "ft", line: 160.5, side: "OVER", projection: 166, edge: 5.5, decision: "PLAY", result: i % 2 ? "WIN" : "LOSS", actualValue: i % 2 ? 170 : 150, features: {} }] });
const N = 2350; for (let i = 0; i < N; i++) put(rec(i).id, rec(i));
store.set("maintenance/v1/flag.json", { v: enc.encode(JSON.stringify({ schema: "bb-maintenance-v1", enabled: false })), t: T0 });
let asked = [], refuse = () => false;
const srv = http.createServer((req, res) => { const parts = []; req.on("data", (c) => parts.push(c)); req.on("end", async () => {
  const u = new URL(req.url, "http://w.test"), ids = u.pathname === "/learn-sync/v1/batches" && u.searchParams.get("ids") ? u.searchParams.get("ids").split(",") : null;
  if (ids) { asked.push(ids); if (refuse(ids)) { res.writeHead(503); return res.end("error code: 1102"); } }
  if (/^\/lock\/v1\/(unlock|check)$/.test(u.pathname)) { res.writeHead(200); return res.end('{"ok":true,"configured":true,"token":"t","exp":4102444800000}'); }
  const r = await W.fetch(new Request(u, { method: req.method, headers: req.headers, body: parts.length ? Buffer.concat(parts) : undefined }), env, { waitUntil() {} });
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
}); });
await new Promise((r) => srv.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + srv.address().port, get = async (q) => { const r = await fetch(url + "/learn-sync/v1/batches?" + q, { headers: { "X-Engine-User": U } }); return { s: r.status, j: JSON.parse(await r.text()) }; };
const run = () => new Promise((res) => { asked = []; const p = spawn(process.execPath, [new URL("../tools/evidence-job.js", import.meta.url).pathname], { env: Object.assign({}, process.env, { BB_WORKER_URL: url, BB_ENGINE_USER: U, BB_ENGINE_PIN: "0000", BB_EVIDENCE_OUT: "", BB_EVIDENCE_RETRY_MS: "1" }) }); let out = ""; p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (out += d)); p.on("close", (code) => res({ code, out })); });
const base = () => { const e = store.get("evidence/v1/" + U + "/base.json.gz"); return e ? Object.keys(JSON.parse(zlib.gunzipSync(Buffer.from(e.v))).batches).length : 0; };
{
  const a = rec(3), b = rec(4); put("bad1", "not a record"); const r = await get("ids=" + [a.id, "gone1", "bad1", b.id].join(","));
  ok("full records arrive exactly as stored; a missing or damaged one is left out", r.s === 200 && r.j.ok === true && JSON.stringify(r.j.rows) === JSON.stringify([a, b]), JSON.stringify(r).slice(0, 200));
  ok("one full record, and none at all", (await get("ids=" + a.id)).j.rows.length === 1 && (await get("ids=gone1")).j.rows.length === 0);
  const many = Array.from({ length: 101 }, (_, i) => rec(i).id);
  ok("a page holds up to 100 full records, 40 small ones", (await get("ids=" + many.slice(0, 100).join(","))).j.rows.length === 100 && (await get("ids=" + many.join(","))).s === 400 && (await get("compact=1&ids=" + many.slice(0, 40).join(","))).j.rows.every((x) => x.compact === 1) && (await get("compact=1&ids=" + many.slice(0, 41).join(","))).s === 400);
  store.delete(P + "bad1");
  const one = await get("list=part"), two = await get("list=part&cursor=" + encodeURIComponent(one.j.next));
  ok("the list comes in parts until every record was named, with its write time", one.j.ids.length === 2000 && two.j.ids.length === N - 2000 && two.j.next === null && new Set(one.j.ids.concat(two.j.ids)).size === N && one.j.up[one.j.ids[0]] === T0 && Array.isArray(one.j.tombs), JSON.stringify([one.j.ids.length, two.j.ids.length, two.j.next]));
}
{
  const heavy = rec(10).id, dead = rec(20).id, sorted = Array.from({ length: N }, (_, i) => rec(i).id).sort();
  refuse = (ids) => ids.some((id) => sorted.indexOf(id) >= 1500);
  const down = await run();
  ok("the server stops answering: the run fails, but what was read is saved", down.code === 1 && base() === 1500 && /stopped answering after 1500 of 2350/.test(down.out), down.code + " " + base() + " " + down.out.slice(-300));
  refuse = (ids) => ids.includes(dead) || ids.length > 1 && ids.includes(heavy);
  const next = await run();
  ok("the next run reads only the rest", next.code === 0 && /downloading 850 new or changed/.test(next.out) && next.out.includes("Batches downloaded this run: " + (sorted.indexOf(dead) < 1500 ? 850 : 849) + " "), next.code + " " + next.out.slice(-300));
  store.delete("evidence/v1/" + U + "/base.json.gz");
  const all = await run();
  ok("a record too heavy for its page is read by itself; one without an answer is left for the next run and stops nothing", all.code === 0 && base() === N - 1 && /Without an answer: 1 records/.test(all.out), all.code + " " + base() + " " + all.out.slice(-300));
  refuse = () => false;
  const last = await run();
  ok("the next run asks only for that one, in one request", last.code === 0 && asked.length === 1 && asked[0].join() === dead && base() === N, asked.length + " " + base() + " " + last.out.slice(-200));
  const none = await run();
  ok("nothing new: no record is asked for", none.code === 0 && asked.length === 0, String(asked.length));
}
{ /* the file of finished records */
  const PACK = require("../tools/record-pack.js"), C = require("../shared/bb-compact.js"), file = () => store.get("evidence/v1/" + U + "/pack.ndjson.gz"), read = () => PACK.read(Buffer.from(file().v));
  let p0 = read();
  ok("the first run wrote every finished record into one file, as the server's own small copy", p0.lines.size === N && (() => { const x = JSON.parse(p0.lines.get(rec(7).id).line); return x.up === T0 && JSON.stringify(x.row) === JSON.stringify(C.compact(rec(7), null, Date.now())); })(), String(p0.lines.size));
  const before = file(), open = Object.assign(rec(9001), { id: "BBAL-open1", eventDateMs: Date.now() + H }), stats = Object.assign(rec(9002), { id: "BBAL-stats", fastInputs: { a: 1 } });
  put(open.id, open); put(stats.id, stats); store.delete(P + rec(5).id);
  const changed = rec(6); changed.markets[0].actualValue = 171; store.set(P + changed.id, { v: enc.encode(JSON.stringify(changed)), t: T0 + 5000 });
  const r1 = await run(); p0 = read();
  ok("only what is new or changed is read; open games and games with saved stats stay out; a deleted record leaves", r1.code === 0 && asked.flat().sort().join() === [open.id, stats.id, changed.id].sort().join() && p0.lines.size === N - 1 && !p0.lines.has(open.id) && !p0.lines.has(stats.id) && !p0.lines.has(rec(5).id) && p0.open[open.id] === T0 && JSON.parse(p0.lines.get(changed.id).line).row.markets[0].actualValue === 171, asked.flat().join() + " " + p0.lines.size);
  const at = file(), r2 = await run();
  ok("nothing new: the file is not written again and nothing is asked for", r2.code === 0 && file() === at && asked.length === 0 && at !== before, String(asked.length));
  store.set("evidence/v1/" + U + "/pack.ndjson.gz", { v: enc.encode("damaged"), t: 1 });
  const r3 = await run();
  ok("a damaged file is built again from the records", r3.code === 0 && /damaged; it is built again/.test(r3.out) && read().lines.size === N - 1, r3.out.slice(-200));
  store.delete("evidence/v1/" + U + "/pack.ndjson.gz"); refuse = (ids) => ids.length > 40 && ids.includes(rec(11).id);
  const r4 = await run(); refuse = () => false;
  ok("no file yet: it is built once from all records, although the learnt base has them", r4.code === 0 && read().lines.size === N - 1, r4.out.slice(-200));
}
srv.close();
console.log(`bb evidence-base tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
