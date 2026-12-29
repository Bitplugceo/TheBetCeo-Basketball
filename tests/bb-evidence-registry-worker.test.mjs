import "./no-pin-open.mjs";
/* BB-LEARNER-REPAIR-V2 (B10): the worker stores the promotion registry safely — compare-and-swap, archive before
   overwrite, never drop an entry. In-memory R2 and test data only; nothing is fetched. */
import W from "../new-worker.js";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
const store = new Map();
const obj = (v) => ({ text: async () => v, json: async () => JSON.parse(v), body: null, etag: "e", httpEtag: "e" });
const B = { get: async (k) => store.has(k) ? obj(store.get(k)) : null, put: async (k, v) => { store.set(k, typeof v === "string" ? v : String(v)); return { etag: "e" }; }, delete: async (k) => { store.delete(k); },
  list: async (o) => ({ objects: Array.from(store.keys()).filter((k) => k.startsWith(o.prefix)).sort().map((key) => ({ key })), truncated: false }), head: async (k) => store.has(k) ? {} : null };
store.set("maintenance/v1/flag.json", JSON.stringify({ schema: "bb-maintenance-v1", enabled: false }));
const env = { BRAIN_BUCKET: B };
const U = "TEST_USER_KEY_1", P = "evidence/v1/" + U + "/";
globalThis.fetch = async () => { throw new Error("no network"); };
const post = async (report, base) => {
  const h = { "Content-Type": "application/json", "X-Engine-User": U };
  if (base != null) h["X-Registry-Base"] = base;
  const r = await W.fetch(new Request("https://w.test/evidence/v1/report", { method: "POST", headers: h, body: JSON.stringify(report) }), env, { waitUntil() {} });
  return { status: r.status, j: await r.json().catch(() => null) };
};
const rep = (at, promotions) => ({ engine: "bb-evidence-v2.0.0", generatedAtMs: at, coverage: { totals: {} }, promotions: promotions });
const reg = (at, keys) => ({ v: 2, updatedAtMs: at, entries: Object.fromEntries(keys.map((k) => [k, { key: k, kind: "threshold", scope: k.split(":")[1], champion: null, challenger: null, championHistory: [], rejected: [], history: [] }])) });

let r = await post(rep(1000, reg(1000, ["threshold:l1|ft"])), "none");
ok("first run (base none) stores the registry", r.status === 200 && r.j.promotionsStored === true && JSON.parse(store.get(P + "promotions.json")).updatedAtMs === 1000, JSON.stringify(r));
r = await post(rep(2000, reg(2000, ["threshold:l1|ft", "threshold:l2|ft"])), "none");
ok("a run that read no registry cannot overwrite one stored since (409 registry_changed)", r.status === 409 && r.j.error === "registry_changed" && JSON.parse(store.get(P + "promotions.json")).updatedAtMs === 1000, JSON.stringify(r));
r = await post(rep(2000, reg(2000, ["threshold:l1|ft", "threshold:l2|ft"])), "1000");
ok("a run based on the stored registry replaces it", r.status === 200 && JSON.parse(store.get(P + "promotions.json")).updatedAtMs === 2000, JSON.stringify(r));
ok("the replaced registry is archived first", store.has(P + "promotions-history/1000.json") && JSON.parse(store.get(P + "promotions-history/1000.json")).updatedAtMs === 1000 && r.j.promotionsArchived === "promotions-history/1000.json");
r = await post(rep(3000, reg(3000, ["threshold:l1|ft"])), "2000");
ok("a registry that would drop an entry is refused (409)", r.status === 409 && r.j.error === "registry_would_drop_entries" && r.j.dropped.includes("threshold:l2|ft") && JSON.parse(store.get(P + "promotions.json")).updatedAtMs === 2000, JSON.stringify(r));
r = await post(rep(3000, reg(3000, ["threshold:l1|ft", "threshold:l2|ft"])), "1000");
ok("a stale base (two jobs racing) is refused", r.status === 409 && r.j.error === "registry_changed", JSON.stringify(r));
r = await post(rep(4000, null), null);
ok("a report without a registry never touches the stored registry", r.status === 200 && r.j.promotionsStored === false && JSON.parse(store.get(P + "promotions.json")).updatedAtMs === 2000, JSON.stringify(r));
r = await post(rep(5000, { v: 1, updatedAtMs: 5000, entries: { "threshold:l1|ft": {}, "threshold:l2|ft": {} } }), "2000");
ok("a v1 registry is still accepted (backward compatible)", r.status === 200 && r.j.promotionsStored === true, JSON.stringify(r));
const g = await W.fetch(new Request("https://w.test/evidence/v1/promotions", { headers: { "X-Engine-User": U } }), env, { waitUntil() {} });
const gj = await g.json();
ok("devices read the stored registry", g.status === 200 && gj.promotions && gj.promotions.updatedAtMs === 5000, JSON.stringify(gj).slice(0, 200));
console.log(`bb evidence-registry-worker tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
