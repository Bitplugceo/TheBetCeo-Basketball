#!/usr/bin/env node
/* BB-MAINT-V1 tests (Phase C1/C2): extracts the exact shipped maintenance/inventory
   block from new-worker.js and verifies the owner-controlled server-side writer
   freeze and read-only inventory semantics. No network, no storage writes. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const workerPath = path.join(__dirname, "..", "new-worker.js");
const src = fs.readFileSync(workerPath, "utf8");
const m = src.match(/\/\* === BB-MAINT-V1 BEGIN === \*\/([\s\S]*?)\/\* === BB-MAINT-V1 END === \*\//);
if (!m) { console.error("BB-MAINT-V1 block not found in new-worker.js"); process.exit(1); }
const blockSource = m[1];

let pass = 0, fail = 0;
function t(name, cond, detail) {
  if (cond) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("FAIL  " + name + (detail !== undefined ? " :: " + JSON.stringify(detail) : "")); }
}

function makeSandbox(flagText, bucketFail) {
  const stored = { key: flagText != null ? "maintenance/v1/flag.json" : null, text: flagText };
  const bucket = {
    async get(key) { if (bucketFail) throw new Error("bucket_down"); return stored.key === key && stored.text != null ? { text: async () => stored.text } : null; },
    async put(key, text) { if (bucketFail) throw new Error("bucket_down"); stored.key = key; stored.text = text; return true; },
    async list() { return { objects: [], truncated: false }; },
    async delete() { return {}; }
  };
  const sandbox = {
    console,
    Date,
    JSON,
    URL,
    Map,
    Array,
    String,
    Number,
    Object,
    __name: (f) => f,
    CORS_HEADERS: {},
    TRACKER_NO_STORE_HEADERS: {},
    jsonResponse: (data, status, headers) => ({ __kind: "response", data, status: status || 200, headers: headers || {} }),
    sanitizeTrackerUser: (raw) => (/^[a-zA-Z0-9_-]{8,120}$/.test(String(raw || "").trim()) ? String(raw).trim() : null),
    sbGateCall: async () => ({ ok: true, entries: [] }),
    BRAIN_BUCKET: bucket,
    __stored: stored, __bucket: bucket
  };
  sandbox.env = { BRAIN_BUCKET: bucket };
  vm.createContext(sandbox);
  vm.runInContext(blockSource, sandbox);
  return sandbox;
}

(async () => {
  /* m1: flag parsing — absent/invalid flags are OFF, valid flags carry reason/at */
  const s1 = makeSandbox(null);
  t("m1a: no flag object means freeze disabled", (await s1.bbMaintRead(s1.env, true)).enabled === false);
  const s1b = makeSandbox("{not-json");
  t("m1b: unparseable flag is treated as disabled (fail-open for reads, never blocks audit)", (await s1b.bbMaintRead(s1b.env, true)).enabled === false);
  const s1c = makeSandbox(JSON.stringify({ enabled: true, reason: "C1", at: 123, by: "owner" }));
  const f1c = await s1c.bbMaintRead(s1c.env, true);
  t("m1c: valid freeze flag parses with reason/at/by", f1c.enabled === true && f1c.reason === "C1" && f1c.at === 123 && f1c.by === "owner");

  /* m2: gating — enabled flag freezes sync scopes; disabled flag lets writers through */
  const gate = async (text, scope) => {
    const s = makeSandbox(text);
    const r = await s.bbMaintGate(s.env, scope);
    return r ? { status: r.status, data: r.data } : null;
  };
  const frozen = await gate(JSON.stringify({ enabled: true }), "learn_sync");
  t("m2a: enabled freeze returns explicit 503 maintenance_freeze response", !!frozen && frozen.status === 503 && frozen.data.error === "maintenance_freeze" && frozen.data.scope === "learn_sync");
  t("m2b: disabled freeze returns null (writer proceeds)", (await gate(null, "hist_sync")) === null);
  const scopes = ["tracker_sync", "tracker_sync_legacy", "learn_sync", "hist_sync"];
  let allScopesFrozen = true;
  for (const sc of scopes) { const r = await gate(JSON.stringify({ enabled: true }), sc); if (!r || r.status !== 503) allScopesFrozen = false; }
  t("m2c: every user-data sync scope is gated (tk3, legacy tk3, learn, hist)", allScopesFrozen);

  /* m3: route — POST requires the exact owner confirm codes; flag persists to R2 */
  const s3 = makeSandbox(null);
  const noConfirm = await s3.bbMaintRoute({ method: "POST", json: async () => ({ confirm: "wrong" }) }, s3.env);
  t("m3a: POST without the owner confirm code is rejected 403", noConfirm.status === 403 && noConfirm.data.error === "confirm_required");
  const on = await s3.bbMaintRoute({ method: "POST", json: async () => ({ confirm: "freeze-data-writers-godfather", reason: "C1 freeze" }) }, s3.env);
  t("m3b: freeze POST with owner confirm stores an enabled flag", on.status === 200 && on.data.maintenance.enabled === true && s3.__stored.key === "maintenance/v1/flag.json" && JSON.parse(s3.__stored.text).enabled === true);
  const off = await s3.bbMaintRoute({ method: "POST", json: async () => ({ confirm: "resume-data-writers-godfather" }) }, s3.env);
  t("m3c: resume POST with owner confirm disables the freeze", off.status === 200 && off.data.maintenance.enabled === false && JSON.parse(s3.__stored.text).enabled === false);
  const getRoute = await s3.bbMaintRoute({ method: "GET" }, s3.env);
  t("m3d: GET reports current freeze status", getRoute.status === 200 && getRoute.data.ok === true && typeof getRoute.data.maintenance.enabled === "boolean");

  /* m4: inventory — pure grouping math and read-only shape */
  const groups = s3.bbInventorySummarize([
    "hist/USER_A/ledger.json", "hist/USER_A/repair/x.json", "learn/USER_A/b/b1.json", "learn/USER_A/r/b1.json",
    "kv/tk3:USER_A:m", "kv/tracker_state_v2:USER_A", "sporty/v1/abc.json", "cloudbet/v1/xyz.json",
    "srget/v1/q.json", "maintenance/v1/flag.json"
  ]);
  const byNs = Object.fromEntries(groups.map(g => [g.namespace, g.objects]));
  t("m4a: user-scoped namespaces are separated from shared provider caches", byNs["hist/{user}/ledger.json"] === 1 && byNs["learn/{user}/b"] === 1 && byNs["sporty/v1/"] === 1 && byNs["cloudbet/v1/"] === 1 && byNs["srget/v1/"] === 1);
  t("m4b: kv tracker namespaces are identified per family", byNs["kv/tk3:{user}:suffix"] === 1 && byNs["kv/tracker_state_v2:{user}"] === 1);
  t("m4c: maintenance flag is grouped as operational, not user data", byNs["maintenance/"] === 1);
  const scopeOf = Object.fromEntries(s3.bbInventorySummarize(["hist/U/x", "sporty/v1/a", "maintenance/v1/flag.json"]).map(g => [g.namespace, g.scope]));
  t("m4d: ownership scoping marks hist user-scoped, sporty shared, maintenance operational", scopeOf["hist/{user}/x"] === "user-scoped" && scopeOf["sporty/v1/"] === "shared-or-provider" && scopeOf["maintenance/"] === "operational");

  /* m5: inventory route is read-only — a bucket exposing delete throws if touched */
  const s5 = makeSandbox(null);
  s5.__bucket.delete = () => { throw new Error("DELETE MUST NOT BE CALLED"); };
  const inv = await s5.bbInventoryRoute({ method: "GET", url: "https://x/inventory/v1?user=USER_ABC_123" }, s5.env);
  t("m5a: inventory GET succeeds without any delete call", inv.status === 200 && inv.data.ok === true && inv.data.readOnly === true);
  t("m5b: inventory reports per-user counts for all six user-scoped prefixes", inv.data.userDetail && inv.data.userDetail.user === "USER_ABC_123" && Object.keys(inv.data.userDetail.counts).length === 6);
  const invPost = await s5.bbInventoryRoute({ method: "POST", url: "https://x/inventory/v1" }, s5.env);
  t("m5c: inventory rejects non-GET methods", invPost.status === 405);

  /* m6: writer freeze reaches the Durable Object ticks — extract their freeze guards */
  const workerAll = src;
  t("m6a: repairTick checks the maintenance flag before any work", /async repairTick\(\)[\s\S]{0,400}?bbMaintRead\(this\.env[\s\S]{0,200}?bbMaintNoteFrozenTick\("repair"\)/.test(workerAll));
  t("m6b: settleTick checks the maintenance flag before any work", /async settleTick\(\)[\s\S]{0,400}?bbMaintRead\(this\.env[\s\S]{0,200}?bbMaintNoteFrozenTick\("settle"\)/.test(workerAll));
  t("m6c: sync routes call the freeze gate", (workerAll.match(/bbMaintGate\(env/g) || []).length >= 4);
  const learnRoute = workerAll.slice(workerAll.indexOf('/learn-sync/v1/'));
t("m6d: the freeze gate sits before the learn-sync settle auto-arm", learnRoute.indexOf("_frozenLearn") > -1 && learnRoute.indexOf("_frozenLearn") < learnRoute.indexOf("settlecfg"));

  console.log(`\nmaintenance-tests: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error("suite crashed:", e && e.stack || e); process.exit(1); });
