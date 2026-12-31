/* PART of new-worker.js. */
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
