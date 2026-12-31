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
