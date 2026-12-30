/* PART of new-worker.js. */

function sbRepNewState() {
  return {
    phase: "idle",
    queue: [],
    idxCursor: 0,
    repCursor: 0,
    lastScanAt: 0,
    batchesTotal: 0,
    repairedTotal: 0,
    counts: {},
    startedAt: null,
    finishedAt: null,
    lastTickAt: 0,
    lastTickOutcome: null,
    lastError: null,
    nextAlarmAt: 0
  };
}
__name(sbRepNewState, "sbRepNewState");
function sbRepNormLg(lg) {
  return String(lg || "unknown").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "unknown";
}
__name(sbRepNormLg, "sbRepNormLg");
function sbRepTeamKey(league, id, name) {
  const lg = sbRepNormLg(league);
  const cid = id == null ? "" : String(id).trim();
  if (/^\d+$/.test(cid)) return lg + ":id:" + cid;
  const nm = String(name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return nm ? lg + ":n:" + nm : "";
}
__name(sbRepTeamKey, "sbRepTeamKey");
function sbRepShardAddGame(teams, key, g) {
  if (!teams || !key || !Number.isFinite(g.ts) || !Number.isFinite(g.scored) || !Number.isFinite(g.allowed)) return;
  let list = teams[key];
  if (!Array.isArray(list)) list = teams[key] = [];
  const known = list.find(function (x) { return g.gid != null && x[3] != null ? String(x[3]) === String(g.gid) : Number(x[0]) === Number(g.ts); });
  if (known) { known[1] = g.scored; known[2] = g.allowed; }
  /* a game stands in as many records as it was predicted: it counts once */
  if (list.some(function (x) { return String(x[3]) === String(g.gid) || Number(x[0]) === Number(g.ts); })) return;
  list.push([g.ts, g.scored, g.allowed, g.gid]);
  list.sort(function (a, b) { return (Number(b[0]) || 0) - (Number(a[0]) || 0); });
  if (list.length > SB_REPAIR_SHARD_KEEP) list.length = SB_REPAIR_SHARD_KEEP;
}
__name(sbRepShardAddGame, "sbRepShardAddGame");
function sbRepAddBatchGames(shard, batch) {
  if (!shard || !batch || !batch.league) return null;
  const lg = sbRepNormLg(batch.league);
  const ts = Number(batch.eventDateMs);
  if (!Number.isFinite(ts)) return lg;
  const keyA = sbRepTeamKey(batch.league, batch.teamAId, batch.teamAName);
  const keyB = sbRepTeamKey(batch.league, batch.teamBId, batch.teamBName);
  if (!keyA || !keyB || keyA === keyB) return lg;
  let actA = NaN, actB = NaN, total = NaN;
  const mkts = Array.isArray(batch.markets) ? batch.markets : [];
  for (const m of mkts) {
    const mk = String(m && m.marketKey || "").toLowerCase();
    if (!m || m.actualValue == null || typeof m.actualValue === "boolean" || String(m.actualValue).trim() === "") continue;
    const v = Number(m.actualValue);
    if (!Number.isFinite(v)) continue;
    if (mk === "team_a") actA = v;
    else if (mk === "team_b") actB = v;
    else if (mk === "ft") total = v;
  }
  if (!Number.isFinite(actA) && Number.isFinite(actB) && Number.isFinite(total)) actA = total - actB;
  if (!Number.isFinite(actB) && Number.isFinite(actA) && Number.isFinite(total)) actB = total - actA;
  if (!Number.isFinite(actA) || !Number.isFinite(actB)) return lg;
  if (![actA, actB].every((v) => Number.isInteger(v) && v >= 0 && v <= 300) || Number.isFinite(total) && total !== actA + actB) return lg;
  const gid = lg + "|" + String(batch.eventId || batch.eventKey || (keyA + "|" + keyB + "|" + ts));
  let s = shard[lg];
  if (!s || typeof s !== "object" || !s.t || typeof s.t !== "object") shard[lg] = s = { t: {} };
  sbRepShardAddGame(s.t, keyA, { ts: ts, scored: actA, allowed: actB, gid: gid });
  sbRepShardAddGame(s.t, keyB, { ts: ts, scored: actB, allowed: actA, gid: gid });
  return lg;
}
__name(sbRepAddBatchGames, "sbRepAddBatchGames");
function sbRepRecomputeForm(teams, teamKey, asOfMs, excludeEventId, n) {
  const games = [];
  const list = teams ? teams[teamKey] : null;
  if (!Array.isArray(list)) return { games: games, n: 0 };
  const cutoff = Number(asOfMs) - SB_REPAIR_CUTOFF_MS;
  for (let i = 0; i < list.length && games.length < n; i++) {
    const g = list[i];
    if (!Array.isArray(g)) continue;
    const ts = Number(g[0]);
    if (!Number.isFinite(ts) || ts >= cutoff) continue;
    if (excludeEventId && String(g[3]) === String(excludeEventId)) continue;
    games.push({ ts: ts, scored: Number(g[1]), allowed: Number(g[2]) });
  }
  return { games: games, n: games.length };
}
__name(sbRepRecomputeForm, "sbRepRecomputeForm");
function sbRepDelta(stored, recomputed) {
  const a = (Array.isArray(stored) ? stored : []).filter(function (v) { return v != null && v !== "" && typeof v !== "boolean"; }).map(Number).filter(Number.isFinite), k = Math.min(5, a.length, recomputed.length);
  if (k < 3) return null;
  const mean = function (v) { return v.slice(0, k).reduce(function (s, x) { return s + x; }, 0) / k; };
  return Math.abs(mean(a) - mean(recomputed));
}
__name(sbRepDelta, "sbRepDelta");
function sbRepRepairBatch(batch, shard) {
  let dirty = false, repaired = 0, mismatches = 0, insufficient = 0, skipped = 0;
  const lg = sbRepNormLg(batch.league);
  const shardLg = shard && typeof shard === "object" ? shard[lg] : null;
  const teams = shardLg && typeof shardLg === "object" && shardLg.t && typeof shardLg.t === "object" ? shardLg.t : null;
  const mkts = Array.isArray(batch.markets) ? batch.markets : [];
  for (const m of mkts) {
    try {
      if (!m || typeof m !== "object") continue;
      if (m.repairedInputs && Number(m.repairedInputs.version) >= SB_REPAIR_VERSION) continue;
      const mk = String(m.marketKey || "").toLowerCase();
      if (!SB_REPAIR_MARKETS.includes(mk)) { skipped++; continue; }
      const capturedAtMs = Number(batch.capturedAtMs), eventDateMs = Number(batch.eventDateMs);
      if (!Number.isFinite(capturedAtMs) || !Number.isFinite(eventDateMs) || capturedAtMs >= eventDateMs) { skipped++; continue; }
      const excludeEventId = lg + "|" + String(batch.eventId || batch.eventKey || "");
      const keyA = sbRepTeamKey(batch.league, batch.teamAId, batch.teamAName);
      const keyB = sbRepTeamKey(batch.league, batch.teamBId, batch.teamBName);
      if (!keyA || !keyB || keyA === keyB) { skipped++; continue; }
      if (!teams) { skipped++; continue; }
      const fA = sbRepRecomputeForm(teams, keyA, capturedAtMs, excludeEventId, SB_REPAIR_WINDOW);
      const fB = sbRepRecomputeForm(teams, keyB, capturedAtMs, excludeEventId, SB_REPAIR_WINDOW);
      if (fA.n < SB_REPAIR_MIN_GAMES || fB.n < SB_REPAIR_MIN_GAMES) { insufficient++; continue; }
      /* the scores the prediction was made with, team by team, as the page's own repair compares them */
      const kept = batch.omegaCtx && batch.omegaCtx.series && batch.omegaCtx.series[mk] || null;
      const dA = kept ? sbRepDelta(kept.aS, fA.games.map(function (g) { return g.scored; })) : null;
      const dB = kept ? sbRepDelta(kept.bS, fB.games.map(function (g) { return g.scored; })) : null;
      const delta = dA == null && dB == null ? null : Math.max(dA || 0, dB || 0);
      const status = delta == null ? "NO_STORED_SERIES" : delta <= SB_REPAIR_TOLERANCE_PTS ? "OK" : "MISMATCH_CORRECTED";
      repaired++;
      if (status === "MISMATCH_CORRECTED") mismatches++;
      m.repairedInputs = {
        version: SB_REPAIR_VERSION,
        at: new Date().toISOString(),
        asOfMs: capturedAtMs,
        window: SB_REPAIR_WINDOW,
        teamA: { key: keyA, scored: fA.games.map(function (g) { return g.scored; }), allowed: fA.games.map(function (g) { return g.allowed; }) },
        teamB: { key: keyB, scored: fB.games.map(function (g) { return g.scored; }), allowed: fB.games.map(function (g) { return g.allowed; }) },
        complete: fA.n >= SB_REPAIR_WINDOW && fB.n >= SB_REPAIR_WINDOW,
        storedComparison: delta == null ? null : { path: "omegaCtx.series." + mk, delta: +delta.toFixed(2) },
        status: status,
        source: "worker_game_index"
      };
      dirty = true;
    } catch (_e) { skipped++; }
  }
  return { dirty: dirty, repaired: repaired, mismatches: mismatches, insufficient: insufficient, skipped: skipped };
}
__name(sbRepRepairBatch, "sbRepRepairBatch");
async function sbRepListIds(bucket, prefix) {
  const ids = [];
  /* when each one was written last */
  ids.up = new Map();
  let cursor;
  for (let page = 0; ; page++) {
    if (page >= 200) throw new Error("the list of records is longer than can be read"); /* a part of it is never taken for the whole */
    const cur = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of cur && cur.objects || []) {
      const k = String(o.key || "");
      if (!k.startsWith(prefix)) continue;
      const id = k.slice(prefix.length);
      if (id && LEARN_BATCH_ID_RE.test(id)) { if (!ids.up.has(id)) ids.push(id); ids.up.set(id, Math.max(ids.up.get(id) || 0, Date.parse(o.uploaded) || Number(o.uploaded) || 0)); }
    }
    if (!cur || !cur.truncated) break;
    if (!cur.cursor || cur.cursor === cursor) throw new Error("the list of records is longer than can be read");
    cursor = cur.cursor;
  }
  return ids;
}
__name(sbRepListIds, "sbRepListIds");
/* LOCKED INPUT sbGateStub: owner order, do not change. */
function sbGateStub(env) {
  if (!env || !env.SB_GATE) return null;
  return env.SB_GATE.get(env.SB_GATE.idFromName(SB_GATE_NAME));
}
/* END LOCKED INPUT */
__name(sbGateStub, "sbGateStub");

