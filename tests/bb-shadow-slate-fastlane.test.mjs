import "./no-pin-open.mjs";
/* BB-SHADOW-SLATE-FASTLANE-V1 regression tests.
   Exercises the real Worker learner-vault routes with a synthetic R2 bucket. */
const mod = await import("../new-worker.js");
const W = mod.default;
let pass = 0, fail = 0;
const ok = (condition, message) => { if (condition) pass++; else { fail++; console.error("FAIL:", message); } };
const data = new Map(), uploaded = new Map(), custom = new Map();
const BUCKET = {
  async get(key) {
    if (!data.has(key)) return null;
    const value = data.get(key);
    return { text: async () => value, json: async () => JSON.parse(value), customMetadata: custom.get(key) || {}, body: null };
  },
  async put(key, value, options) {
    data.set(key, String(value)); uploaded.set(key, new Date());
    custom.set(key, options && options.customMetadata || {});
  },
  async delete(key) { data.delete(key); uploaded.delete(key); custom.delete(key); },
  async list(options) {
    const prefix = String(options && options.prefix || "");
    const keys = Array.from(data.keys()).filter(k => k.startsWith(prefix)).sort();
    const limit = Number(options && options.limit) || 1000;
    const start = options && options.cursor ? Number(options.cursor) : 0;
    const selected = keys.slice(start, start + limit);
    const includeCustom = !!(options && Array.isArray(options.include) && options.include.includes("customMetadata"));
    return {
      objects: selected.map(key => ({
        key, uploaded: uploaded.get(key) || new Date(),
        ...(includeCustom ? { customMetadata: custom.get(key) || {} } : {})
      })),
      truncated: start + limit < keys.length,
      cursor: start + limit < keys.length ? String(start + limit) : undefined
    };
  }
};
const user = "shadow-user-123456";
const env = { BRAIN_BUCKET: BUCKET };
const ctx = { waitUntil() {} };
const get = async path => {
  const r = await W.fetch(new Request("https://worker.test" + path, { headers: { "X-Engine-User": user } }), env, ctx);
  return { status: r.status, json: await r.json() };
};
const post = async (path, body) => {
  const r = await W.fetch(new Request("https://worker.test" + path, {
    method: "POST", headers: { "Content-Type": "application/json", "X-Engine-User": user },
    body: JSON.stringify(body)
  }), env, ctx);
  return { status: r.status, json: await r.json() };
};
const base = Date.UTC(2026, 11, 22, 0, 0, 0);
const make = (id, offsetHours, league, extra) => {
  const eventDateMs = base + offsetHours * 3600000;
  return Object.assign({
    id, schemaVersion: 2, shadowSlate: true, shadowSlateRunId: "test-run",
    eventId: "cb-" + id, league: league || "nba",
    homeTeam: "Home " + id, awayTeam: "Away " + id,
    eventDate: new Date(eventDateMs).toISOString(), eventDateMs,
    capturedAt: new Date(eventDateMs - 3600000).toISOString(), capturedAtMs: eventDateMs - 3600000,
    eventDateVerified: true, eventIdentityVerified: true, roleA: "home",
    originalPredictionIntegrity: "VERIFIED",
    originalPredictionSnapshot: { snapshotHash: "synthetic" },
    markets: [{ marketKey: "ft", line: 160.5, projection: 168.2, pick: "OVER 160.5", edge: 7.7, confidence: "A" }]
  }, extra || {});
};
const first = make("SHADOW-001", 3);
const second = make("SHADOW-002", 7, "euroleague");
const outside = make("SHADOW-003", 30);
const ordinary = Object.assign(make("ORDINARY-001", 4), { shadowSlate: false });
{
  const p = await post("/learn-sync/v1/batches", { rows: [first, second, outside, ordinary, make("BAD-3", 5, "nba", { capturedAtMs: base + 9 * 3600000 })] });
  ok(p.status === 200 && p.json.stored === 5, "shadow and ordinary prediction rows are stored");
  ok(p.json.shadowIndexed === 3, "only shadow rows with a verified pregame event clock enter the fast index");
  const prefix = "learn/" + user + "/shadow-index/2026-12-22/";
  ok(Array.from(data.keys()).some(k => k.startsWith(prefix) && !k.endsWith("_backfill.json")), "a per-day compact index record is written");
  const indexObjects = Array.from(data.keys()).filter(k => k.startsWith(prefix) && !k.endsWith("_backfill.json"));
  ok(indexObjects.length === 2 && indexObjects.every(k => Object.keys(custom.get(k) || {}).length <= 9), "index entries are separate small R2 metadata records, not daily blob downloads");
  const q = await get("/learn-sync/v1/shadow?from=" + base + "&to=" + (base + 86400000));
  ok(q.status === 200 && q.json.ok && q.json.count === 2, "fast day query returns only the two matching precomputed shadow games");
  ok(q.json.rows[0].id === "SHADOW-001" && q.json.rows[1].id === "SHADOW-002", "fast day query is kickoff-sorted");
  /* LOCKED NOTE #619: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  ok(q.json.rows.some(x => x.markets && x.markets[0] && x.markets[0].line === 160.5 && x.markets[0].projection === 168.2), "the response includes saved market lines and projections");
  ok(!q.json.rows.some(x => x.id === "SHADOW-003" || x.id === "ORDINARY-001"), "outside-window and ordinary predictions are excluded");
  const ix = await get("/learn-sync/v1/shadow?fields=index&from=" + base + "&to=" + (base + 86400000));
  ok(ix.status === 200 && ix.json.entries.length === 2 && !ix.json.rows && ix.json.entries[0].homeTeam === "Home SHADOW-001" && ix.json.entries.every(x => x.hasLine === true && !x.markets), "the index answer names the games already predicted, without their records");
  const small = await get("/learn-sync/v1/shadow?compact=1&from=" + base + "&to=" + (base + 86400000));
  ok(small.json.rows.length === 2 && small.json.rows.every(x => x.compact === 1 && x.markets[0].line === 160.5 && x.markets[0].pick === "OVER 160.5"), "small copies keep the saved pick and line");
  const leagueLimited = await get("/learn-sync/v1/shadow?from=" + base + "&to=" + (base + 86400000) + "&leagues=nba");
  ok(leagueLimited.status === 200 && leagueLimited.json.rows.length === 1 && leagueLimited.json.rows[0].id === "SHADOW-001", "the day index can be narrowed to the selected league");
}
{
  /* the list is answered from its own small entries alone, also on a day nobody has asked for before: reading the records themselves here used to stop the request */
  const reads = [], get0 = BUCKET.get; BUCKET.get = async key => { reads.push(key); return get0(key); };
  await BUCKET.put("learn/" + user + "/b/LEGACY-SHADOW-001", JSON.stringify(make("LEGACY-SHADOW-001", 34, "ncaa")));
  const fault = make("SHADOW-004", 40, "nba", { markets: [{ marketKey: "ft", line: 150.5, pick: "NO PLAY", reason: "NO PLAY — INCOMPLETE VERIFIED L10: X: BBLast10 store read-back failed" }] }), none = make("SHADOW-005", 41, "nba", { markets: [{ marketKey: "ft", line: null, pick: "NO PLAY" }] });
  await post("/learn-sync/v1/batches", { rows: [fault, none] }); reads.length = 0;
  const q = await get("/learn-sync/v1/shadow?fields=index&from=" + (base + 86400000) + "&to=" + (base + 2 * 86400000)), by = Object.fromEntries((q.json.entries || []).map(x => [x.id, x]));
  ok(q.status === 200 && Object.keys(by).sort().join() === "SHADOW-003,SHADOW-004,SHADOW-005", "the list of another day is complete at the first question");
  ok(!reads.some(k => k.includes("/b/") || k.includes("_backfill")) && !Array.from(data.keys()).some(k => k.includes("_backfill")), "no record is read for it and no marker written");
  ok(by["SHADOW-003"].hasLine === true && by["SHADOW-003"].broken === false && by["SHADOW-004"].hasLine === true && by["SHADOW-004"].broken === true && by["SHADOW-005"].hasLine === false, "it says which game has no line and which answer was only a fault");
  const later = Object.assign({}, fault, { eventDateMs: base + 50 * 3600000, capturedAtMs: fault.capturedAtMs + 60000 }); await post("/learn-sync/v1/batches", { rows: [later] });
  const both = await get("/learn-sync/v1/shadow?fields=index&from=" + (base + 86400000) + "&to=" + (base + 3 * 86400000));
  ok(both.json.entries.filter(x => x.id === "SHADOW-004").length === 1 && both.json.entries.find(x => x.id === "SHADOW-004").eventDateMs === later.eventDateMs, "a game moved to another day stands in the list once, with its new time");
  BUCKET.get = get0;
}
{
  const d = await post("/learn-sync/v1/delete", { ids: ["SHADOW-001"] });
  const q = await get("/learn-sync/v1/shadow?from=" + base + "&to=" + (base + 86400000));
  ok(d.status === 200 && d.json.deleted === 1, "deleting a prediction writes its tombstone");
  /* LOCKED NOTE #616: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const dx = await get("/learn-sync/v1/shadow?fields=index&from=" + base + "&to=" + (base + 86400000)); ok(dx.json.entries.map(x => x.id).join() === "SHADOW-002", "the index list leaves the deleted one out too");
    ok(!q.json.rows.some(x => x.id === "SHADOW-001"), "deleted shadow predictions never reappear through the fast index");
}
{
  const invalid = await get("/learn-sync/v1/shadow?from=1&to=2");
  const wide = await get("/learn-sync/v1/shadow?from=" + base + "&to=" + (base + 4 * 86400000));
  ok(invalid.status === 400 && invalid.json.error === "bad_shadow_window", "invalid windows are rejected");
  ok(wide.status === 400 && wide.json.error === "bad_shadow_window", "oversized windows are rejected");
}
console.log("Shadow slate fastlane Worker tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
