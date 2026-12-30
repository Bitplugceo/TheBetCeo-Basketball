/* PART of index.html. */
const BB_ARCHIVE_SCHEMA_PICK = "bb-archive-pick-v1";
const BB_ARCHIVE_SCHEMA_TRACKER = "bb-archive-tracker-v1";
const BB_ARCHIVE_SCHEMA_LEDGER = "bb-archive-ledger-v1";
const BB_ARCHIVE_QUEUE_KEY = "BB_ARCHIVE_QUEUE_V1";
const BB_ARCHIVE_TRACKER_FP_KEY = "BB_ARCHIVE_TRACKER_FP_V1";
const BB_ARCHIVE_MAX_QUEUE = 400;
const BB_ARCHIVE_MAX_OVERFLOW = 800;
const BB_ARCHIVE_FLUSH_CHUNK = 100;
const BB_ARCHIVE_SCHEMA_CONFIGS = "bb-archive-configs-v1";
const BB_ARCHIVE_CONFIGS_FP_KEY = "BB_ARCHIVE_CONFIGS_FP_V1";
const BB_ARCHIVE_MAX_BODY_BYTES = 20 * 1024 * 1024;
const BB_ARCHIVE_GZIP_MIN = 60000;
let BB_ARCHIVE_RETRY_MS = 1500;
let g_bbArchiveFlushInFlight = false;
let g_bbArchiveTrackerTimer = null;
let g_bbArchiveLedgerInFlight = false;
const BB_ARCHIVE_LEDGER_PART_BYTES = 3 * 1024 * 1024;
const BB_ARCHIVE_LEDGER_MAX_PARTS = 500;
const BB_ARCHIVE_FLUSH_CONCURRENCY = 4;
const BB_ARCHIVE_BACKLOG_LOW = 150;
const BB_ARCHIVE_BACKLOG_STEP = 100;
const BB_ARCHIVE_ALERT_EVERY_MS = 30 * 60 * 1000;
const g_bbArchiveAlertAt = {};
function bbArchiveAlertThrottled(code, message) {
  const now = Date.now();
  const last = g_bbArchiveAlertAt[code];
  if (last && now - last.at < BB_ARCHIVE_ALERT_EVERY_MS) { last.suppressed = (last.suppressed || 0) + 1; return false; }
  const extra = last && last.suppressed ? " (+" + last.suppressed + " similar in the last 30 min)" : "";
  g_bbArchiveAlertAt[code] = { at: now, suppressed: 0 };
  try { if (typeof triggerGlobalEngineAlert === "function") triggerGlobalEngineAlert(message + extra); } catch (_eA) {}
  return true;
}
function bbArchivePermanentFailure(r) {
  const st = Number(r && r.status);
    if (/^readback_/.test(String(r && r.reason || ""))) return false;
  if (Number.isFinite(st) && st >= 400 && st < 500 && st !== 401 && st !== 403 && st !== 408 && st !== 429) return true;
  return /^(bad_envelope|bad_json|bad_kind|body_too_large|record_key_required|checksum_mismatch)$/.test(String(r && r.reason || ""));
}
const BB_ARCHIVE_RECORD_KINDS = [ "pick", "config", "fixture", "score", "odds", "settlement", "experiment", "backtest", "champion", "approval", "rollback", "probe" ];
const BB_ARCHIVE_KEY_RE = /^[A-Za-z0-9._:|-]{1,160}$/;
function bbArchiveUser() {
  try {
    const u = typeof getTrackerUserKey === "function" ? String(getTrackerUserKey() || "") : "";
    return /^[a-zA-Z0-9_-]{8,120}$/.test(u) ? u : "";
  } catch (_e) {
    return "";
  }
}
function bbArchiveUrl(sub) {
  let base = "";
  try {
    base = String(typeof BB_WORKER_BASE_URL !== "undefined" && BB_WORKER_BASE_URL || "");
  } catch (_e) {}
  return base.replace(/\/+$/, "") + "/hist-sync/v1/" + sub;
}
function bbArchiveLog(msg, detail) {
  try {
    if (typeof engineDebug === "function") engineDebug("[archive] " + msg, detail || null);
  } catch (_e) {}
}
function bbArchiveCanonical(value) {
  if (value === undefined) return "null";
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(bbArchiveCanonical).join(",") + "]";
  if (typeof value.toJSON === "function") return bbArchiveCanonical(value.toJSON());
  const keys = Object.keys(value).filter(k => value[k] !== undefined && typeof value[k] !== "function").sort();
  return "{" + keys.map(k => JSON.stringify(k) + ":" + bbArchiveCanonical(value[k])).join(",") + "}";
}
/* the fingerprint only tells whether something changed: here a number that can not be written is no empty field */
function bbArchiveFingerprint(value) {
  const mark = v => v === undefined ? "~none" : typeof v === "number" && !Number.isFinite(v) ? "~" + v : Array.isArray(v) ? v.map(mark) : v && typeof v === "object" && typeof v.toJSON !== "function" ? Object.fromEntries(Object.entries(v).map(e => [ e[0], mark(e[1]) ])) : v;
  return bbArchiveChecksum(mark(value));
}
async function bbArchiveChecksum(value) {
  const text = bbArchiveCanonical(value);
  try {
    if (typeof crypto !== "undefined" && crypto.subtle && typeof crypto.subtle.digest === "function" && typeof TextEncoder !== "undefined") {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
      let hex = "";
      new Uint8Array(buf).forEach(b => {
        hex += b.toString(16).padStart(2, "0");
      });
      return "sha256-" + hex;
    }
  } catch (_e) {}
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = (h * 33 + text.charCodeAt(i)) >>> 0;
  return "djb2-" + h.toString(16).padStart(8, "0");
}
async function bbArchiveMaybeGzip(text) {
  if (text.length < BB_ARCHIVE_GZIP_MIN) return { body: text, encoding: "" };
  try {
    if (typeof CompressionStream === "function" && typeof Blob === "function") {
      const stream = new Blob([ text ]).stream().pipeThrough(new CompressionStream("gzip"));
      const buf = await new Response(stream).arrayBuffer();
      return { body: buf, encoding: "gzip" };
    }
  } catch (_e) {}
  return { body: text, encoding: "" };
}
async function bbArchiveFetch(url, init, timeoutMs) {
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  let to = null;
  if (ctl) {
    to = setTimeout(() => ctl.abort(), timeoutMs || 20000);
    init.signal = ctl.signal;
  }
  try {
    return await fetch(url, init);
  } finally {
    if (to) clearTimeout(to);
  }
}
function bbArchiveHexOf(checksum) {
  const m = /^sha256-([0-9a-f]{64})$/.exec(String(checksum || ""));
  return m ? m[1] : null;
}
let g_bbArchiveGzipBlocked = false;
async function bbArchivePush(kind, bodyObj) {
  const user = bbArchiveUser();
  if (!user) return { ok: false, reason: "no_user" };
  const payloadText = bbArchiveCanonical(bodyObj);
  if (payloadText.length > BB_ARCHIVE_MAX_BODY_BYTES) return { ok: false, reason: "body_too_large", bytes: payloadText.length };
  const checksum = await bbArchiveChecksum(bodyObj);
  const needsSha = kind === "ledger-chunk" || String(kind).indexOf("records/") === 0;
  const hex = bbArchiveHexOf(checksum);
  if (needsSha && !hex) return { ok: false, reason: "sha256_unavailable" };
  let gz = g_bbArchiveGzipBlocked ? { body: payloadText, encoding: "" } : await bbArchiveMaybeGzip(payloadText);
  const headers = { "X-Engine-User": user, "Content-Type": "text/plain" };
  if (gz.encoding) headers["Content-Encoding"] = "gzip";
  if (needsSha) headers["X-Content-SHA256"] = hex;
  let res = null, data = null, lastErr = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    const sz = typeof gz.body === "string" ? gz.body.length : gz.body && gz.body.byteLength || 0;
    const tmo = Math.min(120000, 20000 + Math.ceil(sz / 25600) * 1000);
    try {
      res = await bbArchiveFetch(bbArchiveUrl(kind), { method: "POST", headers: headers, body: gz.body }, tmo);
      data = await res.json().catch(() => null);
    } catch (e) {
      lastErr = String(e && e.message || e);
      res = null;
      data = null;
      if (gz.encoding && e && e.name === "TypeError") {
        g_bbArchiveGzipBlocked = true;
        gz = { body: payloadText, encoding: "" };
        delete headers["Content-Encoding"];
      }
    }
    if (res && res.ok && data && data.ok === true) {
      return { ok: true, kind, savedAt: data && data.savedAt || null, bytes: data && data.bytes || null, checksum,
        recordId: data && data.recordId || null, created: data && typeof data.created === "boolean" ? data.created : null,
        r2: data && data.r2 || null, chunkCompleted: data && data.chunkCompleted === true };
    }
    const err = data && data.error ? String(data.error) : res && res.ok ? "invalid_success_payload" : "";
    const transient = !!res && (res.status === 502 || res.status === 503 || res.status === 504 || res.status === 429) && err.indexOf("maintenance_") !== 0;
    if (res && !transient) return { ok: false, reason: err || "http_" + res.status, status: res.status };
    lastErr = err || lastErr;
    if (attempt < 2) await new Promise(r => setTimeout(r, BB_ARCHIVE_RETRY_MS * (attempt + 1)));
  }
  return { ok: false, reason: lastErr || "transient_exhausted" };
}
async function bbArchivePull(sub) {
  const user = bbArchiveUser();
  if (!user) return { ok: false, reason: "no_user" };
  if (sub === "status") {
    const _memo = window.__bbArchivePullMemo && window.__bbArchivePullMemo["status|" + user];
    if (_memo && Date.now() - _memo.at < 60000) return _memo.val;
  }
  const parts = String(sub || "").split("/");
  const recordRead = parts[0] === "records";
  const exactRecordRead = recordRead && parts.length === 3;
  const expectedKind = exactRecordRead ? parts[1] : null;
  const expectedRecordId = exactRecordRead ? parts[2] : null;
  let lastError = "", lastDiagnostic = null, lastStatus = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const requestUrl = bbArchiveUrl(sub) + (String(bbArchiveUrl(sub)).indexOf("?") >= 0 ? "&" : "?") + "_bbRead=" + Date.now() + "-" + attempt;
      const res = await bbArchiveFetch(requestUrl, { method: "GET", cache: "no-store", headers: { "X-Engine-User": user, "Cache-Control": "no-cache" } }, 20000);
      lastStatus = res.status;
      const responseText = await res.text();
      let data = null, parseFailed = false;
      try { data = responseText ? JSON.parse(responseText) : null; } catch (_parseError) { parseFailed = true; }
      const responseKeys = data && typeof data === "object" ? Object.keys(data).slice(0, 12) : [];
      lastDiagnostic = { contentType: res.headers.get("content-type") || "", bytes: responseText.length, keys: responseKeys };
      const validRecord = !exactRecordRead || !!(data && data.recordId === expectedRecordId && data.kind === expectedKind && data.body && typeof data.body === "object" && !Array.isArray(data.body));
      if (res.ok && data && data.ok === true && validRecord) {
        const _out = { ok: true, body: data.body || null, savedAt: data.savedAt || null, status: data.status || null,
          r2: data.r2 || null, recordId: data.recordId || null, sha256: data.sha256 || null, items: data.items || null,
          pointer: data.chunked === true ? { runId: data.runId || null, total: data.total, fingerprint: data.fingerprint || null, parts: data.parts || null } : null };
        if (sub === "status") (window.__bbArchivePullMemo = window.__bbArchivePullMemo || {})["status|" + user] = { at: Date.now(), val: _out };
        return _out;
      }
      if (res.ok && recordRead) {
        lastError = parseFailed ? "invalid_json_http_200" : !data ? "empty_payload_http_200" : data.ok !== true ? String(data.error || "unexpected_payload_http_200") : "incomplete_record_http_200";
        if (exactRecordRead) lastDiagnostic = Object.assign({}, lastDiagnostic, { recordIdMatch: !!(data && data.recordId === expectedRecordId), kindMatch: !!(data && data.kind === expectedKind), bodyPresent: !!(data && data.body && typeof data.body === "object") });
      } else {
        lastError = data && data.error ? String(data.error) : parseFailed ? "invalid_json_http_" + res.status : "http_" + res.status;
      }
      const retryable = recordRead && res.ok || res.status === 429 || res.status >= 500 || (recordRead && res.status === 404);
      if (!retryable || attempt === 3) return { ok: false, reason: lastError, status: res.status, retryable: retryable, diagnostic: lastDiagnostic };
    } catch (e) {
      lastError = String(e && e.message || e);
      lastDiagnostic = { exception: String(e && e.name || "Error") };
      if (attempt === 3) return { ok: false, reason: lastError, status: lastStatus, retryable: true, diagnostic: lastDiagnostic };
    }
    await new Promise(function (resolve) { setTimeout(resolve, 300 * Math.pow(2, attempt)); });
  }
  return { ok: false, reason: lastError || "transient_read_failed", status: lastStatus, retryable: true, diagnostic: lastDiagnostic };
}
async function bbArchiveWriteRecord(kind, recordKey, payload, meta) {
  meta = meta || {};
  if (BB_ARCHIVE_RECORD_KINDS.indexOf(kind) === -1) return { ok: false, reason: "bad_kind" };
  if (!meta.source) return { ok: false, reason: "provenance_required" };
  let key = String(recordKey == null ? "" : recordKey);
  if (!BB_ARCHIVE_KEY_RE.test(key)) {
    if (!key) return { ok: false, reason: "record_key_required" };
    const hx = bbArchiveHexOf(await bbArchiveChecksum({ recordKey: key }));
    if (!hx) return { ok: false, reason: "sha256_unavailable" };
    key = "k-" + hx;
  }
  const env = {
    schema: "bb-archive-" + kind + "-v1", kind: kind, recordKey: key, supersedes: meta.supersedes || null,
    provenance: { source: String(meta.source), retrievedAt: meta.retrievedAt || new Date().toISOString() },
    competitionId: meta.competitionId == null ? null : String(meta.competitionId),
    seasonId: meta.seasonId == null ? null : String(meta.seasonId),
    fixtureId: meta.fixtureId == null ? null : String(meta.fixtureId),
    payload: payload
  };
  return bbArchivePush("records/" + kind, env);
}
const _bbArchiveScore = v => { const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN; return Number.isFinite(n) && n >= 0 ? Math.round(n) : null; };
const _bbArchiveFin = v => typeof v === "number" && Number.isFinite(v) ? Math.round(v) : null;
function bbArchiveRowIdentity(r) {
  if (!r || typeof r !== "object") return null;
  const id = r.eventId == null ? "" : String(r.eventId);
  if (!id) return null;
  return {
    eventId: id,
    date: r.date || null,
    competitionId: r.competitionId == null ? null : String(r.competitionId),
    seasonId: r.seasonId == null ? null : String(r.seasonId),
    isHome: r.isHome === true ? true : r.isHome === false ? false : null,
    myFT: _bbArchiveScore(r.myFT),
    oppFT: _bbArchiveScore(r.oppFT)
  };
}
function bbArchiveCaptureWindowIdentities(pickMeta) {
  const out = { capturedAtMs: Date.now(), A: null, B: null, h2h: null, forEvent: null, sideTeamIds: null, contextMatchesPick: null };
  try {
    if (pickMeta && typeof pickMeta === "object") {
      out.forEvent = pickMeta.eventId == null ? null : String(pickMeta.eventId);
      const st = typeof selectedTeamIds !== "undefined" && selectedTeamIds ? selectedTeamIds : null;
      const sa = st && st.A != null && String(st.A) !== "" ? String(st.A) : null;
      const sb = st && st.B != null && String(st.B) !== "" ? String(st.B) : null;
      out.sideTeamIds = { A: sa, B: sb };
      const ph = pickMeta.homeId != null && String(pickMeta.homeId) !== "" ? String(pickMeta.homeId) : null;
      const pa = pickMeta.awayId != null && String(pickMeta.awayId) !== "" ? String(pickMeta.awayId) : null;
      if (sa && sb && ph && pa) out.contextMatchesPick = (sa === ph && sb === pa) || (sa === pa && sb === ph);
    }
  } catch (_eId) {}
  try {
    const root = typeof AppState !== "undefined" && AppState.context && AppState.context.data ? AppState.context.data : null;
    [ "A", "B" ].forEach(side => {
      const ov = root && root[side] && root[side].overall;
      if (!ov) return;
      out[side] = {
        eventIds: Array.isArray(ov.eventIds5) ? ov.eventIds5.slice(0, 20).map(v => v == null ? null : String(v)) : [],
        overall: Array.isArray(ov.overallGameRows5) ? ov.overallGameRows5.slice(0, 20).map(bbArchiveRowIdentity).filter(Boolean) : [],
        venueHome: Array.isArray(ov.homeGameRows5) ? ov.homeGameRows5.slice(0, 20).map(bbArchiveRowIdentity).filter(Boolean) : [],
        venueAway: Array.isArray(ov.awayGameRows5) ? ov.awayGameRows5.slice(0, 20).map(bbArchiveRowIdentity).filter(Boolean) : []
      };
    });
  } catch (_e) {}
  try {
    const gate = Array.isArray(window.__h2hGateRows) ? window.__h2hGateRows : [];
    out.h2h = {
      n: Number(window.__bbAutoH2H && window.__bbAutoH2H.n || gate.length),
      sameCompetitionCount: Number(window.__bbAutoH2H && window.__bbAutoH2H.sameCompetitionCount || 0),
      games: gate.slice(0, 20).map(e => ({
        eventId: String(e && (e.eventId || e.id) || ""),
        ts: e && e.ts || null,
        aFT: e ? _bbArchiveScore(e.aFT) : null,
        bFT: e ? _bbArchiveScore(e.bFT) : null
      })).filter(g => g.eventId)
    };
  } catch (_e2) {}
  return out;
}
function bbArchiveBuildPickRecord(p) {
  if (!p || typeof p !== "object") return null;
  const sig = String(p.signature || p.pickId || "");
  if (!sig) return null;
  return {
    schema: BB_ARCHIVE_SCHEMA_PICK,
    signature: sig,
    pickId: p.pickId || null,
    archivedAt: new Date().toISOString(),
    event: {
      eventId: p.eventId || null,
      eventDate: p.eventDate || null,
      league: p.league || null,
      competitionId: p.competitionId == null ? null : String(p.competitionId),
      tournamentId: p.tournamentId == null ? null : String(p.tournamentId)
    },
    market: {
      marketKey: p.marketKey || null,
      line: p.line == null ? null : p.line,
      pick: p.originalPredictionText || p.predictionText || p.pick || null,
      side: p.side || null,
      edgePct: bbStrictFinite(p.edgePct) ? Number(p.edgePct) : null,
      resultStatus: p.resultStatus || "pending"
    },
    config: {
      configFingerprint: p.configFingerprint || p.snapshot && p.snapshot.configFingerprint || null,
      dataSnapshotId: p.dataSnapshotId || p.snapshot && p.snapshot.dataSnapshotId || null,
      capturedAt: p.snapshot && p.snapshot.capturedAt || null,
      resolved: p.resolvedConfig || null
    },
    snapshot: p.snapshot || null,
    windowIdentities: p.windowIdentities || null,
    reproducible: !!(p.windowIdentities && p.resolvedConfig && p.windowIdentities.contextMatchesPick === true)
  };
}