/* LOCKED INPUT sbGateCall: owner order, do not change. */
async function sbGateCall(env, payload) {
  const stub = sbGateStub(env);
  if (!stub) throw new Error("SB_GATE binding unavailable");
  /* the gate only keeps the book of turns and answers at once: one that is silent for 15 seconds hangs */
  let timer = 0, r, j, gone = false;
  const late = new Promise(function (_ok, no) { timer = setTimeout(function () { gone = true; no(new Error("SB_GATE gate_timeout")); }, 15000); });
  try {
    const ask = function (o) { return stub.fetch("https://sb-gate.internal/op", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(o) }); }, answer = ask(payload);
    /* a turn that comes after nobody waits any more is given back at once */
    if (payload && payload.op === "lease") Promise.resolve(answer).then(async function (rr) { if (!gone) return; const jj = await rr.json(); if (jj && jj.status === "granted") await ask({ op: "report", key: payload.key, kind: payload.kind }); }).catch(function () {});
    r = await Promise.race([answer, late]);
    try { j = await Promise.race([r.json(), late]); } catch (e) { throw /gate_timeout/.test(String(e && e.message)) ? e : new Error("SB_GATE returned invalid JSON: " + String(e && e.message || e)); }
  } finally { clearTimeout(timer); }
  if (!r.ok) throw new Error("SB_GATE HTTP " + r.status + (j && j.error ? ": " + j.error : ""));
  if (!j || typeof j !== "object") throw new Error("SB_GATE returned an invalid response");
  if (j.error) throw new Error("SB_GATE " + String(j.error));
  return j;
}
/* END LOCKED INPUT */
__name(sbGateCall, "sbGateCall");


