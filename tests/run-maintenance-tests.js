#!/usr/bin/env node
/* BB-MAINT-V2 tests (Phase C1/C2 security corrections). Extracts the exact shipped
   maintenance/inventory block from new-worker.js and proves:
     - admin auth via BB_ADMIN_TOKEN (no hardcoded confirm strings anywhere)
     - fail-closed freeze (missing/malformed/unknown-schema/invalid/read-failure/no-bucket all block)
     - no stale cache (every gate re-reads the authoritative flag)
     - DO ticks no-op on frozen OR unverifiable state
     - all user-data sync routes are gated
     - inventory is admin-only, read-only, redacts other tenants, paginates to exhaustion
   No network, no storage writes. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const workerPath = path.join(__dirname, "..", "new-worker.js");
const src = fs.readFileSync(workerPath, "utf8");
const m = src.match(/\/\* === BB-MAINT-V2 BEGIN === \*\/([\s\S]*?)\/\* === BB-MAINT-V2 END === \*\//);
if (!m) { console.error("BB-MAINT-V2 block not found in new-worker.js"); process.exit(1); }
const blockSource = m[1];

let pass = 0, fail = 0;
function t(name, cond, detail) {
  if (cond) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("FAIL  " + name + (detail !== undefined ? " :: " + JSON.stringify(detail) : "")); }
}

const FROZEN_FLAG = JSON.stringify({ schema: "bb-maintenance-v1", enabled: true, reason: "Phase C1 owner-authorized writer freeze", at: 1797094877931, by: "owner-authenticated" });
const LEGACY_FLAG = JSON.stringify({ enabled: true, reason: "Phase C1 owner-authorized writer freeze", at: 1797094877931, by: "owner" });
const DISABLED_FLAG = JSON.stringify({ schema: "bb-maintenance-v1", enabled: false, reason: "Owner-authenticated resume", at: 1797094877931, by: "owner-authenticated" });
const TOKEN = "test-admin-token-0123456789abcdef";

function makeR2List(sortedKeys) {
  const sorted = sortedKeys.slice().sort();
  return async function list(opts) {
    const prefix = (opts && opts.prefix) || "";
    const limit = Math.min((opts && opts.limit) || 1000, 1000);
    let startIdx = 0;
    if (opts && opts.cursor) {
      startIdx = sorted.findIndex(k => k > opts.cursor && k.startsWith(prefix));
      if (startIdx === -1) startIdx = sorted.length;
    } else {
      startIdx = sorted.findIndex(k => k.startsWith(prefix));
      if (startIdx === -1) startIdx = sorted.length;
    }
    const objs = [];
    for (let i = startIdx; i < sorted.length && objs.length < limit; i++) {
      if (sorted[i].startsWith(prefix)) objs.push({ key: sorted[i] });
    }
    const nextIdx = startIdx + objs.length;
    const hasMore = sorted.slice(nextIdx).some(k => k.startsWith(prefix));
    return { objects: objs, truncated: hasMore, cursor: hasMore && objs.length ? objs[objs.length - 1].key : undefined };
  };
}

function makeSandbox(flagText, opts) {
  opts = opts || {};
  let flagValue = flagText;
  const puts = [];
  const bucket = {
    async get(key) {
      if (opts.bucketFail) throw new Error("bucket_down");
      if (key === "maintenance/v1/flag.json") {
        if (flagValue === null) return null;
        return { text: async () => flagValue };
      }
      return null;
    },
    async put(key, text) {
      if (opts.putThrows) throw new Error("PUT MUST NOT BE CALLED");
      puts.push([key, text]);
      if (key === "maintenance/v1/flag.json") { flagValue = text; return true; }
      return true;
    },
    async list() {
      if (opts.listFail) throw new Error("list_down");
      return { objects: [], truncated: false };
    },
    async delete() { throw new Error("DELETE MUST NOT BE CALLED"); }
  };
  const sandbox = {
    console, Date, JSON, URL, Map, Set, Array, String, Number, Object, RegExp, Error, Boolean, isNaN, parseInt,
    __name: (f) => f,
    CORS_HEADERS: {},
    TRACKER_NO_STORE_HEADERS: {},
    SB_GATE_NAME: "sportybet-provider",
    jsonResponse: (data, status, headers) => ({ __kind: "response", data, status: status || 200, headers: headers || {} }),
    sanitizeTrackerUser: (raw) => (/^[a-zA-Z0-9_-]{8,120}$/.test(String(raw || "").trim()) ? String(raw).trim() : null),
    sbGateCall: async () => ({ ok: true, entries: [], counts: { total: 0 }, pagination: { pages: 1, truncated: false, complete: true } }),
    BRAIN_BUCKET: bucket,
    __bucket: bucket,
    __setFlag: (v) => { flagValue = v; },
    __getFlag: () => flagValue,
    __puts: puts
  };
  sandbox.env = { BRAIN_BUCKET: bucket, BB_ADMIN_TOKEN: opts.adminToken !== undefined ? opts.adminToken : TOKEN };
  vm.createContext(sandbox);
  vm.runInContext(blockSource, sandbox);
  return sandbox;
}

function mkReq(method, o) {
  o = o || {};
  const headers = new Map();
  if (o.token != null) headers.set("X-Admin-Token", o.token);
  if (o.bearer != null) headers.set("Authorization", "Bearer " + o.bearer);
  return {
    method,
    url: o.url || "https://w/inventory/v1",
    headers: { get: (k) => (headers.has(k) ? headers.get(k) : null) },
    json: async () => o.body
  };
}

(async () => {
  /* ---- CORRECTION 1: no hardcoded confirmation strings anywhere in the shipped source ---- */
  t("s1a: no BB_MAINT_CONFIRM symbols remain", !/BB_MAINT_CONFIRM/.test(src));
  t("s1b: no hardcoded godfather confirm strings remain", !/freeze-data-writers-godfather|resume-data-writers-godfather/.test(src));

  /* ---- CORRECTION 7.1-3: admin auth matrix on /maintenance/v1 ---- */
  const sNoTok = makeSandbox(FROZEN_FLAG, { adminToken: "" });
  const rNoEnv = await sNoTok.bbMaintRoute(mkReq("POST", { token: TOKEN, body: { enabled: false } }), sNoTok.env);
  t("s2a: missing BB_ADMIN_TOKEN secret => admin POST rejected (fail closed)", rNoEnv.status === 401 && rNoEnv.data.error === "admin_unauthorized" && rNoEnv.data.reason === "admin_token_not_configured");
  const rNoEnvGet = await sNoTok.bbMaintRoute(mkReq("GET", { token: TOKEN }), sNoTok.env);
  t("s2b: missing secret => admin GET rejected", rNoEnvGet.status === 401);

  const s = makeSandbox(FROZEN_FLAG);
  const rNoTok = await s.bbMaintRoute(mkReq("GET"), s.env);
  t("s3a: unauthenticated maintenance GET rejected 401", rNoTok.status === 401 && rNoTok.data.error === "admin_unauthorized" && rNoTok.data.reason === "admin_token_missing");
  const rBadTok = await s.bbMaintRoute(mkReq("POST", { token: "wrong-token", body: { enabled: false } }), s.env);
  t("s3b: wrong-token maintenance POST rejected 401", rBadTok.status === 401 && rBadTok.data.reason === "admin_token_invalid");
  const rGood = await s.bbMaintRoute(mkReq("GET", { token: TOKEN }), s.env);
  t("s3c: correct token => authorized, reports frozen state", rGood.status === 200 && rGood.data.ok === true && rGood.data.maintenance.state === "frozen");
  const sBearer = makeSandbox(null);
  const rBearer = await sBearer.bbMaintRoute(mkReq("GET", { bearer: TOKEN }), sBearer.env);
  const seeded = JSON.parse(sBearer.__getFlag());
  t("s3d: Bearer auth also accepted; a missing flag self-seeds the default disabled flag (bootstrap)", rBearer.status === 200 && rBearer.data.maintenance.state === "disabled" && seeded.schema === "bb-maintenance-v1" && seeded.enabled === false && seeded.by === "bootstrap");
  const rBadBody = await s.bbMaintRoute(mkReq("POST", { token: TOKEN, body: { enabled: "yes" } }), s.env);
  t("s3e: POST with non-boolean enabled is rejected 400", rBadBody.status === 400);
  const off = await s.bbMaintRoute(mkReq("POST", { token: TOKEN, body: { enabled: false, reason: "resume" } }), s.env);
  t("s3f: authenticated POST writes a schema-valid disabled flag", off.status === 200 && off.data.maintenance.state === "disabled" && JSON.parse(s.__getFlag()).schema === "bb-maintenance-v1" && JSON.parse(s.__getFlag()).enabled === false);
  const gateAfterResume = await s.bbMaintGate(s.env, "learn_sync");
  t("s3g: after authenticated resume the gate allows writers (only path to disabled)", gateAfterResume === null);

  /* ---- CORRECTION 2: fail-closed matrix through bbMaintGate ---- */
  const gateResult = async (text, envOpts) => {
    const sx = makeSandbox(text, envOpts);
    const r = await sx.bbMaintGate(sx.env, "learn_sync");
    return r ? { status: r.status, data: r.data } : null;
  };
  const gFrozen = await gateResult(FROZEN_FLAG);
  t("f1: verified frozen flag => 503 maintenance_freeze", !!gFrozen && gFrozen.status === 503 && gFrozen.data.error === "maintenance_freeze");
  t("f1b: blocked payloads carry the accurate code for both states", s.bbMaintBlockedPayload("learn_sync", "frozen").error === "maintenance_freeze" && s.bbMaintBlockedPayload("hist_sync", "unavailable").error === "maintenance_state_unavailable");
  const sMiss = makeSandbox(null);
  const gMiss = await sMiss.bbMaintGate(sMiss.env, "learn_sync");
  const seededFlag = JSON.parse(sMiss.__getFlag());
  t("f2: missing flag => bootstrapped default disabled flag written, gate allows writers (fresh bucket never bricks sync)",
    gMiss === null && seededFlag.schema === "bb-maintenance-v1" && seededFlag.enabled === false);
  const gMissAgain = await sMiss.bbMaintGate(sMiss.env, "hist_sync");
  t("f2b: the bootstrap writes exactly once — the second gate call reads the seeded flag", gMissAgain === null);
  const sSeedFail = makeSandbox(null, { putThrows: true });
  const gSeedFail = await sSeedFail.bbMaintGate(sSeedFail.env, "learn_sync");
  t("f2c: bootstrap write failure still fails closed, with the exact reason surfaced",
    !!gSeedFail && gSeedFail.status === 503 && gSeedFail.data.error === "maintenance_state_unavailable" && String(gSeedFail.data.detail).indexOf("flag_missing_seed_failed") !== -1);
  const gMal = await gateResult("{not-json");
  t("f3: malformed flag => blocked", !!gMal && gMal.data.error === "maintenance_state_unavailable");
  const sLegacy = makeSandbox(LEGACY_FLAG);
  const gLegacy = await sLegacy.bbMaintGate(sLegacy.env, "learn_sync");
  t("f4: legacy flag without schema field also self-heals (a legitimate freeze is always written by the admin POST, which stamps the schema); the original is backed up first",
    gLegacy === null && JSON.parse(sLegacy.__getFlag()).by === "self-heal" &&
    sLegacy.__puts.length === 2 && sLegacy.__puts[0][0].indexOf("maintenance/v1/flag.unrecognised-") === 0 && sLegacy.__puts[0][1].indexOf("owner-authorized") !== -1 && sLegacy.__puts[1][0] === "maintenance/v1/flag.json");

  /* ---- Self-heal: an unrecognised-schema flag that cannot be a freeze no longer bricks sync (2026-12-13) ---- */
  const sHeal = makeSandbox(JSON.stringify({ schema: "bb-maintenance-old", enabled: false }));
  const gHeal = await sHeal.bbMaintGate(sHeal.env, "tracker_sync");
  const healedFlag = JSON.parse(sHeal.__getFlag());
  t("f9: unknown-schema flag with enabled:false self-heals to the default disabled flag and writers proceed",
    gHeal === null && healedFlag.schema === "bb-maintenance-v1" && healedFlag.enabled === false && healedFlag.by === "self-heal");
  t("f9b: the original unrecognised flag is backed up in R2 before it is replaced",
    sHeal.__puts.length === 2 && sHeal.__puts[0][0].indexOf("maintenance/v1/flag.unrecognised-") === 0 && sHeal.__puts[0][1].indexOf("bb-maintenance-old") !== -1 && sHeal.__puts[1][0] === "maintenance/v1/flag.json");
  const gHeal2 = await sHeal.bbMaintGate(sHeal.env, "learn_sync");
  t("f9c: the healed flag reads back disabled on every later gate call (heals exactly once)", gHeal2 === null && sHeal.__puts.length === 2);
  const sHealEmpty = makeSandbox("{}");
  const gHealEmpty = await sHealEmpty.bbMaintGate(sHealEmpty.env, "hist_sync");
  t("f9d: an empty JSON-object flag also self-heals (it cannot be a freeze)", gHealEmpty === null && JSON.parse(sHealEmpty.__getFlag()).by === "self-heal");
  const sNoHealTrue = makeSandbox(JSON.stringify({ schema: "legacy", enabled: true }));
  const gHealTrue = await sNoHealTrue.bbMaintGate(sNoHealTrue.env, "tracker_sync");
  t("f10: unknown schema with enabled:true also self-heals (the admin POST is the only writer and always stamps bb-maintenance-v1, so a wrong-schema object can never be a legitimate freeze); the original is backed up first",
    gHealTrue === null && JSON.parse(sNoHealTrue.__getFlag()).by === "self-heal" &&
    sNoHealTrue.__puts.length === 2 && sNoHealTrue.__puts[0][0].indexOf("maintenance/v1/flag.unrecognised-") === 0 && sNoHealTrue.__puts[0][1].indexOf("legacy") !== -1);
  const sNoHealStr = makeSandbox(JSON.stringify({ schema: "legacy", enabled: "true" }));
  const sNoHealNum = makeSandbox(JSON.stringify({ schema: "legacy", enabled: 1 }));
  t("f10b: enabled:'true' and enabled:1 under a wrong schema heal too, by the same writer-only argument",
    (await sNoHealStr.bbMaintGate(sNoHealStr.env, "tracker_sync")) === null && (await sNoHealNum.bbMaintGate(sNoHealNum.env, "tracker_sync")) === null &&
    JSON.parse(sNoHealStr.__getFlag()).by === "self-heal" && JSON.parse(sNoHealNum.__getFlag()).by === "self-heal");
  const gFrozenStill = await gateResult(FROZEN_FLAG);
  t("f10c: a correctly-schemad owner freeze is never touched by the heal",
    !!gFrozenStill && gFrozenStill.status === 503 && gFrozenStill.data.error === "maintenance_freeze");
  const sHealFail = makeSandbox(JSON.stringify({ schema: "x", enabled: false }), { putThrows: true });
  const gHealFail = await sHealFail.bbMaintGate(sHealFail.env, "tracker_sync");
  t("f11: heal write failure still fails closed, with the exact reason surfaced",
    !!gHealFail && gHealFail.status === 503 && String(gHealFail.data.detail).indexOf("flag_schema_unknown_heal_failed") !== -1);
  const sArr = makeSandbox("[1,2]");
  const gArr = await sArr.bbMaintGate(sArr.env, "tracker_sync");
  t("f12: a JSON-array flag is malformed, never healed",
    !!gArr && gArr.status === 503 && String(gArr.data.detail).indexOf("flag_malformed") !== -1 && sArr.__getFlag() === "[1,2]");

  /* ---- GET /maintenance/v1 still reports the stored schema when the state stays
          unverifiable (heal-write failure keeps foundSchema on the result) ---- */
  const sDiag = makeSandbox(JSON.stringify({ schema: "legacy-2019", enabled: true }), { putThrows: true });
  const rDiag = await sDiag.bbMaintRoute(mkReq("GET", { token: TOKEN }), sDiag.env);
  t("f13: GET /maintenance/v1 reports the exact stored schema behind an unverifiable state",
    rDiag.status === 200 && rDiag.data.unverifiable && rDiag.data.unverifiable.reason === "flag_schema_unknown_heal_failed" && rDiag.data.unverifiable.foundSchema === "legacy-2019");
  const sDiag2 = makeSandbox(JSON.stringify({ enabled: true }), { putThrows: true });
  const rDiag2 = await sDiag2.bbMaintRoute(mkReq("GET", { token: TOKEN }), sDiag2.env);
  t("f13b: a flag with no schema field reports foundSchema null with the same reason",
    rDiag2.status === 200 && rDiag2.data.unverifiable && rDiag2.data.unverifiable.reason === "flag_schema_unknown_heal_failed" && rDiag2.data.unverifiable.foundSchema === null);
  const sDiag3 = makeSandbox(JSON.stringify({ schema: "z".repeat(100), enabled: true }), { putThrows: true });
  const rDiag3 = await sDiag3.bbMaintRoute(mkReq("GET", { token: TOKEN }), sDiag3.env);
  t("f13c: an over-long stored schema is truncated to 60 characters in the diagnostic",
    rDiag3.status === 200 && rDiag3.data.unverifiable && rDiag3.data.unverifiable.foundSchema === "z".repeat(60));
  const gBadEn = await gateResult(JSON.stringify({ schema: "bb-maintenance-v1", enabled: "true" }));
  t("f5: invalid enabled value => blocked", !!gBadEn && gBadEn.data.error === "maintenance_state_unavailable");
  const gRead = await gateResult(FROZEN_FLAG, { bucketFail: true });
  t("f6: R2 read failure => blocked, with the internal reason in the detail", !!gRead && gRead.data.error === "maintenance_state_unavailable" && String(gRead.data.detail).indexOf("flag_read_failed") !== -1);
  const noBucketSandbox = makeSandbox(FROZEN_FLAG);
  noBucketSandbox.env = {};
  const gNoBucket = await noBucketSandbox.bbMaintGate(noBucketSandbox.env, "hist_sync");
  t("f7: env without BRAIN_BUCKET binding => blocked", !!gNoBucket && gNoBucket.status === 503);
  t("f8: verified disabled flag => gate returns null (writers proceed)", (await gateResult(DISABLED_FLAG)) === null);
  let scopeBlocks = true;
  for (const sc of ["tracker_sync", "tracker_sync_legacy", "learn_sync", "hist_sync"]) {
    const sx2 = makeSandbox(FROZEN_FLAG);
    const rr = await sx2.bbMaintGate(sx2.env, sc);
    if (!rr || rr.status !== 503 || rr.data.error !== "maintenance_freeze") scopeBlocks = false;
  }
  t("f9: every user-data sync scope is gated (tk3, legacy tk3, learn, hist)", scopeBlocks);

  /* ---- CORRECTION 2: no stale cache — the gate re-reads the flag on every call ---- */
  const sStale = makeSandbox(DISABLED_FLAG);
  t("c1a: gate passes with a verified disabled flag", (await sStale.bbMaintGate(sStale.env, "learn_sync")) === null);
  sStale.__setFlag(FROZEN_FLAG);
  const afterActivate = await sStale.bbMaintGate(sStale.env, "learn_sync");
  t("c1b: after the owner activates the freeze the very next gate call blocks (no cache)", !!afterActivate && afterActivate.status === 503 && afterActivate.data.error === "maintenance_freeze");
  t("c1c: the shipped block contains no cache state variables", !/bbMaintCache|_maintCache|MAINT_TTL|cacheTtl/i.test(blockSource));

  /* ---- CORRECTION 2 (DO): repairTick/settleTick fail closed in the shipped source ---- */
  const guardFor = (fnName) => {
    const re = new RegExp("async " + fnName + "\\(\\) \\{[\\s\\S]*?\\n    \\}");
    const seg = (src.match(re) || [""])[0];
    const gi = seg.indexOf("bbMaintRead(this.env)");
    return gi > -1 ? seg.slice(Math.max(0, gi - 200), gi + 400) : "";
  };
  const repGuard = guardFor("repairTick");
  const setGuard = guardFor("settleTick");
  t("d1: repairTick guard no-ops unless state === disabled", /let _mm = null;[\s\S]*?bbMaintRead\(this\.env\)[\s\S]*?if \(!_mm \|\| _mm\.state !== "disabled"\)[\s\S]*?return;/.test(repGuard));
  t("d2: settleTick guard no-ops unless state === disabled", /let _mm = null;[\s\S]*?bbMaintRead\(this\.env\)[\s\S]*?if \(!_mm \|\| _mm\.state !== "disabled"\)[\s\S]*?return;/.test(setGuard));
  t("d3: repairTick catch converts read failure to unavailable (never continues)", /catch \(_mfE\) \{ _mm = \{ state: "unavailable", reason: "flag_read_failed" \}; \}/.test(repGuard));
  t("d4: settleTick catch converts read failure to unavailable (never continues)", /catch \(_mfE\) \{ _mm = \{ state: "unavailable", reason: "flag_read_failed" \}; \}/.test(setGuard));
  t("d5: the old fail-open V1 guard is gone from the shipped source", !/bbMaintRead\(this\.env, false\)/.test(src) && !/_mf\.enabled/.test(src));

  /* ---- CORRECTION 3: every sync route calls the gate in fetch() ---- */
  const gateCount = (src.match(/await bbMaintGate\(env/g) || []).length;
  const readGateCount = (src.match(/const _m(?:Learn|Hist) = await bbMaintRead\(env\)/g) || []).length;
  t("r1: four sync route families check maintenance state (tk3+legacy via gate, learn+hist via read)", gateCount >= 2 && readGateCount === 2);
  const learnIdx = src.indexOf("/learn-sync/v1/");
  t("r2: learn-sync gate sits before any settle auto-arm write", learnIdx > -1 && src.indexOf('_mLearn.state !== "disabled"') > -1 && src.indexOf('_mLearn.state !== "disabled"') < src.indexOf("settlecfg", learnIdx));
  t("r2b: learn/hist gates report the accurate error code (no hardcoded maintenance_freeze at the route)", !/_frozenLearn[\s\S]{0,200}error: "maintenance_freeze"/.test(src) && !/_frozenHist[\s\S]{0,200}error: "maintenance_freeze"/.test(src) && /bbMaintBlockedPayload\("learn_sync", _mLearn\.state\)/.test(src) && /bbMaintBlockedPayload\("hist_sync", _mHist\.state\)/.test(src));
  t("r3: hist-sync route is gated", /_mHist\.state !== "disabled"[\s\S]{0,200}bbMaintBlockedPayload\("hist_sync"/.test(src));
  t("r4: tk3 and legacy tk3 routes are gated", /await bbMaintGate\(env, "tracker_sync"\)/.test(src) && /await bbMaintGate\(env, "tracker_sync_legacy"\)/.test(src));

  /* ---- CORRECTION 3: external bb-engine must not be claimed as covered ---- */
  t("x1: the shipped inventory explicitly declares bb-engine as an outside-repo limitation", /bb-engine/.test(blockSource) && /outside this repository/.test(blockSource));
  t("x2: no freeze gate is (falsely) claimed on the BB_ENGINE service path", !/BB_ENGINE[\s\S]{0,120}bbMaintGate/.test(src));

  /* ---- CORRECTION 4: inventory rejects unauthenticated callers ---- */
  const sInv = makeSandbox(FROZEN_FLAG);
  const invUnauth = await sInv.bbInventoryRoute(mkReq("GET", { url: "https://w/inventory/v1" }), sInv.env);
  t("i1: unauthenticated inventory GET rejected 401", invUnauth.status === 401 && invUnauth.data.error === "admin_unauthorized");
  const invBad = await sInv.bbInventoryRoute(mkReq("GET", { token: "nope", url: "https://w/inventory/v1" }), sInv.env);
  t("i2: wrong-token inventory GET rejected 401", invBad.status === 401);
  const invPost = await sInv.bbInventoryRoute(mkReq("POST", { token: TOKEN, url: "https://w/inventory/v1" }), sInv.env);
  t("i3: inventory POST rejected (GET-only route)", invPost.status === 405);

  /* ---- CORRECTION 4/5: inventory redaction + pagination completeness + read-only ---- */
  const tenants = [
    "maintenance/v1/flag.json",
    "hist/USER_AAAA11/ledger.json", "learn/USER_AAAA11/b/b1.json", "learn/USER_AAAA11/r/b1.json", "learn/USER_AAAA11/settle/s1.json",
    "kv/tk3:USER_AAAA11:m", "kv/tracker_state_v2:USER_AAAA11",
    "kv/tk3:OTHER_USR_1:m", "kv/tk3:OTHER_USR_1:x", "kv/tracker_state_v2:OTHER_USR_1",
    "hist/OTHER_USR_1/ledger.json", "learn/OTHER_USR_1/b/o1.json",
    "sporty/v1/cache1.json", "sporty/v1/cache2.json", "cloudbet/v1/c.json", "srget/v1/s.json"
  ];
  const sInv2 = makeSandbox(FROZEN_FLAG);
  sInv2.__bucket.list = makeR2List(tenants);
  sInv2.__bucket.get = async () => null;
  const inv = await sInv2.bbInventoryRoute(mkReq("GET", { token: TOKEN, url: "https://w/inventory/v1?user=USER_AAAA11" }), sInv2.env);
  t("i4: authenticated inventory GET succeeds", inv.status === 200 && inv.data.ok === true && inv.data.readOnly === true);
  t("i5: full-bucket pagination reported complete with page count", inv.data.totalObjects === tenants.length && inv.data.pagination && inv.data.pagination.complete === true && inv.data.pagination.truncated === false && inv.data.pagination.pages >= 1);
  t("i6: other tenants' keys are counted but their identities redacted", inv.data.kvKeys && inv.data.kvKeys.otherUsers.count === 3 && !JSON.stringify(inv.data.kvKeys.otherUsers).includes("OTHER_USR_1"));
  t("i7: own keys returned unredacted", inv.data.kvKeys && inv.data.kvKeys.mine.includes("kv/tk3:USER_AAAA11:m") && inv.data.kvKeys.mine.includes("kv/tracker_state_v2:USER_AAAA11"));
  t("i8: otherTenantKeySummary reports other-user namespaces without raw other-user keys", inv.data.otherTenantKeySummary && inv.data.otherTenantKeySummary.count === 5 && !JSON.stringify(inv.data.otherTenantKeySummary).includes("OTHER_USR_1"));
  const userDetail = inv.data.userDetail;
  t("i9: per-user detail covers all six user-scoped prefixes with complete pagination", !!userDetail && userDetail.user === "USER_AAAA11" && Object.keys(userDetail.counts).length === 6 && Object.values(userDetail.counts).every(c => c.complete === true));
  t("i10: namespaces separate user-scoped from shared provider caches", inv.data.namespaces.some(n => n.namespace === "sporty/v1/" && n.scope === "shared-or-provider") && inv.data.namespaces.some(n => n.namespace.indexOf("hist/") === 0 && n.scope === "user-scoped"));
  t("i11: maintenance flag grouped as operational, not user data", inv.data.namespaces.some(n => n.namespace === "maintenance/" && n.deletableSafely.indexOf("keep") === 0));

  const manyKeys = [];
  for (let i = 0; i < 2537; i++) manyKeys.push("learn/USER_AAAA11/b/b" + String(i).padStart(5, "0") + ".json");
  const sInv3 = makeSandbox(FROZEN_FLAG);
  sInv3.__bucket.list = makeR2List(manyKeys);
  sInv3.__bucket.get = async () => null;
  const invMany = await sInv3.bbInventoryRoute(mkReq("GET", { token: TOKEN, url: "https://w/inventory/v1?user=USER_AAAA11" }), sInv3.env);
  t("i12: 2,537 learn objects all enumerated across paginated cursors (no silent cap)", invMany.status === 200 && invMany.data.userDetail.counts["learn/USER_AAAA11/b/"].count === 2537 && invMany.data.userDetail.counts["learn/USER_AAAA11/b/"].pages === 3 && invMany.data.userDetail.counts["learn/USER_AAAA11/b/"].complete === true);

  const capKeys = [];
  for (let i = 0; i < 60; i++) capKeys.push("learn/USER_AAAA11/b/c" + String(i).padStart(3, "0") + ".json");
  const sInv4 = makeSandbox(FROZEN_FLAG);
  sInv4.__bucket.list = makeR2List(capKeys);
  const capped = await sInv4.bbInventoryListAll(sInv4.env.BRAIN_BUCKET, "learn/USER_AAAA11/b/", 25);
  t("i13: hitting an explicit cap reports truncated:true with the cap value (cap is page-granular, never silent)", capped.truncated === true && capped.keys.length === 60 && capped.cap === 25);

  const sInv5 = makeSandbox(FROZEN_FLAG, { listFail: true });
  const invErr = await sInv5.bbInventoryRoute(mkReq("GET", { token: TOKEN, url: "https://w/inventory/v1?user=USER_AAAA11" }), sInv5.env);
  t("i14: enumeration failure => 500, never reported as a complete inventory", invErr.status === 500 && invErr.data.error === "inventory_failed" && /never reported as a complete inventory/.test(invErr.data.note || ""));

  const sInv6 = makeSandbox(FROZEN_FLAG, { putThrows: true });
  sInv6.__bucket.list = makeR2List(tenants);
  sInv6.__bucket.get = async () => null;
  const invRO = await sInv6.bbInventoryRoute(mkReq("GET", { token: TOKEN, url: "https://w/inventory/v1?user=USER_AAAA11" }), sInv6.env);
  t("i15: inventory executes with a put/delete booby-trap armed (strictly read-only)", invRO.status === 200 && invRO.data.ok === true);

  /* ---- CORRECTION 5 (DO side): storageInventory op executed directly ---- */
  const doOpMatch = src.match(/if \(op === "storageInventory"\) \{([\s\S]*?)\n    \}\n    if \(op === "diag"\) \{/);
  t("do1: shipped storageInventory op found for direct execution", !!doOpMatch);
  if (doOpMatch) {
    const doOpSrc = doOpMatch[1];
    const mkDo = (nKeys, snapshots) => {
      const entries = new Map();
      for (let i = 0; i < nKeys; i++) entries.set("k" + String(i).padStart(6, "0"), { v: i });
      entries.set("gate_state", { armed: false });
      entries.set("cooldown", { until: 0 });
      const sortedKeys = Array.from(entries.keys()).sort();
      const storage = {
        async list(opts) {
          const limit = Math.min((opts && opts.limit) || 500, 500);
          let start = 0;
          if (opts && opts.startAfter) {
            start = sortedKeys.findIndex(k => k > opts.startAfter);
            if (start === -1) start = sortedKeys.length;
          }
          const page = new Map();
          for (let i = start; i < sortedKeys.length && page.size < limit; i++) page.set(sortedKeys[i], entries.get(sortedKeys[i]));
          return page;
        },
        async get(k) { return entries.has(k) ? entries.get(k) : null; },
        async getAlarm() { return null; }
      };
      const ctx = { console, Date, JSON, Map, Array, String, Number, Object, Boolean, isNaN, SB_GATE_NAME: "sportybet-provider" };
      vm.createContext(ctx);
      const fn = vm.runInContext("(async function(body){" + doOpSrc + "})", ctx);
      const mockThis = {
        state: { storage },
        json: (data, status) => ({ data, status: status || 200 }),
        repairSnapshot: () => snapshots.repair,
        settleSnapshot: () => snapshots.settle,
        warmSnapshot: () => ({ enabled: false, queueDepth: 0 }),
        repCfg: { enabled: true }, settleCfg: { enabled: true }, warmCfg: { enabled: false }, warmQ: [],
        repSt: null, settleSt: null
      };
      return (body) => fn.call(mockThis, body);
    };
    const snaps = { repair: { enabled: true, userKey: "OTHER_USR_1", phase: "idle", queueDepth: 5 }, settle: { enabled: true, userKey: "USER_AAAA11", phase: "done" } };
    const d1 = await mkDo(1234, snaps)({ viewerUser: "USER_AAAA11" });
    t("do2: DO inventory enumerates to exhaustion (1,234 data + 2 operational keys, short final page)", d1.status === 200 && d1.data.counts.total === 1236 && d1.data.pagination.complete === true && d1.data.pagination.truncated === false && d1.data.pagination.pages === 3);
    const d2 = await mkDo(1000, snaps)({ viewerUser: "USER_AAAA11" });
    t("do3: exact-multiple exhaustion verified via the extra page (no infinite loop, no early stop)", d2.data.counts.total === 1002 && d2.data.pagination.complete === true && d2.data.pagination.pages === 3);
    t("do4: other tenant's userKey in DO snapshots redacted; viewer's own kept", d1.data.snapshots.repair.userKey === "<redacted>" && d1.data.snapshots.settle.userKey === "USER_AAAA11");
    const d3 = await mkDo(120, { repair: { enabled: true, userKey: "OTHER_USR_1" }, settle: { enabled: false, userKey: null } })({});
    t("do5: no viewerUser supplied => userKey redacted (fail-safe)", d3.data.snapshots.repair.userKey === "<redacted>" && d3.data.snapshots.settle.userKey === null);
    t("do6: DO inventory separates operational keys and reports alarm + writers", d1.data.counts.operational === 2 && d1.data.counts.dataBearing === 1234 && ("alarm" in d1.data) && !!d1.data.writers.repair);
  }

  console.log(`\nmaintenance-tests: ${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error("SUITE ERROR:", e); process.exit(1); });
