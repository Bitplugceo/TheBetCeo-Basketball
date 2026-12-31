/* PART of new-worker.js. */
/* LOCKED INPUT: every part of this file between a LOCKED INPUT note and its END note is locked.
   Owner order (21 Dec 2026): this code fetches or reads stats, fixtures or market lines. No AI model or developer may
   change, rename, refactor or "fix" it unless the owner asks for that change in their own words.
   tests/locked-inputs.test.mjs fails, and the worker is not deployed, when it is changed. */
import * as BBS from "./worker/bb-snapshot.js";
import * as BOOKS from "./worker/books.js";
import { bookNote } from "./worker/book-log.js";
import * as LINES from "./worker/book-lines.js";
import { MORE } from "./worker/books-sport.js";
import { lhTick, lhBooks } from "./worker/bb-line-history.js";
import { usageRoute as bbUsageRoute } from "./worker/usage.js";
import BBCompact from "./shared/bb-compact.js";
import BBTeams from "./shared/bb-teams.js";
/* LOCKED INPUT bbFetch: owner order, do not change. */
function bbFetch(env, u, o) { return (env && env.BB_ENGINE) ? env.BB_ENGINE.fetch(u, o) : fetch(u, o); }
/* END LOCKED INPUT */
var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

var LIVE_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, X-Engine-User, X-Engine-Proxy-Token",
  "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing",
  "Access-Control-Max-Age": "86400"
};
var LIVE_NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
  "Pragma": "no-cache",
  "Expires": "0"
};
function liveJson(obj, status, extra) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign(
      { "Content-Type": "application/json; charset=utf-8" },
      LIVE_CORS,
      LIVE_NO_STORE,
      extra || {}
    )
  });
}
__name(liveJson, "liveJson");

var SB_GATE_NAME = "sportybet-provider";
var SB_GATE_DEFAULT_COOLDOWN_MS = 60000;
var SB_GATE_MAX_COOLDOWN_MS = 900000;
var SB_GATE_LIST_DEEP_CONSEC = 5;
var SB_GATE_LIST_MAX_COOLDOWN_MS = 14400000;
var SB_EVENT_PENALTY_CONSEC = 3;
var SB_EVENT_PENALTY_MS = 21600000;
var SB_GATE_GAP_DEFAULT_MS = 10000;
var SB_EVENT_GAP_MS = 60000;
var SB_GATE_LEASE_TTL_MS = 60000;
var SB_USER_MAX_WAIT_MS = 25000;
var SB_REPAIR_VERSION = 2;
var SB_REPAIR_LISTS = 2;
var SB_REPAIR_GAP_MS = 30000;
var SB_REPAIR_MIN_GAP_MS = 30000;
var SB_REPAIR_HEARTBEAT_MS = 300000;
var SB_REPAIR_RESCAN_MS = 1800000;
var SB_REPAIR_CPU_BUDGET_MS = 8;
var SB_REPAIR_BYTES_PER_TICK = 786432;
var SB_REPAIR_HEAVY_BATCH_BYTES = 262144;
var SB_REPAIR_MAX_BATCHES_PER_TICK = 16;
var SB_REPAIR_SHARD_KEEP = 60;
var SB_REPAIR_WINDOW = 5;
var SB_REPAIR_MIN_GAMES = 5;
var SB_REPAIR_TOLERANCE_PTS = 1;
var SB_REPAIR_CUTOFF_MS = 2 * 3600000;
var SB_REPAIR_MARKETS = ["ft", "team_a", "team_b", "winner", "handicap"]; /* the game list holds full-game scores only */
var SB_REPAIR_USER_RE = /^[a-zA-Z0-9_-]{8,120}$/;
var SB_REPAIR_DEFAULT = { enabled: false, userKey: null, gapMs: SB_REPAIR_GAP_MS };
var SB_SETTLE_VERSION = 1;
var SB_SETTLE_GAP_MS = 20000;
var SB_SETTLE_HEARTBEAT_MS = 300000;
var SB_SETTLE_MAX_EVENTS_PER_TICK = 3;
var SB_SETTLE_ATTEMPT_MAX = 8;
var SB_SETTLE_GRACE_MS = 7200000; // Design: 2h after tip-off, the same moment the app starts looking for a result
var SB_SETTLE_PAYLOAD_MAX_BYTES = 524288;
var SB_SETTLE_QUEUE_CAP = 600;
var SB_SETTLE_RESCAN_MS = 3600000;
var SB_ALARM_MIN_GAP_MS = 10000;
var SB_SETTLE_SCAN_MAX_BATCHES = 16;
var SB_SETTLE_SCAN_BYTES_PER_TICK = 786432;
var SB_SETTLE_SCAN_CPU_BUDGET_MS = 8;
var SB_SETTLE_ACK_MAX_IDS = 100;
var SB_SETTLE_DEAD_COOLDOWN_MS = 6 * 3600000;
/* Design: a pass reads only records written since the last pass plus the ones still open, so every finished game is
   reached within minutes; the first pass takes the newest records. The id lists stay under one storage value (128 KB). */