/* LOCKED INPUT sbGateFetch: owner order, do not change. */
async function sbGateFetch(env, key, upstream, timeoutMs, kind, headers, maxWaitMs, init, requestTrace) {
  const ms = Math.max(1000, Number(timeoutMs) || SB_UP_TIMEOUT_MS);
  const hdrs = headers || BB_SPORTY_HEADERS;
  const k = String(kind || "");
  const gkey = String(key || (String(kind || "sb") + ":" + upstream));
  const gateCallStartedAt = Date.now();
  const gateWaitBudgetMs = Math.max(1000, Number(maxWaitMs) || SB_USER_MAX_WAIT_MS);
  const gateDeadline = gateCallStartedAt + gateWaitBudgetMs;
  let lease;
  try {
    lease = await sbGateCall(env, { op: "lease", key: gkey, kind: k, maxWaitMs: gateWaitBudgetMs });
    while (lease && lease.status === "busy" && Date.now() < gateDeadline) {
      const retryMs = Math.max(1000, Math.min(2000, Number(lease.retryAfterMs || lease.waitMs) || 1500));
      await sbSleep(Math.min(retryMs, Math.max(0, gateDeadline - Date.now())));
      const remainingBudgetMs = Math.max(0, gateDeadline - Date.now());
      if (remainingBudgetMs <= 0) break;
      lease = await sbGateCall(env, { op: "lease", key: gkey, kind: k, maxWaitMs: remainingBudgetMs });
    }
  } catch (e) {
    return { res: null, text: "", contentType: null, status: 0, retries: 0, error: "gate_unavailable: " + String(e && e.message || e), timedOut: false, gate: "unavailable", gateStatus: "unavailable", gateError: String(e && e.message || e), gateWaitMs: Date.now() - gateCallStartedAt, upstreamRequestStartEpochMs: null, upstreamResponseEndEpochMs: null, upstreamDurationMs: null, upstreamAttempts: 0, upstreamAttemptDetails: [] };
  }
  if (!lease || lease.status !== "granted") {
    if (!lease || (lease.status !== "cooldown" && lease.status !== "busy")) {
      return { res: null, text: "", contentType: null, status: 0, retries: 0, error: "gate_unavailable: invalid_lease_response", timedOut: false, gate: "unavailable", gateStatus: "unavailable", gateError: "invalid_lease_response", gateWaitMs: Date.now() - gateCallStartedAt, upstreamRequestStartEpochMs: null, upstreamResponseEndEpochMs: null, upstreamDurationMs: null, upstreamAttempts: 0, upstreamAttemptDetails: [] };
    }
    const gate = lease.status === "cooldown" ? "cooldown" : "busy";
    const retryAfterSec = gate === "cooldown" ? Math.max(1, Number(lease.retryAfter) || 1) : Math.max(1, Math.ceil((Number(lease.retryAfterMs || lease.waitMs) || 1000) / 1000));
    const gateSource = "worker_gate_" + gate;
    return {
      res: { ok: false, status: 429, headers: { get: function (n) { return String(n).toLowerCase() === "retry-after" ? String(retryAfterSec) : null; } } },
      text: JSON.stringify({ error: "rate_limited", reason: gate, source: gateSource }),
      contentType: "application/json", status: 429, retries: 0, error: null, timedOut: false,
      gate: gate, gateStatus: gate, source: gateSource, gateWaitMs: Date.now() - gateCallStartedAt, gateError: null,
      upstreamRequestStartEpochMs: null, upstreamResponseEndEpochMs: null, upstreamDurationMs: null, upstreamAttempts: 0, upstreamAttemptDetails: [], retryAfterSec: retryAfterSec
    };
  }
  const reservedWaitMs = Math.max(0, Number(lease.waitMs) || 0);
  if (reservedWaitMs > 0) await sbSleep(reservedWaitMs);
  let out;
  try {
    out = await sbFetchWithBackoff(upstream, hdrs, ms, 0, init || {});
  } catch (e) {
    const m = String(e && e.message || e);
    out = { res: null, text: "", contentType: null, status: 0, retries: 0, error: m, timedOut: /abort|timeout/i.test(m), upstreamRequestStartEpochMs: null, upstreamResponseEndEpochMs: Date.now(), upstreamDurationMs: null, upstreamAttempts: 0, upstreamAttemptDetails: [] };
  }
  const cls = sbClassifyUpstream(out.status, out.text);
  const retryAfterMs = cls.rateLimited ? (sbParseRetryAfter(out.res && out.res.headers ? out.res.headers.get("retry-after") : null) || sbRetryAfterSecs(out) * 1000) : 0;
  let report = null, reportError = null;
  try {
    report = await sbGateCall(env, { op: "report", key: gkey, kind: k, route: upstream, rateLimited: cls.rateLimited, retryAfterMs: retryAfterMs, httpStatus: out.status, appCode: cls.appCode, upstreamRequestStartEpochMs: out.upstreamRequestStartEpochMs, upstreamResponseEndEpochMs: out.upstreamResponseEndEpochMs, upstreamDurationMs: out.upstreamDurationMs, requestId: requestTrace && requestTrace.requestId || null, requestTrace: requestTrace || null, upstreamBodySnippet: cls.rateLimited ? String(out.text || "").slice(0, 400) : null });
  } catch (e) {
    reportError = String(e && e.message || e);
  }
  const gateWaitMs = Math.max(0, Number(out.upstreamRequestStartEpochMs || Date.now()) - gateCallStartedAt);
  return Object.assign({}, out, {
    gate: "granted", gateStatus: reportError ? "report_failed" : "released", gateWaitMs: gateWaitMs,
    gateLeaseAtEpochMs: gateCallStartedAt, gateGrantedAtEpochMs: Number(lease.activeSince) || gateCallStartedAt,
    gateError: reportError, retryAfterSec: cls.rateLimited ? (Number(report && report.retryAfter) || Math.ceil(retryAfterMs / 1000)) : null,
    source: "sportybet", upstreamHttpStatus: out.status, appCode: cls.appCode, upstreamAppCode: cls.appCode,
    previousUpstreamRequestStartEpochMs: report && report.previousUpstreamRequestStartEpochMs,
    previousUpstreamResponseEndEpochMs: report && report.previousUpstreamResponseEndEpochMs,
    previousUpstreamRoute: report && report.previousUpstreamRoute,
    sincePreviousStartMs: report && report.sincePreviousStartMs,
    sincePreviousResponseEndMs: report && report.sincePreviousResponseEndMs,
    upstreamAttempts: Array.isArray(out.upstreamAttemptDetails) ? out.upstreamAttemptDetails.length : 0,
    requestTrace: requestTrace || null,
    upstreamBodySnippet: cls.rateLimited ? String(out.text || "").slice(0, 400) : null
  });
}
/* END LOCKED INPUT */
