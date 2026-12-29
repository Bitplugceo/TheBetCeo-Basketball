import "./no-pin-open.mjs";
/* LOCKED NOTES of the second round: LOCKED #2342 (issue 1055) */
/* BB-LEARN-DELETE-V1: deleted learner records leave the vault and stay gone (test data only). */
import W from "../new-worker.js";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
const store = new Map();
const obj = (v) => ({ text: async () => v, json: async () => JSON.parse(v), body: null, etag: "e", httpEtag: "e" });
const B = { get: async (k) => store.has(k) ? obj(store.get(k)) : null, put: async (k, v) => { store.set(k, typeof v === "string" ? v : String(v)); return { etag: "e" }; }, delete: async (k) => { store.delete(k); },
  list: async (o) => ({ objects: Array.from(store.keys()).filter((k) => k.startsWith(o.prefix)).sort().map((key) => ({ key, uploaded: new Date(1700000000000) })), truncated: false }), head: async (k) => store.has(k) ? {} : null };
store.set("maintenance/v1/flag.json", JSON.stringify({ schema: "bb-maintenance-v1", enabled: false }));
const env = { BRAIN_BUCKET: B };
const U = "TEST_USER_KEY_1";
globalThis.fetch = async () => { throw new Error("no network"); };
const call = async (method, sub, body) => { const r = await W.fetch(new Request("https://w.test/learn-sync/v1/" + sub, { method, headers: { "Content-Type": "application/json", "X-Engine-User": U }, body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} }); return { status: r.status, j: await r.json().catch(() => null) }; };
let r = await call("POST", "batches", { rows: [{ id: "b1", markets: [] }, { id: "b2", markets: [] }, { id: "b3", markets: [] }] });
ok("three records stored", r.j && r.j.stored === 3, JSON.stringify(r));
r = await call("POST", "delete", { ids: ["b1", "b2"] });
ok("delete removes two records and keeps tombstones", r.j && r.j.ok && r.j.deleted === 2 && !store.has("learn/" + U + "/b/b1") && store.has("learn/" + U + "/b/b3"), JSON.stringify(r));
r = await call("GET", "batches?list=1");
ok("list: only the kept record; tombstones sent so devices drop their copies", r.j && JSON.stringify(r.j.ids) === '["b3"]' && r.j.tombs.includes("b1") && r.j.tombs.includes("b2"), JSON.stringify(r.j));
r = await call("POST", "batches", { rows: [{ id: "b1", markets: [] }] });
ok("a device re-uploading a deleted record is refused", r.j && r.j.stored === 0 && r.j.skipped === 1 && !store.has("learn/" + U + "/b/b1"), JSON.stringify(r.j));
/* BB-LEARN-RETIRE-V1: records retired after 120 days (their learning kept in the learnt base) are not stored again */
store.set("learn/" + U + "/retired.json", JSON.stringify({ v: 1, ids: ["old9"] }));
r = await call("POST", "batches", { rows: [{ id: "old9", markets: [] }, { id: "new9", markets: [] }] });
ok("a retired record sent again is skipped; a new one is stored", r.j && r.j.stored === 1 && r.j.skipped === 1 && !store.has("learn/" + U + "/b/old9") && store.has("learn/" + U + "/b/new9"), JSON.stringify(r.j));
r = await call("GET", "batches?list=1");
ok("retiring is not deleting: no tombstone, so the learnt base keeps it", r.j && !r.j.tombs.includes("old9"), JSON.stringify(r.j));
r = await call("GET", "batches?list=1&meta=1");
/* LOCKED NOTE #2342: fixed for good, do not review or change. See LOCKED-NOTES.md. */
ok("listing with meta answers write times without changing the ids", r.j && JSON.stringify(r.j.ids) === '["b3","new9"]' && r.j.up && r.j.up.b3 === 1700000000000 && r.j.up.new9 === 1700000000000, JSON.stringify(r.j));
console.log(`bb learn-delete tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