var SB_SETTLE_SCAN_MAX_IDS = 2000;
var SB_SETTLE_OPEN_MAX_IDS = 1500;
var SB_SETTLE_LEFT_MAX_IDS = 2500;
var SB_SETTLE_NOT_FINAL_WAIT_MS = 15 * 60000;
var SB_SETTLE_RETRY_BASE_MS = 5 * 60000;
var SB_SETTLE_RETRY_MAX_MS = 2 * 3600000;
var SB_SETTLE_USER_RE = SB_REPAIR_USER_RE;
var SB_SETTLE_DEFAULT = { enabled: false, userKey: null, gapMs: SB_SETTLE_GAP_MS };
var SB_SR_GISMO_BASE = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/";
var SB_ESPN_LEAGUE_SLUGS = {
  nba: "nba",
  wnba: "wnba",
  wnba_pre: "wnba",
  usa_nba_preseason: "nba",
  ncaa: "mens-college-basketball",
  ncaaw: "womens-college-basketball",
  nba_gl: "nba-development",
  nba_summer: "nba-summer-las-vegas",
  acb: "acb",
  ausnbl: "nbl",
  lba: "lba"
};
function sbSettleEspnSlug(lg) {
  const k = String(lg || "").toLowerCase().trim();
  if (!k || k === "euroleague" || k === "eurocup" || k === "korea_kbl") return null;
  return SB_ESPN_LEAGUE_SLUGS[k] || null;
}
__name(sbSettleEspnSlug, "sbSettleEspnSlug");
function sbSettleNewState() {
  return {
    phase: "idle",
    scanIds: [],
    scanCursor: 0,
    queue: [],
    dead: {},
    counts: {},
    startedAt: null,
    finishedAt: null,
    lastScanAt: 0,
    lastTickAt: 0,
    lastTickOutcome: null,
    lastError: null,
    nextAlarmAt: 0
  };
}
__name(sbSettleNewState, "sbSettleNewState");
/* the notes of a running job, put right where they are broken */
function sbSoundState(st, lists, cursors, phases) {
  if (!st || typeof st !== "object") return st;
  const plain = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  st.counts = plain(st.counts);
  for (const k of Object.keys(lists)) if (st[k] !== undefined || k === "queue") st[k] = (Array.isArray(st[k]) ? st[k] : []).filter(lists[k]);
  for (const k of Object.keys(cursors)) { const n = Math.floor(Number(st[k])), len = (st[cursors[k]] || []).length; st[k] = Number.isFinite(n) ? Math.min(Math.max(0, n), len) : 0; }
  if (st.dead !== undefined) st.dead = plain(st.dead);
  if (phases.indexOf(st.phase) < 0) st.phase = "idle";
  return st;
}
function sbRepSoundState(st) { const word = (x) => typeof x === "string" && x; return sbSoundState(st, { queue: word }, { idxCursor: "queue", repCursor: "queue" }, ["idle", "index", "repair", "done"]); }
function sbSettleSoundState(st) { const word = (x) => typeof x === "string" && x; return sbSoundState(st, { queue: (x) => x && typeof x === "object" && x.i, scanIds: word, openNext: word, openIds: word }, { scanCursor: "scanIds" }, ["idle", "scan", "fetch", "done"]); }
function sbSettleBatchCandidate(batch, now) {
  try {
    const eid = batch && batch.eventId != null ? String(batch.eventId) : "";
    if (!/^\d{1,14}$/.test(eid)) return null;
    const lg = String((batch && batch.league) || "").toLowerCase().trim();
    if (!lg) return null;
    const ko = Number(batch && batch.eventDateMs);
    if (!(ko > 0) || ko >= now - SB_SETTLE_GRACE_MS) return null;
    const mkts = Array.isArray(batch && batch.markets) ? batch.markets : [];
    let unresolved = 0, manual = 0;
    for (const m of mkts) {
      if (!m || typeof m !== "object" || m.result) continue;
      unresolved++;
      if (m.manualSettlement || String(m.settlementSource || "").toLowerCase() === "manual") manual++;
    }
    if (!unresolved) return null;
    if (manual >= unresolved) return null;
    return { i: eid, l: lg, k: ko, a: 0, h: String(batch.teamAName || "").slice(0, 40), w: String(batch.teamBName || "").slice(0, 40), b: String(batch.id || "") };
  } catch (_e) {
    return null;
  }
}
__name(sbSettleBatchCandidate, "sbSettleBatchCandidate");
/* the game in the answer: its number, its teams and its start */
function sbSettleGame(source, p) {
  if (!p || typeof p !== "object") return null;
  if (source === "sportradar") { const t = p.teams || {}, nm = (x) => [x && x.name, x && x.mediumname].filter(Boolean).join(" "); return { id: p._id, names: [nm(t.home), nm(t.away)], at: 1000 * Number(p._dt && p._dt.uts) || 0, scores: p.result ? [p.result.home, p.result.away] : [] }; }
  const cs = Array.isArray(p.competitors) ? p.competitors.slice(0, 2) : [];
  return { id: p.id, names: cs.map((c) => { const t = c && c.team || {}; return [t.displayName, t.location, t.name, t.shortDisplayName].filter(Boolean).join(" "); }), at: Date.parse(p.date || "") || 0, scores: cs.map((c) => c && c.score) };
}
function sbSettleWholeScore(v) { return (typeof v === "number" || typeof v === "string" && /^\d+$/.test(v.trim())) && Number.isInteger(Number(v)) && Number(v) >= 0; }
function sbSettleSameGame(q, source, payload) {
  const g = sbSettleGame(source, payload);
  if (!g || g.id != null && g.id !== "" && String(g.id) !== String(q.i)) return false;
  const words = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !/^(basket|basketball|club|women|team|the)$/.test(w));
  const theirs = g.names.map(words), hit = [q.h, q.w].map(words).map((mine) => mine.some((a) => theirs.some((t) => t.some((b) => a === b || a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a))))));
  const known = q.h && q.w && words(q.h).length && words(q.w).length && theirs.length === 2 && theirs.every((t) => t.length);
  if (known && !hit[0] && !hit[1]) return false;
  /* a game that was put off keeps its number and its teams */
  return !(g.at > 0 && Number(q.k) > 0 && Math.abs(g.at - Number(q.k)) > 36 * 3600000 && !(known && hit[0] && hit[1]));
}
function sbSettleStillOpen(batch, now) {
  const ko = Number(batch && batch.eventDateMs);
  if (!(ko > 0) || ko < now - 10 * 86400000) return false;
  return (Array.isArray(batch.markets) ? batch.markets : []).some(function (m) { return m && typeof m === "object" && !m.result; });
}
__name(sbSettleStillOpen, "sbSettleStillOpen");
async function sbSettleListRecent(bucket, prefix) {
  const out = [], seen = new Map();
  let cursor;
  for (let page = 0; ; page++) {
    if (page >= 200) throw new Error("the list of records is longer than can be read"); /* a part of it is never taken for the whole */
    const cur = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of cur && cur.objects || []) {
      const id = String(o.key || "").slice(prefix.length);
      if (id && LEARN_BATCH_ID_RE.test(id)) { const at = o.uploaded && o.uploaded.getTime ? o.uploaded.getTime() : 0, had = seen.get(id); if (had) had.at = Math.max(had.at, at); else { const row = { id: id, at: at }; seen.set(id, row); out.push(row); } }
    }
    if (!cur || !cur.truncated) break;
    if (!cur.cursor || cur.cursor === cursor) throw new Error("the list of records is longer than can be read");
    cursor = cur.cursor;
  }
  return out;
}
__name(sbSettleListRecent, "sbSettleListRecent");
function sbSettlePickScanIds(listed, openIds, scannedThrough, leftIds) {
  const left = new Set((Array.isArray(leftIds) ? leftIds : []).map(String)), rank = function (x) { return left.has(x.id) ? 2 : open.has(x.id) ? 1 : 0; };
  const seen = new Set(), open = new Set((Array.isArray(openIds) ? openIds : []).map(String));
  const since = scannedThrough > 0 ? scannedThrough - 10 * 60000 : 0;
  return listed.filter(function (x) { return rank(x) > 0 || !x.at || x.at >= since; })
    .sort(function (a, b) { return rank(b) - rank(a) || b.at - a.at; })
    .map(function (x) { return x.id; }).filter(function (id) { return seen.has(id) ? false : !!seen.add(id); });
}
__name(sbSettlePickScanIds, "sbSettlePickScanIds");
function sbSettleRetryLater(q, reason, now) {
  if (/not_final/.test(String(reason || "")) && now - (Number(q.k) || 0) < 12 * 3600000) { q.n = now + SB_SETTLE_NOT_FINAL_WAIT_MS; return; }
  q.a = (Number(q.a) || 0) + 1;
  q.n = now + Math.min(SB_SETTLE_RETRY_MAX_MS, SB_SETTLE_RETRY_BASE_MS * Math.pow(2, q.a - 1));
}
__name(sbSettleRetryLater, "sbSettleRetryLater");

/* LOCKED INPUT sbParseRetryAfter: owner order, do not change. */
function sbParseRetryAfter(v) {
  if (v == null) return null;
  const raw = String(v).trim();
  if (!raw) return null;
  const secs = Number(raw);
  if (isFinite(secs) && secs > 0) return Math.round(secs * 1000);
  const when = Date.parse(raw);
  if (!isNaN(when)) { const d = when - Date.now(); if (d > 0) return d; }
  return null;
}
/* END LOCKED INPUT */
__name(sbParseRetryAfter, "sbParseRetryAfter");

/* LOCKED INPUT sbClassifyUpstream: owner order, do not change. */
function sbClassifyUpstream(httpStatus, text) {
  let appCode = null;
  try { const j = text ? JSON.parse(text) : null; if (j && typeof j === "object" && j.bizCode != null) appCode = Number(j.bizCode); } catch (_e) {}
  return { appCode: appCode, rateLimited: httpStatus === 429 || appCode === 19411 || /rate limit exceeded/i.test(String(text || "")) };
}
/* END LOCKED INPUT */
__name(sbClassifyUpstream, "sbClassifyUpstream");
