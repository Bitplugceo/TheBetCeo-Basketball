/* LOCKED INPUT: every part of this file between a LOCKED INPUT note and its END note is locked.
   Owner order (21 Dec 2026): this code fetches or reads stats, fixtures or market lines. No AI model or developer may
   change, rename, refactor or "fix" it unless the owner asks for that change in their own words.
   tests/locked-inputs.test.mjs fails, and the worker is not deployed, when it is changed. */
import * as BBS from "./worker/bb-snapshot.js";
import { lhTick } from "./worker/bb-line-history.js";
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
var SB_REPAIR_VERSION = 1;
var SB_REPAIR_LISTS = 2;
var SB_REPAIR_GAP_MS = 30000;
var SB_REPAIR_MIN_GAP_MS = 30000;
var SB_REPAIR_HEARTBEAT_MS = 300000;
var SB_REPAIR_RESCAN_MS = 1800000;
var SB_REPAIR_CPU_BUDGET_MS = 8;
var SB_REPAIR_BYTES_PER_TICK = 786432;
var SB_REPAIR_HEAVY_BATCH_BYTES = 262144;
var SB_REPAIR_MAX_BATCHES_PER_TICK = 16;
/* LOCKED NOTE #808: fixed for good, do not review or change. See LOCKED-NOTES.md. */
var SB_REPAIR_SHARD_KEEP = 60;
var SB_REPAIR_WINDOW = 10;
var SB_REPAIR_MIN_GAMES = 8;
var SB_REPAIR_TOLERANCE_PTS = 1;
var SB_REPAIR_CUTOFF_MS = 2 * 3600000;
/* LOCKED NOTE #720: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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
/* LOCKED NOTE #2209: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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
/* LOCKED NOTE #2194: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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
    /* LOCKED NOTE #931: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (page >= 200) throw new Error("the list of records is longer than can be read"); /* a part of it is never taken for the whole */
    const cur = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of cur && cur.objects || []) {
      const id = String(o.key || "").slice(prefix.length);
      if (id && LEARN_BATCH_ID_RE.test(id)) { const at = o.uploaded && o.uploaded.getTime ? o.uploaded.getTime() : 0, had = seen.get(id); if (had) had.at = Math.max(had.at, at); else { const row = { id: id, at: at }; seen.set(id, row); out.push(row); } }
    }
    if (!cur || !cur.truncated) break;
    /* LOCKED NOTE #2254: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!cur.cursor || cur.cursor === cursor) throw new Error("the list of records is longer than can be read");
    cursor = cur.cursor;
  }
  return out;
}
__name(sbSettleListRecent, "sbSettleListRecent");
/* LOCKED NOTE #2196: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function sbSettlePickScanIds(listed, openIds, scannedThrough, leftIds) {
  const left = new Set((Array.isArray(leftIds) ? leftIds : []).map(String)), rank = function (x) { return left.has(x.id) ? 2 : open.has(x.id) ? 1 : 0; };
  const seen = new Set(), open = new Set((Array.isArray(openIds) ? openIds : []).map(String));
  const since = scannedThrough > 0 ? scannedThrough - 10 * 60000 : 0;
  return listed.filter(function (x) { return rank(x) > 0 || !x.at || x.at >= since; })
    .sort(function (a, b) { return rank(b) - rank(a) || b.at - a.at; })
    /* LOCKED NOTE #2253: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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

export class SportyBetGate {
  constructor(state, env) {
    this.state = state; this.env = env;
    this.cooldownUntil = 0; this.cooldownReason = null; this.eventCooldownUntil = 0;
    this.inflight = new Map(); this.activeKey = null; this.activeSince = 0; this.nextAllowedAt = 0; this.eventNextAllowedAt = 0;
    this.eventGapMs = SB_EVENT_GAP_MS;
    this.repCfg = null; this.repSt = null;
    this.settleCfg = null; this.settleSt = null;
    this.lastUpstreamStartAt = 0; this.lastUpstreamEndAt = 0; this.lastUpstreamRoute = null;
    this.lastSincePreviousStartMs = null; this.lastSincePreviousResponseEndMs = null;
    this.lastUpstreamTrace = null;
    this.gapMs = SB_GATE_GAP_DEFAULT_MS; this.consec = 0; this.okStreak = 0; this.bookConsec = 0;
    this.serial = Promise.resolve();
    this.stats = { upstream: 0, shared: 0, cooldownHits: 0, rateLimited: 0, errors: 0, lastIncident: null };
    this.ready = this.state.blockConcurrencyWhile(async () => {
      const saved = await this.state.storage.get("gate_state");
      const legacy = await this.state.storage.get("cooldown");
      const v = saved || legacy || {};
      this.cooldownUntil = Number(v.cooldownUntil != null ? v.cooldownUntil : v.until) || 0;
      this.eventCooldownUntil = Number(v.eventCooldownUntil != null ? v.eventCooldownUntil : v.eventUntil) || 0;
      this.cooldownReason = v.cooldownReason || v.reason || null;
      this.bookCooldownUntil = Number(v.bookCooldownUntil) || 0;
      this.nextAllowedAt = Number(v.nextAllowedAt) || 0;
      this.eventNextAllowedAt = Number(v.eventNextAllowedAt) || 0;
      this.lastUpstreamStartAt = Number(v.lastUpstreamStartAt) || 0;
      this.lastUpstreamEndAt = Number(v.lastUpstreamEndAt) || 0;
      this.lastUpstreamRoute = v.lastUpstreamRoute || null;
      this.lastSincePreviousStartMs = v.lastSincePreviousStartMs == null ? null : Number(v.lastSincePreviousStartMs);
      this.lastSincePreviousResponseEndMs = v.lastSincePreviousResponseEndMs == null ? null : Number(v.lastSincePreviousResponseEndMs);
      this.lastUpstreamTrace = v.lastUpstreamTrace && typeof v.lastUpstreamTrace === "object" ? v.lastUpstreamTrace : null;
      this.countedReports = v.countedReports && typeof v.countedReports === "object" ? v.countedReports : {};
      this.gapMs = Math.min(60000, Math.max(8000, Number(v.gapMs) || SB_GATE_GAP_DEFAULT_MS));
      this.consec = v.rule === 2 ? Math.max(0, Number(v.consec) || 0) : 0; /* the count from before rule 2 never came down */
      this.okStreak = Math.max(0, Number(v.okStreak) || 0);
      this.bookConsec = Math.max(0, Number(v.bookConsec) || 0);
      if (v.stats && typeof v.stats === "object") this.stats = Object.assign(this.stats, v.stats);
      this.eventGapMs = Math.min(60000, Math.max(10000, Number(v.eventGapMs) || SB_EVENT_GAP_MS));
      try {
        const rp = await this.state.storage.get("rep_state");
        if (rp && typeof rp === "object") {
          this.repCfg = rp.cfg && typeof rp.cfg === "object" ? Object.assign({}, SB_REPAIR_DEFAULT, rp.cfg) : null;
          this.repSt = rp.st && typeof rp.st === "object" ? rp.st : null;
        }
      } catch (_eRep) {}
      try {
        const sp = await this.state.storage.get("settle_state");
        if (sp && typeof sp === "object") {
          this.settleCfg = sp.cfg && typeof sp.cfg === "object" ? Object.assign({}, SB_SETTLE_DEFAULT, sp.cfg) : null;
          this.settleSt = sp.st && typeof sp.st === "object" ? sp.st : null;
        }
      } catch (_eSettle) {}
      const activeAge = Date.now() - (Number(v.activeSince) || 0);
      if (v.activeKey && v.activeSince && activeAge >= 0 && activeAge < SB_GATE_LEASE_TTL_MS) {
        this.activeKey = String(v.activeKey);
        this.activeSince = Number(v.activeSince);
        this.inflight.set(this.activeKey, this.activeSince);
      } else {
        this.activeKey = null;
        this.activeSince = 0;
      }
    });
  }
  json(o, st) { return new Response(JSON.stringify(o), { status: st || 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }); }
  async persistGateState() {
    const saved = {
      countedReports: this.countedReports || {}, cooldownUntil: this.cooldownUntil, cooldownReason: this.cooldownReason, bookCooldownUntil: this.bookCooldownUntil || 0,
      eventCooldownUntil: this.eventCooldownUntil, nextAllowedAt: this.nextAllowedAt, eventNextAllowedAt: this.eventNextAllowedAt || 0,
      eventGapMs: this.eventGapMs,
      gapMs: this.gapMs, consec: this.consec, okStreak: this.okStreak, bookConsec: this.bookConsec || 0, rule: 2,
      lastUpstreamStartAt: this.lastUpstreamStartAt, lastUpstreamEndAt: this.lastUpstreamEndAt,
      lastUpstreamRoute: this.lastUpstreamRoute, lastSincePreviousStartMs: this.lastSincePreviousStartMs,
      lastSincePreviousResponseEndMs: this.lastSincePreviousResponseEndMs,
      lastUpstreamTrace: this.lastUpstreamTrace,
      activeKey: this.activeKey, activeSince: this.activeSince, stats: this.stats
    };
    await this.state.storage.put("gate_state", saved);
    await this.state.storage.put("cooldown", { until: this.cooldownUntil, eventUntil: this.eventCooldownUntil, reason: this.cooldownReason });
  }
  async noteRateLimit(ms, meta) {
    const now = Date.now();
    /* LOCKED NOTE #698: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const isBook = String((meta && meta.kind) || "") === "book"; /* bookings count their own refusals, line reads theirs */
    if (isBook) this.bookConsec = Math.min(20, (this.bookConsec || 0) + 1);
    else { this.consec = Math.min(20, this.consec + 1); this.okStreak = 0; }
    const inRow = isBook ? this.bookConsec : this.consec;
    this.stats.rateLimited++;
    this.stats.errors++;
    const requested = Math.max(1000, Math.round(Number(ms) || SB_GATE_DEFAULT_COOLDOWN_MS));
    const isList = String((meta && meta.kind) || "") === "list";
    const cap = isList && inRow >= SB_GATE_LIST_DEEP_CONSEC ? SB_GATE_LIST_MAX_COOLDOWN_MS : SB_GATE_MAX_COOLDOWN_MS;
    const escalated = Math.min(cap, SB_GATE_DEFAULT_COOLDOWN_MS * Math.pow(2, inRow - 1));
    const cooldownMs = Math.min(cap, Math.max(requested, escalated));
    if (isBook) { this.bookCooldownUntil = Math.max(this.bookCooldownUntil || 0, now + cooldownMs); this.stats.lastIncident = Object.assign({ at: now, cooldownMs: cooldownMs, consecutive: inRow, lane: "book" }, meta || {}); await this.persistGateState(); return Math.max(1000, this.bookCooldownUntil - now); }
    this.cooldownUntil = Math.max(this.cooldownUntil, now + cooldownMs);
    this.cooldownReason = "upstream_rate_limited";
    if (String((meta && meta.kind) || "") === "event" && inRow >= SB_EVENT_PENALTY_CONSEC) {
      this.eventCooldownUntil = Math.max(this.eventCooldownUntil, now + SB_EVENT_PENALTY_MS);
    }
    this.stats.lastIncident = Object.assign({ at: now, cooldownMs: cooldownMs, consecutive: inRow }, meta || {});
    await this.persistGateState();
    return Math.max(1000, this.cooldownUntil - now);
  }
  /* Design: One good answer to a line read ends the pause for line reads, the rule the line snapshot has itself (10 min, doubling up to 4 h).
     Before, ten good answers in a row were needed to forget one refusal, so every single refusal meant four hours without a line. */
  async noteOk(kind) {
    this.stats.upstream++;
    if (kind === "book") { this.bookConsec = 0; await this.persistGateState(); return; }
    this.okStreak++;
    if (kind === "list") {
      this.consec = 0;
      this.okStreak = 0;
    } else if (this.okStreak >= 10 && this.consec > 0) {
      this.consec--;
      this.okStreak = 0;
    }
    await this.persistGateState();
  }
  async fetch(request) {
    await this.ready;
    let look = null; try { look = await request.clone().json(); } catch (_e) { look = null; }
    /* LOCKED NOTE #2207: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (look && look.op === "storageInventory") return this.fetchLocked(request); /* it only reads */
    const previous = this.serial;
    let release;
    this.serial = new Promise(resolve => { release = resolve; });
    await previous;
    try {
      return await this.fetchLocked(request);
    } finally {
      release();
    }
  }
  async fetchLocked(request) {
    let body = {};
    try { body = await request.json(); } catch (_e) {}
    const op = String(body.op || "lease");
    const now0 = Date.now();
    if (op === "pinguard") {
      const day = new Date(now0).toISOString().slice(0, 10);
      let pg = await this.state.storage.get("pin_guard");
      /* LOCKED NOTE #1471: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      /* callers that knew the PIN, for 30 days; the key is a hash, never an address */
      if (!pg || pg.day !== day) pg = { day: day, n: 0, known: (pg && pg.known) || {} };
      const known = pg.known = pg.known && typeof pg.known === "object" ? pg.known : {}, caller = String(body.caller || "").slice(0, 80);
      for (const k of Object.keys(known)) if (!(known[k] > now0)) delete known[k];
      const max = Math.max(1, Number(body.max) || 1);
      if (body.mode === "reserve") {
        const friend = !!caller && known[caller] > now0;
        if (pg.n >= max && !friend) return this.json({ ok: true, allowed: false, day: pg.day, n: pg.n });
        pg.n += 1;
      } else if (body.mode === "release") {
        pg.n = Math.max(0, pg.n - 1);
        if (caller) known[caller] = now0 + 30 * 86400000;
        const all = Object.keys(known); if (all.length > 50) all.sort((a, b) => known[a] - known[b]).slice(0, all.length - 50).forEach((k) => { delete known[k]; });
      }
      await this.state.storage.put("pin_guard", pg);
      return this.json({ ok: true, allowed: true, day: pg.day, n: pg.n });
    }
    if (op === "state") {
      return this.json({ ok: true, bookCooldownUntil: this.bookCooldownUntil || 0, eventCooldownUntil: this.eventCooldownUntil || 0, eventNextAllowedAt: this.eventNextAllowedAt || 0, cooldownUntil: this.cooldownUntil, cooldownRemainingMs: Math.max(0, this.cooldownUntil - now0), cooldownReason: this.cooldownReason, activeKey: this.activeKey, activeSince: this.activeSince, activeAgeMs: this.activeSince ? Math.max(0, now0 - this.activeSince) : 0, nextAllowedAt: this.nextAllowedAt, nextAllowedInMs: Math.max(0, this.nextAllowedAt - now0), gapMs: this.gapMs, lastUpstreamStartAt: this.lastUpstreamStartAt || null, lastUpstreamEndAt: this.lastUpstreamEndAt || null, lastUpstreamRoute: this.lastUpstreamRoute, lastSincePreviousStartMs: this.lastSincePreviousStartMs, lastSincePreviousResponseEndMs: this.lastSincePreviousResponseEndMs, lastUpstreamTrace: this.lastUpstreamTrace, consecutive429: this.consec, okStreak: this.okStreak, stats: this.stats });
    }
    if (op === "report") {
      const rk = String(body.key || "");
      const currentStart = Number(body.upstreamRequestStartEpochMs) || 0;
      const currentEnd = Number(body.upstreamResponseEndEpochMs) || 0;
      const previousStart = this.lastUpstreamStartAt;
      const previousEnd = this.lastUpstreamEndAt;
      const previousRoute = this.lastUpstreamRoute;
      if (currentStart > 0) {
        this.lastSincePreviousStartMs = previousStart > 0 ? currentStart - previousStart : null;
        this.lastSincePreviousResponseEndMs = previousEnd > 0 ? currentStart - previousEnd : null;
        this.lastUpstreamStartAt = currentStart;
        this.lastUpstreamEndAt = currentEnd > 0 ? currentEnd : Date.now();
        this.lastUpstreamRoute = body.route || null;
        if (body.requestTrace && typeof body.requestTrace === "object") this.lastUpstreamTrace = body.requestTrace;
      }
      const owned = !!rk && this.activeKey === rk;
      const seen = this.countedReports && typeof this.countedReports === "object" ? this.countedReports : this.countedReports = {}, t0 = Date.now();
      Object.keys(seen).filter((k) => !(Number(seen[k]) > t0 - 3600000)).forEach((k) => { delete seen[k]; });
      const mark = !rk ? "" : currentStart > 0 ? [rk, currentStart, currentEnd, body.kind || ""].join("|") : [rk, body.kind || "", body.rateLimited ? "no" : "ok"].join("|");
      /* LOCKED NOTE #2208: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (mark && seen[mark] && (currentStart > 0 || !owned && Number(seen[mark]) > t0 - 60000)) return this.json({ ok: true, released: false, duplicate: true, nextAllowedAt: this.nextAllowedAt });
      if (mark) { seen[mark] = t0; Object.keys(seen).sort((a, b) => seen[b] - seen[a]).slice(100).forEach((k) => { delete seen[k]; }); }
      if (owned) {
        this.inflight.delete(rk);
        this.activeKey = null;
        this.activeSince = 0;
        this.nextAllowedAt = Math.max(this.nextAllowedAt, Date.now() + this.gapMs);
        if (String(body.kind || "") === "event") {
          this.eventNextAllowedAt = Math.max(this.eventNextAllowedAt || 0, Date.now() + (this.eventGapMs || SB_EVENT_GAP_MS));
        }
      }
      if (body.rateLimited) {
        const ms = await this.noteRateLimit(Number(body.retryAfterMs) || SB_GATE_DEFAULT_COOLDOWN_MS, { route: body.route, key: rk, httpStatus: body.httpStatus, appCode: body.appCode, kind: body.kind, requestId: body.requestId || null, requestTrace: body.requestTrace || null, upstreamBodySnippet: body.upstreamBodySnippet || null });
        /* LOCKED NOTE #600: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        const until = String(body.kind || "") === "book" ? this.bookCooldownUntil : this.cooldownUntil;
                return this.json({ ok: true, cooldownUntil: until, cooldownRemainingMs: Math.max(0, until - Date.now()), retryAfter: Math.max(1, Math.ceil(ms / 1000)), released: owned, nextAllowedAt: this.nextAllowedAt, previousUpstreamRequestStartEpochMs: previousStart || null, previousUpstreamResponseEndEpochMs: previousEnd || null, previousUpstreamRoute: previousRoute, sincePreviousStartMs: this.lastSincePreviousStartMs, sincePreviousResponseEndMs: this.lastSincePreviousResponseEndMs });
      }
      const status = Number(body.httpStatus) || 0;
      const appCode = body.appCode == null ? null : Number(body.appCode);
      if (status >= 200 && status < 400 && (appCode == null || appCode === 10000)) await this.noteOk(String(body.kind || ""));
      else {
        /* LOCKED NOTE #599: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        this.stats.errors++; this.okStreak = 0;
        await this.persistGateState();
      }
      return this.json({ ok: true, released: owned, nextAllowedAt: this.nextAllowedAt, previousUpstreamRequestStartEpochMs: previousStart || null, previousUpstreamResponseEndEpochMs: previousEnd || null, previousUpstreamRoute: previousRoute, sincePreviousStartMs: this.lastSincePreviousStartMs, sincePreviousResponseEndMs: this.lastSincePreviousResponseEndMs });
    }
    if (op === "ensurealarm") {
      return this.ensureAlarmOp();
    }
    if (op === "repair" || op === "repaircfg") {
      /* LOCKED NOTE #697: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      return this.repairOp(Object.assign({}, body, { mode: op === "repair" ? "state" : "cfg" }));
    }
    if (op === "settlecfg") {
      return this.settleOp(Object.assign({}, body, { mode: "cfg" }));
    }
    if (op === "storageInventory") {
      const viewerUser = body && body.viewerUser ? String(body.viewerUser) : "";
      const DO_INV_CAP = 100000;
      const entries = [];
      let cursor = undefined, pages = 0, truncated = false;
      try {
        for (;;) {
          const page = await this.state.storage.list(cursor ? { startAfter: cursor, limit: 500 } : { limit: 500 });
          pages++;
          const pageKeys = page && typeof page.keys === "function" ? Array.from(page.keys()) : page instanceof Map ? Array.from(page.keys()) : Array.isArray(page) ? page.map(e => e.key) : [];
          if (!pageKeys.length) break;
          for (const k of pageKeys) {
            const v = await this.state.storage.get(k);
            let bytes = null, kind = typeof v;
            if (v !== null && typeof v === "object") {
              try { bytes = JSON.stringify(v).length; } catch (_e) { bytes = null; kind = "object"; }
            } else if (v !== undefined) { try { bytes = String(v).length; } catch (_e2) { bytes = null; } }
            entries.push({ key: k, kind: kind, bytes: bytes, dataBearing: !(k === "gate_state" || k === "cooldown") });
          }
          /* LOCKED NOTE #933: fixed for good, do not review or change. See LOCKED-NOTES.md. */
          if (entries.length >= DO_INV_CAP) { truncated = pageKeys.length === 500; break; }
          if (pageKeys.length < 500) break;
          const nextCursor = pageKeys[pageKeys.length - 1];
          if (nextCursor === cursor) break;
          cursor = nextCursor;
        }
      } catch (_eList) {
        return this.json({ ok: false, error: "storage_list_failed", detail: String(_eList && _eList.message || _eList), note: "an enumeration error is never reported as a complete inventory" }, 500);
      }
      let alarm = null;
      try { alarm = await this.state.storage.getAlarm(); } catch (_eA) {}
      const rep = this.repairSnapshot(), settle = this.settleSnapshot();
      const _redactUser = (u) => (!u ? null : (viewerUser && u === viewerUser ? u : "<redacted>"));
      const repRed = Object.assign({}, rep, { userKey: _redactUser(rep.userKey) });
      const settleRed = Object.assign({}, settle, { userKey: _redactUser(settle.userKey) });
      return this.json({ ok: true, readOnly: true, doName: SB_GATE_NAME, entries: entries, alarm: alarm, counts: { total: entries.length, dataBearing: entries.filter(e => e.dataBearing).length, operational: entries.filter(e => !e.dataBearing).length }, pagination: { pages: pages, truncated: truncated, cap: DO_INV_CAP, complete: !truncated }, writers: { repair: { enabled: !!(this.repCfg && this.repCfg.enabled), queueDepth: Array.isArray(this.repSt && this.repSt.queue) ? this.repSt.queue.length : null, counts: (this.repSt && this.repSt.counts) || null }, settle: { enabled: !!(this.settleCfg && this.settleCfg.enabled), state: this.settleSt ? { phase: this.settleSt.phase || null } : null } }, snapshots: { repair: repRed, settle: settleRed } });
    }
    if (op === "diag") {
      /* LOCKED NOTE #2195: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      const covered = (s) => Object.assign({}, s, { userKey: s && s.userKey ? "<redacted>" : null });
      return this.json({ ok: true, bookCooldownUntil: this.bookCooldownUntil || 0, eventCooldownUntil: this.eventCooldownUntil || 0, eventNextAllowedAt: this.eventNextAllowedAt || 0, cooldownUntil: this.cooldownUntil, cooldownRemainingMs: Math.max(0, this.cooldownUntil - now0), cooldownReason: this.cooldownReason, activeKey: this.activeKey, activeSince: this.activeSince, activeAgeMs: this.activeSince ? Math.max(0, now0 - this.activeSince) : 0, nextAllowedAt: this.nextAllowedAt, nextAllowedInMs: Math.max(0, this.nextAllowedAt - now0), gapMs: this.gapMs, lastUpstreamStartAt: this.lastUpstreamStartAt || null, lastUpstreamEndAt: this.lastUpstreamEndAt || null, lastUpstreamRoute: this.lastUpstreamRoute, lastSincePreviousStartMs: this.lastSincePreviousStartMs, lastSincePreviousResponseEndMs: this.lastSincePreviousResponseEndMs, lastUpstreamTrace: this.lastUpstreamTrace, consecutive429: this.consec, okStreak: this.okStreak, stats: this.stats, repair: covered(this.repairSnapshot()), settle: covered(this.settleSnapshot()) });
    }
    if (op !== "lease") return this.json({ ok: false, error: "bad_op" }, 400);

    const key = String(body.key || "");
    if (!key) return this.json({ ok: false, error: "missing_key" }, 400);
    const now = Date.now();
    if (this.activeKey) {
      const activeAge = now - this.activeSince;
      if (activeAge < SB_GATE_LEASE_TTL_MS) {
        this.stats.shared++;
        return this.json({ ok: false, status: "busy", retryAfterMs: Math.max(250, SB_GATE_LEASE_TTL_MS - activeAge), activeKey: this.activeKey });
      }
      this.inflight.delete(this.activeKey);
      this.activeKey = null;
      this.activeSince = 0;
      this.nextAllowedAt = Math.max(this.nextAllowedAt, now + this.gapMs);
      this.stats.errors++;
    }
    if (String(body.kind || "") === "book" && this.bookCooldownUntil > now) {
      this.stats.cooldownHits++;
      return this.json({ ok: false, status: "cooldown", retryAfter: Math.max(1, Math.ceil((this.bookCooldownUntil - now) / 1000)), cooldownUntil: this.bookCooldownUntil, cooldownReason: "booking_rate_limited", waitMs: 0 });
    }
    if (this.cooldownUntil > now && String(body.kind || "") !== "book") {
      this.stats.cooldownHits++;
      return this.json({ ok: false, status: "cooldown", retryAfter: Math.max(1, Math.ceil((this.cooldownUntil - now) / 1000)), cooldownUntil: this.cooldownUntil, cooldownReason: this.cooldownReason, waitMs: 0 });
    }
    if (String(body.kind || "") === "event" && this.eventCooldownUntil > now) {
      this.stats.cooldownHits++;
      return this.json({ ok: false, status: "cooldown", retryAfter: Math.max(1, Math.ceil((this.eventCooldownUntil - now) / 1000)), cooldownUntil: this.eventCooldownUntil, cooldownReason: "event_penalty_freeze", waitMs: 0 });
    }
    const waitMs = Math.max(Math.max(0, this.nextAllowedAt - now), String(body.kind || "") === "event" ? Math.max(0, (this.eventNextAllowedAt || 0) - now) : 0);
    const maxWaitRaw = Number(body.maxWaitMs);
    const maxWait = maxWaitRaw == null || !isFinite(maxWaitRaw) ? Infinity : Math.max(0, maxWaitRaw);
    if (waitMs > maxWait) {
      return this.json({ ok: false, status: "busy", retryAfter: Math.max(1, Math.ceil(waitMs / 1000)), waitMs: waitMs });
    }
    this.activeKey = key;
    this.activeSince = now;
    this.inflight.set(key, now);
    try {
      await this.persistGateState();
    } catch (e) {
      this.inflight.delete(key);
      this.activeKey = null;
      this.activeSince = 0;
      throw e;
    }
    return this.json({ ok: true, status: "granted", waitMs: waitMs, activeSince: now, nextAllowedAt: this.nextAllowedAt, gapMs: this.gapMs });
  }
  async gateOp(payload) {
    const res = await this.fetch(new Request("https://sb-gate.internal/op", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }));
    try { return await res.json(); } catch (_e) { return { ok: false, error: "bad_gate_response" }; }
  }
  async alarm() {
    await this.ready;
    /* LOCKED NOTE #597: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const previous = this.tickSerial || Promise.resolve();
    let release;
    this.tickSerial = new Promise(resolve => { release = resolve; });
    await previous;
    try {
      try { await this.repairTick(); } catch (_eRep) {}
      try { await this.settleTick(); } catch (_eSettle) {}
    } finally {
      const nowEnd = Date.now();
      let next = nowEnd + SB_REPAIR_HEARTBEAT_MS;
      const rNext = Number(this.repSt && this.repSt.nextAlarmAt) || 0;
      const sNext = Number(this.settleSt && this.settleSt.nextAlarmAt) || 0;
      if (rNext > nowEnd) next = Math.min(next, rNext);
      if (sNext > nowEnd) next = Math.min(next, sNext);
      next = Math.max(next, nowEnd + SB_ALARM_MIN_GAP_MS);
      /* with both jobs off nothing has to wake up; switching one on sets the clock again */
      const on = [this.repCfg, this.settleCfg].some((c) => c && c.enabled && c.userKey);
      /* LOCKED NOTE #937: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      try { if (on) await this.state.storage.setAlarm(next); else await this.state.storage.deleteAlarm(); } catch (_e) {}
      release();
    }
  }
  async ensureAlarmOp() {
    await this.ready;
    const rep = this.repCfg && typeof this.repCfg === "object" ? this.repCfg : SB_REPAIR_DEFAULT;
    let next = null;
    try { next = await this.state.storage.getAlarm(); } catch (_e) {}
    const at = Date.now();
    /* LOCKED NOTE #201: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const set = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT, on = !!(rep.enabled && rep.userKey || set.enabled && set.userKey);
    if (on && (next == null || next > at + 600000)) { await this.state.storage.setAlarm(at + 1000); next = at + 1000; }
    return this.json({ ok: true, nextAlarmAt: next, enabled: on });
  }
  async repairPersist() {
    await this.state.storage.put("rep_state", { cfg: this.repCfg, st: this.repSt });
  }
  repairSnapshot() {
    const cfg = this.repCfg && typeof this.repCfg === "object" ? this.repCfg : SB_REPAIR_DEFAULT;
    const st = this.repSt && typeof this.repSt === "object" ? this.repSt : null;
    const now = Date.now();
    return {
      enabled: !!cfg.enabled, userKey: cfg.userKey || null, gapMs: cfg.gapMs || SB_REPAIR_GAP_MS,
      phase: st ? st.phase || "idle" : "idle",
      queueDepth: st && Array.isArray(st.queue) ? st.queue.length : 0,
      batchesTotal: st ? Number(st.batchesTotal) || 0 : 0,
      repairedTotal: st ? Number(st.repairedTotal) || 0 : 0,
      idxCursor: st ? Number(st.idxCursor) || 0 : 0,
      repCursor: st ? Number(st.repCursor) || 0 : 0,
      counts: st && st.counts && typeof st.counts === "object" ? st.counts : {},
      startedAt: st ? st.startedAt || null : null,
      finishedAt: st ? st.finishedAt || null : null,
      lastScanAt: st ? Number(st.lastScanAt) || 0 : 0,
      lastTickAt: st ? Number(st.lastTickAt) || 0 : 0,
      lastTickOutcome: st ? st.lastTickOutcome || null : null,
      lastError: st ? st.lastError || null : null,
      nextAlarmAt: st ? Number(st.nextAlarmAt) || 0 : 0,
      nextTickInMs: st && st.nextAlarmAt ? Math.max(0, (Number(st.nextAlarmAt) || 0) - now) : null,
      version: SB_REPAIR_VERSION
    };
  }
  async repairOp(body) {
    await this.ready;
    const mode = String(body.mode || "state");
    if (mode === "cfg") {
      const c = Object.assign({}, SB_REPAIR_DEFAULT, this.repCfg && typeof this.repCfg === "object" ? this.repCfg : {});
      if (body.enabled != null) c.enabled = !!body.enabled;
      if (body.userKey != null) {
        const uk = String(body.userKey);
          c.userKey = SB_REPAIR_USER_RE.test(uk) ? uk : null;
          if (this.repCfg && c.userKey !== (this.repCfg.userKey || null)) this.repSt = sbRepNewState();
        this.repTurn = (this.repTurn || 0) + 1;
        }
        /* LOCKED NOTE #667: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (body.gapMs != null) c.gapMs = Math.min(120000, Math.max(SB_REPAIR_MIN_GAP_MS, Math.round(Number(body.gapMs) || SB_REPAIR_GAP_MS)));
        this.repCfg = c;
      await this.repairPersist();
      let cur = null;
      try { cur = await this.state.storage.getAlarm(); } catch (_e) {}
      if (c.enabled && c.userKey && (cur == null || cur > Date.now() + 600000)) await this.state.storage.setAlarm(Date.now() + 1000);
      return this.json({ ok: true, repair: this.repairSnapshot() });
    }
    return this.json({ ok: true, repair: this.repairSnapshot() });
  }
  async repShardGet(lg) {
    const v = await this.state.storage.get("rep:idx/" + lg);
    if (v && typeof v === "object" && v.t && typeof v.t === "object") return v;
    return { t: {} };
  }
  async repairRescan(now0) {
    const cfg = this.repCfg && typeof this.repCfg === "object" ? this.repCfg : SB_REPAIR_DEFAULT;
    const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
    const prefixR = LEARN_V1_PREFIX + cfg.userKey + "/r/";
    const turn = this.repTurn;
    const bIds = await sbRepListIds(this.env.BRAIN_BUCKET, prefixB);
    const rIds = await sbRepListIds(this.env.BRAIN_BUCKET, prefixR);
    /* LOCKED NOTE #932: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (turn !== this.repTurn) return; /* another user was set while the list was read: these are not their records */
    const done = new Set(rIds);
    const st = this.repSt && typeof this.repSt === "object" ? this.repSt : sbRepNewState();
    /* Design: a record is written again when its result comes, so it is read again then. The lists made before (one game several times, results missing) are made anew once. */
    const anew = Number(st.lists) !== SB_REPAIR_LISTS;
    if (anew) {
      const old = await this.state.storage.list({ prefix: "rep:idx/" });
      for (const k of old.keys()) await this.state.storage.delete(k);
      st.lists = SB_REPAIR_LISTS;
    }
    /* LOCKED NOTE #358: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const queue = bIds.filter(function (id) { return anew || !done.has(id) || (bIds.up.get(id) || 0) > (rIds.up.get(id) || 0); });
    if (st.failed && typeof st.failed === "object") {
      const here = new Set(bIds); Object.keys(st.failed).forEach(function (id) { if (!here.has(id)) delete st.failed[id]; });
      if (!anew) for (let i = queue.length - 1; i >= 0; i--) if (Number(st.failed[queue[i]]) > 0 && Number(st.failed[queue[i]]) >= (bIds.up.get(queue[i]) || 0)) queue.splice(i, 1);
    }
    st.queue = queue;
    st.idxCursor = 0;
    st.repCursor = 0;
    st.phase = queue.length ? "index" : "done";
    st.lastScanAt = now0;
    st.batchesTotal = bIds.length;
    st.repairedTotal = rIds.length;
    st.startedAt = new Date(now0).toISOString();
    /* LOCKED NOTE #936: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    st.finishedAt = queue.length ? null : new Date().toISOString(); /* a new round is not finished */
    st.lastError = null;
    this.repSt = st;
  }
  async repairTick() {
    const now0 = Date.now();
    const cfg = Object.assign({}, SB_REPAIR_DEFAULT, this.repCfg && typeof this.repCfg === "object" ? this.repCfg : {});
    this.repCfg = cfg;
    let _mm = null;
    try { _mm = await bbMaintRead(this.env); } catch (_mfE) { _mm = { state: "unavailable", reason: "flag_read_failed" }; }
    if (!_mm || _mm.state !== "disabled") { if (this.repSt && typeof this.repSt === "object") this.repSt.nextAlarmAt = now0 + SB_REPAIR_HEARTBEAT_MS; return; }
    if (cfg.enabled && cfg.userKey && this.env && this.env.BRAIN_BUCKET) {
      const sc = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : null;
      /* LOCKED NOTE #811: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (!sc || !sc.userKey && (sc.enabled || !sc.set)) {
        this.settleCfg = Object.assign({}, SB_SETTLE_DEFAULT, sc || {}, { enabled: true, userKey: cfg.userKey });
        try { await this.settlePersist(); } catch (_eArm) {}
      }
    }
    /* LOCKED NOTE #668: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    let nextAt = now0 + (cfg.enabled && cfg.userKey ? Math.max(SB_REPAIR_MIN_GAP_MS, cfg.gapMs || SB_REPAIR_GAP_MS) : SB_REPAIR_HEARTBEAT_MS);
    let outcome = "ok";
    let st = this.repSt && typeof this.repSt === "object" ? this.repSt : null;
    if (typeof sbRepSoundState === "function") sbRepSoundState(st);
    const touchedShards = new Map(), turn = this.repTurn; let from = null, failed = false, counted = null;
    const shardCache = new Map();
    try {
      if (!cfg.enabled || !cfg.userKey || !this.env || !this.env.BRAIN_BUCKET) { outcome = "disabled"; return; }
      if (!st) { st = this.repSt = sbRepNewState(); }
      /* the settle job rings the same clock: the rest between two rounds is kept */
      const rest = Math.max(SB_REPAIR_MIN_GAP_MS, cfg.gapMs || SB_REPAIR_GAP_MS), since = now0 - (Number(st.lastTickAt) || 0);
      /* LOCKED NOTE #822: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (Number(st.lastTickAt) > 0 && since >= 0 && since < rest) { outcome = "paced"; st.nextAlarmAt = Math.max(Number(st.nextAlarmAt) || 0, Number(st.lastTickAt) + rest); return; }
      const bucket = this.env.BRAIN_BUCKET;
      const scanDue = (st.phase === "idle" || st.phase === "done") && now0 - (Number(st.lastScanAt) || 0) >= (st.phase === "idle" ? 0 : SB_REPAIR_RESCAN_MS);
      if (scanDue || !Array.isArray(st.queue)) {
        await this.repairRescan(now0);
        outcome = "scanned";
        return;
      }
      if (st.phase !== "index" && st.phase !== "repair") { outcome = "done"; return; }
      const isIndex = st.phase === "index";
      const cursorKey = isIndex ? "idxCursor" : "repCursor";
      const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
      const prefixR = LEARN_V1_PREFIX + cfg.userKey + "/r/";
      /* LOCKED NOTE #665: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      let processed = 0, cpuUsed = 0, bytesLoaded = 0, heavyHit = false; from = [st.phase, cursorKey, Number(st[cursorKey]) || 0]; counted = Object.assign({}, st.counts);
      while (processed < SB_REPAIR_MAX_BATCHES_PER_TICK && st[cursorKey] < st.queue.length && cpuUsed < SB_REPAIR_CPU_BUDGET_MS && bytesLoaded < SB_REPAIR_BYTES_PER_TICK) {
        const id = String(st.queue[st[cursorKey]] || "");
        st[cursorKey] = (Number(st[cursorKey]) || 0) + 1;
        processed++;
        if (!id) continue;
        st.counts.scanned = (Number(st.counts.scanned) || 0) + 1;
        let text = null, upAt = 0;
        try { const obj = await bucket.get(prefixB + id); upAt = obj && obj.uploaded && obj.uploaded.getTime ? obj.uploaded.getTime() : 0; text = obj ? await obj.text() : null; }
        catch (_eGet) { text = null; }
        /* LOCKED NOTE #2211: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        const never = function () { if (!(upAt > 0)) return; if (!st.failed || typeof st.failed !== "object") st.failed = {}; st.failed[id] = upAt; };
        if (!text) { st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; st.lastError = "read_failed:" + id; continue; }
        bytesLoaded += text.length;
        if (text.length >= SB_REPAIR_HEAVY_BATCH_BYTES) heavyHit = true;
        /* LOCKED NOTE #669: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (text.length > LEARN_POST_MAX_BYTES) never();
        if (text.length > LEARN_POST_MAX_BYTES) { st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1; if (heavyHit) break; continue; }
        const tp0 = Date.now();
        let batch = null;
        try { batch = JSON.parse(text); } catch (_eParse) { batch = null; }
        cpuUsed += Date.now() - tp0;
        if (!batch || typeof batch !== "object" || !Array.isArray(batch.markets)) never();
        if (!batch || typeof batch !== "object" || !Array.isArray(batch.markets)) { st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; if (heavyHit) break; continue; }
        const lg = sbRepNormLg(batch.league || "unknown");
        if (isIndex) {
          let shard = touchedShards.get(lg);
          if (!shard) { shard = await this.repShardGet(lg); touchedShards.set(lg, shard); }
          const tg0 = Date.now();
          sbRepAddBatchGames(shard, batch);
          cpuUsed += Date.now() - tg0;
          st.counts.indexed = (Number(st.counts.indexed) || 0) + 1;
        } else {
          let shard = shardCache.get(lg);
          if (!shard) { shard = await this.repShardGet(lg); shardCache.set(lg, shard); }
                    const ts0 = Date.now();
                    /* LOCKED NOTE #666: fixed for good, do not review or change. See LOCKED-NOTES.md. */
                    sbRepAddBatchGames(shard, batch); touchedShards.set(lg, shard);
          const r = sbRepRepairBatch(batch, shard);
          st.counts.repaired = (Number(st.counts.repaired) || 0) + (r.repaired || 0);
          st.counts.mismatches = (Number(st.counts.mismatches) || 0) + (r.mismatches || 0);
          st.counts.insufficientGames = (Number(st.counts.insufficientGames) || 0) + (r.insufficient || 0);
          st.counts.marketsSkipped = (Number(st.counts.marketsSkipped) || 0) + (r.skipped || 0);
          st.counts.batchesRepaired = (Number(st.counts.batchesRepaired) || 0) + (r.dirty ? 1 : 0);
          batch._rep = { v: SB_REPAIR_VERSION, at: new Date().toISOString(), dirty: r.dirty, repaired: r.repaired, mismatches: r.mismatches, insufficient: r.insufficient, skipped: r.skipped };
          let out = null;
          try { out = JSON.stringify(batch); } catch (_eStr) { out = null; }
          cpuUsed += Date.now() - ts0;
          if (out && out.length <= LEARN_POST_MAX_BYTES) {
            try { await bucket.put(prefixR + id, out); st.counts.twinsWritten = (Number(st.counts.twinsWritten) || 0) + 1; }
            catch (_ePut) { st.counts.writeErrors = (Number(st.counts.writeErrors) || 0) + 1; st.lastError = "put_failed:" + id; }
          } else { never(); st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1; }
        }
        if (heavyHit) break;
      }
      if (st[cursorKey] >= st.queue.length) {
        if (isIndex) { st.phase = "repair"; st.repCursor = 0; }
        else { st.phase = "done"; st.finishedAt = new Date().toISOString(); }
      }
      outcome = isIndex ? "indexed" : "repaired";
    } catch (e) {
        outcome = "tick_error"; failed = true;
        if (st) {
          st.lastError = String(e && e.message || e);
          st.counts.tickErrors = (Number(st.counts.tickErrors) || 0) + 1;
        }
      } finally {
        if (!failed && turn === this.repTurn) for (const pair of touchedShards) {
          try { await this.state.storage.put("rep:idx/" + pair[0], pair[1]); } catch (eIdx) { failed = true; outcome = "tick_error"; if (st) st.lastError = "shard_write:" + String(eIdx && eIdx.message || eIdx); }
        }
        /* the same records again at the next tick; after five tries they are passed over, so one broken record never stops the rest */
        if (st && from) { st.again = failed ? (Number(st.again) || 0) + 1 : 0; if (failed && st.again <= 5) { st.phase = from[0]; st[from[1]] = from[2]; st.finishedAt = null; } }
        /* LOCKED NOTE #2210: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (st && counted && failed && st.again <= 5) st.counts = Object.assign(counted, st.counts.tickErrors ? { tickErrors: st.counts.tickErrors } : {});
      if (st && outcome !== "paced") {
        st.lastTickAt = Date.now();
        st.lastTickOutcome = outcome;
        nextAt = Math.max(nextAt, Date.now() + (cfg.enabled && cfg.userKey ? Math.max(SB_REPAIR_MIN_GAP_MS, cfg.gapMs || SB_REPAIR_GAP_MS) : SB_REPAIR_HEARTBEAT_MS));
        if (outcome === "done") nextAt = Math.max(nextAt, (Number(st.lastScanAt) || 0) + SB_REPAIR_RESCAN_MS);
        st.nextAlarmAt = nextAt;
        try { await this.repairPersist(); } catch (_ePersist) {}
      }
    }
  }
  async settlePersist() {
    await this.state.storage.put("settle_state", { cfg: this.settleCfg, st: this.settleSt });
  }
  settleSnapshot() {
    const cfg = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT;
    const st = this.settleSt && typeof this.settleSt === "object" ? this.settleSt : null;
    const now = Date.now();
    return {
      enabled: !!cfg.enabled, userKey: cfg.userKey || null, gapMs: cfg.gapMs || SB_SETTLE_GAP_MS,
      phase: st ? st.phase || "idle" : "idle",
      queueDepth: st && Array.isArray(st.queue) ? st.queue.length : 0,
      scanCursor: st ? Number(st.scanCursor) || 0 : 0,
      scanTotal: st && Array.isArray(st.scanIds) ? st.scanIds.length : 0,
      counts: st && st.counts && typeof st.counts === "object" ? st.counts : {},
      startedAt: st ? st.startedAt || null : null,
      finishedAt: st ? st.finishedAt || null : null,
      lastScanAt: st ? Number(st.lastScanAt) || 0 : 0,
      lastTickAt: st ? Number(st.lastTickAt) || 0 : 0,
      lastTickOutcome: st ? st.lastTickOutcome || null : null,
      lastError: st ? st.lastError || null : null,
      nextAlarmAt: st ? Number(st.nextAlarmAt) || 0 : 0,
      nextTickInMs: st && st.nextAlarmAt ? Math.max(0, (Number(st.nextAlarmAt) || 0) - now) : null,
      version: SB_SETTLE_VERSION
    };
  }
  async settleOp(body) {
    await this.ready;
    const mode = String(body.mode || "state");
    if (mode === "cfg") {
      const c = Object.assign({}, SB_SETTLE_DEFAULT, this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : {});
      if (body.enabled != null) { c.enabled = !!body.enabled; c.set = true; }
      if (body.userKey != null) {
        const uk = String(body.userKey);
        c.userKey = SB_SETTLE_USER_RE.test(uk) ? uk : null;
        /* LOCKED NOTE #810: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (this.settleCfg && c.userKey !== (this.settleCfg.userKey || null)) this.settleSt = sbSettleNewState();
        this.settleTurn = (this.settleTurn || 0) + 1;
      }
      if (body.gapMs != null) c.gapMs = Math.min(120000, Math.max(10000, Math.round(Number(body.gapMs) || SB_SETTLE_GAP_MS)));
      this.settleCfg = c;
      await this.settlePersist();
      let cur = null;
      try { cur = await this.state.storage.getAlarm(); } catch (_e) {}
      if (c.enabled && c.userKey && (cur == null || cur > Date.now() + 600000)) await this.state.storage.setAlarm(Date.now() + 1000);
      return this.json({ ok: true, settle: this.settleSnapshot() });
    }
    return this.json({ ok: true, settle: this.settleSnapshot() });
  }
  async settleScanStart(now0) {
    const cfg = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT;
    const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
    const turn = this.settleTurn, listed = await sbSettleListRecent(this.env.BRAIN_BUCKET, prefixB);
    if (turn !== this.settleTurn) return; /* the settings were changed while the list was read */
    const st = this.settleSt && typeof this.settleSt === "object" ? this.settleSt : sbSettleNewState();
    const leftWas = await this.state.storage.get("settle_left"), all = sbSettlePickScanIds(listed, st.openIds, Number(st.scannedThrough) || 0, leftWas), ids = all.slice(0, SB_SETTLE_SCAN_MAX_IDS), rest = all.slice(SB_SETTLE_SCAN_MAX_IDS, SB_SETTLE_SCAN_MAX_IDS + SB_SETTLE_LEFT_MAX_IDS);
    if (rest.length || Array.isArray(leftWas) && leftWas.length) await this.state.storage.put("settle_left", rest);
    st.lost = [];
    st.scanIds = ids;
    st.openNext = [];
    st.scanStartedAt = now0;
    st.scanCursor = 0;
    if (!Array.isArray(st.queue)) st.queue = [];
    if (!st.dead || typeof st.dead !== "object") st.dead = {};
    Object.keys(st.dead).forEach(function (k) { if (!(Number(st.dead[k]) > now0)) delete st.dead[k]; });
    st.phase = ids.length ? "scan" : "fetch";
    st.lastScanAt = now0;
    /* LOCKED NOTE #1714: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    st.startedAt = new Date(now0).toISOString();
    st.finishedAt = null; /* a new round is not finished */
    st.lastError = null;
    this.settleSt = st;
  }
  async settleScanStep(st, now0) {
    const cfg = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT;
    const bucket = this.env.BRAIN_BUCKET;
    const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
    const ids = Array.isArray(st.scanIds) ? st.scanIds : [];
    const byId = new Map((Array.isArray(st.queue) ? st.queue : []).map(function (q) { return [String(q.i), q]; }));
    let processed = 0, cpuUsed = 0, bytesLoaded = 0;
    while (processed < SB_SETTLE_SCAN_MAX_BATCHES && st.scanCursor < ids.length && cpuUsed < SB_SETTLE_SCAN_CPU_BUDGET_MS && bytesLoaded < SB_SETTLE_SCAN_BYTES_PER_TICK) {
      const id = String(ids[st.scanCursor] || "");
      st.scanCursor = (Number(st.scanCursor) || 0) + 1;
      processed++;
      if (!id) continue;
      st.counts.scanned = (Number(st.counts.scanned) || 0) + 1;
      let text = null;
      try { const obj = await bucket.get(prefixB + id); text = obj ? await obj.text() : null; }
      catch (_eGet) { text = null; }
      /* LOCKED NOTE #392: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      /* a record that could not be read now stays on the list */
      const lose = function (x) { if (!Array.isArray(st.lost)) st.lost = []; if (x && st.lost.length < 1000 && st.lost.indexOf(x) < 0) st.lost.push(x); };
      const later = function () { if (Array.isArray(st.openNext) && st.openNext.length < SB_SETTLE_OPEN_MAX_IDS) st.openNext.push(id); else lose(id); };
      /* LOCKED NOTE #809: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (!text) { later(); st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; continue; }
      /* LOCKED NOTE #1715: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      bytesLoaded += text.length;
      if (text.length > LEARN_POST_MAX_BYTES) { later(); st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1; continue; }
      const tp0 = Date.now();
      let batch = null;
      try { batch = JSON.parse(text); } catch (_eParse) { batch = null; }
      cpuUsed += Date.now() - tp0;
      if (!batch || typeof batch !== "object") { later(); st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; continue; }
      if (sbSettleStillOpen(batch, now0)) { if (Array.isArray(st.openNext) && st.openNext.length < SB_SETTLE_OPEN_MAX_IDS) st.openNext.push(id); else lose(id); }
      const c = sbSettleBatchCandidate(batch, now0);
      if (!c) continue;
      if (st.dead && Number(st.dead[c.i]) > now0) { st.counts.skippedDead = (Number(st.counts.skippedDead) || 0) + 1; continue; }
      const ex = byId.get(c.i);
      if (ex) { if (c.k && (!ex.k || c.k < ex.k)) ex.k = c.k; continue; }
      c.b = id;
      byId.set(c.i, c);
      st.queue.push(c);
      st.counts.candidates = (Number(st.counts.candidates) || 0) + 1;
    }
    st.queue.sort(function (a, b) { return ((Number(a.a) || 0) - (Number(b.a) || 0)) || ((Number(b.k) || 0) - (Number(a.k) || 0)); });
    if (st.queue.length > SB_SETTLE_QUEUE_CAP) {
      st.counts.droppedOverCap = (Number(st.counts.droppedOverCap) || 0) + (st.queue.length - SB_SETTLE_QUEUE_CAP);
      if (!Array.isArray(st.lost)) st.lost = [];
      for (const q of st.queue.slice(SB_SETTLE_QUEUE_CAP)) if (q.b && st.lost.length < 1000 && st.lost.indexOf(q.b) < 0) st.lost.push(q.b);
      st.queue.length = SB_SETTLE_QUEUE_CAP;
    }
    if (st.scanCursor >= ids.length) {
      st.phase = "fetch"; st.scanIds = [];
      if (Array.isArray(st.lost) && st.lost.length) {
        const was = await this.state.storage.get("settle_left");
        await this.state.storage.put("settle_left", [...new Set(st.lost.concat(Array.isArray(was) ? was : []))].slice(0, SB_SETTLE_LEFT_MAX_IDS));
        st.lost = [];
      }
      if (Array.isArray(st.openNext)) {
        st.openIds = st.openNext;
        st.openNext = [];
        st.scannedThrough = Number(st.scanStartedAt) || now0;
      }
    }
    return "scanned";
  }
  async settleFetchStep(st, now0, cfg) {
    const bucket = this.env.BRAIN_BUCKET;
    const prefixS = LEARN_V1_PREFIX + cfg.userKey + "/settle/";
    let fetched = 0, looked = 0;
    const seenThisTick = new Set();
    /* games that need no question any more go fast, but not without end in one turn */
    /* LOCKED NOTE #935: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    while (fetched < SB_SETTLE_MAX_EVENTS_PER_TICK && looked < 40 && Array.isArray(st.queue) && st.queue.length) {
      looked++;
      const ready = st.queue.findIndex(function (x) { return !x || !x.i || !(Number(x.n) > now0); });
      if (ready < 0) break;
      if (ready > 0) st.queue.unshift(st.queue.splice(ready, 1)[0]);
      const q = st.queue[0];
      if (!q || !q.i) { st.queue.shift(); continue; }
      if (seenThisTick.has(String(q.i))) break;
      seenThisTick.add(String(q.i));
      if ((Number(q.a) || 0) >= SB_SETTLE_ATTEMPT_MAX) {
        st.counts.gaveUp = (Number(st.counts.gaveUp) || 0) + 1;
        if (!st.dead || typeof st.dead !== "object") st.dead = {};
        st.dead[String(q.i)] = now0 + SB_SETTLE_DEAD_COOLDOWN_MS;
        st.queue.shift(); continue;
      }
      try {
        const existing = await bucket.get(prefixS + q.i);
        /* only a result that can be read and is of this game counts */
        let there = null; if (existing) { try { there = JSON.parse(await existing.text()); } catch (_eOld) { there = null; } }
        /* LOCKED NOTE #934: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (there && String(there.eventId) === String(q.i) && there.payload && typeof there.payload === "object") { if (!there.source || sbSettleSameGame(q, there.source, there.payload) && sbSettleGame(there.source, there.payload).scores.every(sbSettleWholeScore)) { st.queue.shift(); continue; } }
      } catch (_eHead) {}
      const r = await this.settleFetchEvent(q);
      st.counts.fetchAttempts = (Number(st.counts.fetchAttempts) || 0) + 1;
      if (r && r.ok) {
        const body = { v: SB_SETTLE_VERSION, at: new Date().toISOString(), source: r.source, league: q.l, eventId: q.i, payload: r.payload };
        let text = null;
        try { text = JSON.stringify(body); } catch (_eStr) { text = null; }
        if (!text || text.length > SB_SETTLE_PAYLOAD_MAX_BYTES) {
          st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1;
          sbSettleRetryLater(q, "too_large", now0);
        } else {
          try { await bucket.put(prefixS + q.i, text); st.counts.staged = (Number(st.counts.staged) || 0) + 1; st.queue.shift(); }
          catch (_ePut) { st.counts.writeErrors = (Number(st.counts.writeErrors) || 0) + 1; st.lastError = "put_failed:" + q.i; sbSettleRetryLater(q, "put_failed", now0); }
        }
      } else {
        st.counts.fetchErrors = (Number(st.counts.fetchErrors) || 0) + 1;
        sbSettleRetryLater(q, r && r.reason, now0);
        st.queue.push(st.queue.shift());
        if (r && r.reason) st.lastError = String(r.reason).slice(0, 200);
      }
      fetched++;
    }
    if (!st.queue.length) { st.phase = "done"; st.finishedAt = new Date().toISOString(); }
    return fetched ? "fetched" : looked ? "looked" : "fetch_idle";
  }
  settleOnlyThis(q, r) { return r && r.ok && !sbSettleSameGame(q, r.source, r.payload) ? { ok: false, reason: "other_game" } : r; }
  async settleFetchEvent(q) {
    const id = String(q.i);
    const espnSlug = sbSettleEspnSlug(q.l);
    if (espnSlug) {
      const rEspn = this.settleOnlyThis(q, await this.settleFetchEspn(espnSlug, id));
      if (rEspn && rEspn.ok) return rEspn;
      const rSr = this.settleOnlyThis(q, await this.settleFetchSr(id));
      if (rSr && rSr.ok) return rSr;
      if (rSr && /not_final/.test(String(rSr.reason || ""))) return rSr;
      return (rEspn && rEspn.reason) ? rEspn : rSr;
    }
    const rSrOnly = this.settleOnlyThis(q, await this.settleFetchSr(id));
    if (rSrOnly && rSrOnly.ok) return rSrOnly;
    return rSrOnly || { ok: false, reason: "no_source" };
  }
  async settleFetchSr(id) {
    if (!/^\d+$/.test(id)) return { ok: false, reason: "sr_non_numeric" };
    let res = null, text = "";
    try {
      const ctl = new AbortController();
      const to = setTimeout(function () { try { ctl.abort(); } catch (_e) {} }, 10000);
      try { res = await fetch(SB_SR_GISMO_BASE + "match_info/" + encodeURIComponent(id), { headers: { "Accept": "application/json" }, signal: ctl.signal }); }
      finally { clearTimeout(to); }
      if (!res || !res.ok) return { ok: false, reason: "sr_http_" + (res ? res.status : 0) };
      text = await res.text();
    } catch (e) {
      return { ok: false, reason: "sr_error:" + String(e && e.message || e).slice(0, 120) };
    }
    let j = null;
    try { j = text ? JSON.parse(text) : null; } catch (_e) { return { ok: false, reason: "sr_parse" }; }
    const data = j && j.doc && j.doc[0] && j.doc[0].data || null;
    const m = data && (data.match || data) || null;
    if (!m || !m.teams || !m.teams.home || !m.teams.away) return { ok: false, reason: "sr_no_match" };
    const ms = String(m.matchstatus || "");
    const sid = Number(m.status && m.status._id);
    if (!(ms === "result" || sid === 100 || sid === 110 || sid === 120)) return { ok: false, reason: "sr_not_final" };
    const r = m.result || {};
    /* LOCKED NOTE #2197: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (![r.home, r.away].every(sbSettleWholeScore)) return { ok: false, reason: "sr_no_score" };
    return { ok: true, source: "sportradar", payload: m };
  }
  async settleFetchEspn(slug, id) {
    if (!/^\d+$/.test(id)) return { ok: false, reason: "espn_non_numeric" };
    let res = null, text = "";
    try {
      const ctl = new AbortController();
      const to = setTimeout(function () { try { ctl.abort(); } catch (_e) {} }, 10000);
      try { res = await fetch("https://site.api.espn.com/apis/site/v2/sports/basketball/" + slug + "/summary?event=" + encodeURIComponent(id), { headers: { "Accept": "application/json" }, signal: ctl.signal }); }
      finally { clearTimeout(to); }
      if (!res || !res.ok) return { ok: false, reason: "espn_http_" + (res ? res.status : 0) };
      text = await res.text();
    } catch (e) {
      return { ok: false, reason: "espn_error:" + String(e && e.message || e).slice(0, 120) };
    }
    let j = null;
    try { j = text ? JSON.parse(text) : null; } catch (_e) { return { ok: false, reason: "espn_parse" }; }
    const comp = j && j.header && j.header.competitions && j.header.competitions[0] || null;
    if (!comp) return { ok: false, reason: "espn_no_comp" };
    const t = comp.status && comp.status.type || null;
    if (!(t && (t.completed || t.state === "post"))) return { ok: false, reason: "espn_not_final" };
    const cs = Array.isArray(comp.competitors) ? comp.competitors : [];
    if (cs.length < 2 || ![cs[0].score, cs[1].score].every(sbSettleWholeScore)) return { ok: false, reason: "espn_no_score" };
    return { ok: true, source: "espn", payload: comp };
  }
  async settleTick() {
    const now0 = Date.now();
    let _mm = null;
    try { _mm = await bbMaintRead(this.env); } catch (_mfE) { _mm = { state: "unavailable", reason: "flag_read_failed" }; }
    if (!_mm || _mm.state !== "disabled") { if (this.settleSt && typeof this.settleSt === "object") this.settleSt.nextAlarmAt = now0 + SB_SETTLE_HEARTBEAT_MS; return; }
    const cfg = Object.assign({}, SB_SETTLE_DEFAULT, this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : {});
    this.settleCfg = cfg;
    const active = !!(cfg.enabled && cfg.userKey && this.env && this.env.BRAIN_BUCKET);
    const gap = active ? Math.max(10000, Math.min(cfg.gapMs || SB_SETTLE_GAP_MS, 120000)) : SB_SETTLE_HEARTBEAT_MS;
    let nextAt = now0 + gap;
    let outcome = "ok";
    let st = this.settleSt && typeof this.settleSt === "object" ? this.settleSt : null;
    sbSettleSoundState(st);
    try {
      if (!active) { outcome = "disabled"; return; }
      if (!st) st = this.settleSt = sbSettleNewState();
      if (st.phase !== "scan" && st.lastTickAt && now0 - Number(st.lastTickAt) < gap) {
        outcome = "paced";
        nextAt = Number(st.lastTickAt) + gap;
        return;
      }
      if ((st.phase === "idle" || st.phase === "done" || st.phase === "fetch") && now0 - (Number(st.lastScanAt) || 0) >= (st.phase === "idle" ? 0 : SB_SETTLE_RESCAN_MS)) {
        await this.settleScanStart(now0);
        outcome = "scanned";
        return;
      }
      if (st.phase === "scan") {
        /* Design: a finished game never waits for the reading of the records. */
        /* LOCKED NOTE #200: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (Array.isArray(st.queue) && st.queue.length) { await this.settleFetchStep(st, now0, cfg); st.phase = "scan"; }
        outcome = await this.settleScanStep(st, now0);
        return;
      }
      if (st.phase === "fetch") {
        outcome = await this.settleFetchStep(st, now0, cfg);
        return;
      }
      outcome = "done";
    } catch (e) {
      outcome = "tick_error";
      if (st) {
        st.lastError = String(e && e.message || e);
        st.counts.tickErrors = (Number(st.counts.tickErrors) || 0) + 1;
      }
    } finally {
      if (st) {
        if (outcome !== "paced") st.lastTickAt = Date.now();
        st.lastTickOutcome = outcome;
        nextAt = Math.max(nextAt, Date.now() + (st.phase === "scan" ? Math.max(30000, Math.min(gap, 12000)) : gap));
        if (outcome === "done") nextAt = Math.max(nextAt, (Number(st.lastScanAt) || 0) + SB_SETTLE_RESCAN_MS);
        if (st.phase === "fetch" && Array.isArray(st.queue) && st.queue.length) {
          const soonest = st.queue.reduce(function (m, x) { return Math.min(m, Number(x && x.n) || 0); }, Infinity);
          nextAt = Math.max(nextAt, Math.min(soonest, (Number(st.lastScanAt) || 0) + SB_SETTLE_RESCAN_MS));
        }
        st.nextAlarmAt = nextAt;
        try { await this.settlePersist(); } catch (_ePersist) {}
      }
    }
  }
}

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
  /* LOCKED NOTE #1708: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const known = list.find(function (x) { return g.gid != null && x[3] != null ? String(x[3]) === String(g.gid) : Number(x[0]) === Number(g.ts); });
  if (known) { known[1] = g.scored; known[2] = g.allowed; }
  /* a game stands in as many records as it was predicted: it counts once */
  /* LOCKED NOTE #357: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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
    /* LOCKED NOTE #807: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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
  /* LOCKED NOTE #2212: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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
/* LOCKED NOTE #2458: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* a turn that comes after nobody waits any more is given back at once */
    if (payload && payload.op === "lease") Promise.resolve(answer).then(async function (rr) { if (!gone) return; const jj = await rr.json(); if (jj && jj.status === "granted") await ask({ op: "report", key: payload.key, kind: payload.kind }); }).catch(function () {});
    r = await Promise.race([answer, late]);
    /* LOCKED NOTE #1403: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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
__name(sbGateFetch, "sbGateFetch");


function sbRetryAfterSecs(out) {
  let ra = null;
  try { ra = sbParseRetryAfter(out && out.res && out.res.headers ? out.res.headers.get("retry-after") : null); } catch (_e) { ra = null; }
  if (ra == null) {
    try {
      const j = out && out.text ? JSON.parse(out.text) : null;
      const v = j && (j.retryAfter != null ? j.retryAfter : j.retry_after);
      if (v != null) { const n = Number(v); if (isFinite(n) && n > 0) ra = n * 1000; }
    } catch (_e) {}
  }
  return ra == null ? SB_GATE_DEFAULT_COOLDOWN_MS / 1000 : Math.min(SB_GATE_MAX_COOLDOWN_MS / 1000, Math.max(1, Math.round(ra / 1000)));
}
__name(sbRetryAfterSecs, "sbRetryAfterSecs");

var sbUpstreamActive = 0;
var sbUpstreamQueue = [];

function sbSleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
__name(sbSleep, "sbSleep");
/* LOCKED INPUT sbParseUpstream: owner order, do not change. */
function sbParseUpstream(out) {
  let data = null, parseErr = null;
  try { data = out && out.text ? JSON.parse(out.text) : null; } catch (e) { parseErr = String(e && e.message || e); }
  data = sbNormalizeEnvelope(data);
  const biz = data && data.bizCode != null ? Number(data.bizCode) : null;
  const rateLimited = !!out && (out.status === 429 || biz === 19411 || /rate limit exceeded/i.test(out.text || ""));
  return { data: data, biz: biz, rateLimited: rateLimited, parseErr: parseErr };
}
/* END LOCKED INPUT */
function sbNormalizeEnvelope(d) {
  if (d && typeof d === "object" && !Array.isArray(d) && d.bizCode == null && d.ok === true && d.data != null) return d.data;
  return d;
}
__name(sbNormalizeEnvelope, "sbNormalizeEnvelope");


var BB_SPORTY_BASE = "https://www.sportybet.com/api/ng/factsCenter/";
function sbCacheBuster() { return Math.floor(Date.now() / 60000); }
var BB_SPORTY_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36",
  "Accept": "application/json, text/plain, */*",
  "Accept-Language": "en-NG,en;q=0.9",
  "Referer": "https://www.sportybet.com/ng/sport/basketball",
  "Origin": "https://www.sportybet.com",
  "clientid": "web",
  "operid": "2",
  "platform": "web",
  "Sec-Fetch-Site": "same-origin",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Dest": "empty"
};
var BB_TENNIS_READ_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  "Accept": "application/json",
  "Referer": "https://www.sportybet.com/ng/",
  "clientid": "web",
  "operid": "2",
  "platform": "web"
};
var BB_SPORTY_CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, X-Engine-Call-Site",
  "Access-Control-Max-Age": "86400",
  "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing"
};
var SB_UP_TIMEOUT_MS = 8e3;
var SB_BOOK_TIMEOUT_MS = 1e4;

var SB_LIST_FRESH_MS = 9e5;
var SB_EVENT_FRESH_MS = 6e5;
var SB_STALE_MS = 216e5;
var SB_CACHE_PREFIX = "sporty/v1/";
var sbInflight = new Map();

async function sbReadText(res, ms) {
  let timer = null;
  const guard = new Promise(function(_res, rej) {
    timer = setTimeout(function() {
      rej(new Error("body_read_timeout"));
    }, ms);
  });
  try {
    return await Promise.race([res.text(), guard]);
  } finally {
    if (timer)
      clearTimeout(timer);
  }
}
__name(sbReadText, "sbReadText");

/* a read that breaks off is tried again and then is an error: it is never an empty file, which the next save would write over the real one */
/* LOCKED NOTE #423: fixed for good, do not review or change. See LOCKED-NOTES.md. */
async function bbReadJson(B, key) {
  for (let i = 0; ; i++) {
    try { const o = await B.get(key), text = o ? await o.text() : ""; return text ? JSON.parse(text) : null; /* LOCKED NOTE #2198: fixed for good, do not review or change. See LOCKED-NOTES.md. */ }
    catch (e) { if (i >= 2) throw e; }
  }
}
async function sbCacheGet(env, key) {
  if (!env || !env.BRAIN_BUCKET)
    return null;
  try {
    const o = await env.BRAIN_BUCKET.get(key);
    if (!o)
      return null;
    const text = await o.text();
    const at = Number(o.customMetadata && o.customMetadata.at || 0) || 0;
    const live = String(o.customMetadata && o.customMetadata.live || "0") === "1";
    return { text, at, live };
  } catch (_e) {
    return null;
  }
}
__name(sbCacheGet, "sbCacheGet");
async function sbCachePut(env, key, text, live) {
  if (!env || !env.BRAIN_BUCKET)
    return "no-env";
  try {
    await env.BRAIN_BUCKET.put(key, text, {
      httpMetadata: { contentType: "application/json; charset=utf-8" },
      customMetadata: { at: String(Date.now()), live: live ? "1" : "0" }
    });
    return "written";
  } catch (_e) {
    return "write-failed";
  }
}
__name(sbCachePut, "sbCachePut");
function sbCacheHeaders(state, ageMs, extra) {
  const h = {
    "X-Sporty-Cache": state,
    "X-BB-Cache": state === "hit" ? "HIT" : "MISS",
    "X-Sporty-Cache-Age": String(Math.max(0, Math.round((ageMs || 0) / 1e3))),
    "X-Cache": state === "hit" ? "HIT" : state === "stale" ? "STALE" : "MISS",
    "X-Cache-Age": String(Math.max(0, Math.round((ageMs || 0) / 1e3)))
  };
  if (state === "stale")
    h["X-Sporty-Stale"] = "1";
  return Object.assign(h, extra || {});
}
__name(sbCacheHeaders, "sbCacheHeaders");
function sbTimingHeaders(diag) {
  const d = diag || {};
  const h = {};
  const source = d.source || (d.cached ? "cache" : (d.gateStatus ? "worker_gate" : "sportybet"));
  h["X-Sporty-Upstream"] = String(source);
  if (d.reason != null) h["X-Sporty-Upstream-Reason"] = String(d.reason);
  if (d.upstreamHttpStatus != null || d.upstreamStatus != null) h["X-Sporty-Upstream-Status"] = String(d.upstreamHttpStatus != null ? d.upstreamHttpStatus : d.upstreamStatus);
  if (d.upstreamRequestStartEpochMs != null) h["X-Sporty-Upstream-Request-Start"] = String(d.upstreamRequestStartEpochMs);
  if (d.upstreamResponseEndEpochMs != null) h["X-Sporty-Upstream-Response-End"] = String(d.upstreamResponseEndEpochMs);
  if (d.upstreamDurationMs != null) h["X-Sporty-Upstream-Duration"] = String(d.upstreamDurationMs);
  if (d.upstreamAttempts != null) h["X-Sporty-Upstream-Attempts"] = String(d.upstreamAttempts);
  if (d.sincePreviousStartMs != null) h["X-Sporty-Since-Previous-Start-Ms"] = String(d.sincePreviousStartMs);
  if (d.sincePreviousResponseEndMs != null) h["X-Sporty-Since-Previous-Response-End-Ms"] = String(d.sincePreviousResponseEndMs);
  if (d.appCode != null) h["X-Sporty-Biz-Code"] = String(d.appCode);
  if (d.gateStatus != null) h["X-Sporty-Gate-Status"] = String(d.gateStatus);
  if (d.gateWaitMs != null) h["X-Sporty-Gate-Wait-Ms"] = String(d.gateWaitMs);
  if (d.cacheStatus != null) h["X-Sporty-Cache"] = String(d.cacheStatus);
  if (d.requestId) h["X-Request-Id"] = String(d.requestId);
  const timing = [];
  if (d.gateWaitMs != null && Number.isFinite(Number(d.gateWaitMs))) timing.push("gate;dur=" + Math.max(0, Number(d.gateWaitMs)));
  if (d.upstreamDurationMs != null && Number.isFinite(Number(d.upstreamDurationMs))) timing.push("sportybet;dur=" + Math.max(0, Number(d.upstreamDurationMs)));
  if (timing.length) h["Server-Timing"] = timing.join(", ");
  return h;
}
__name(sbTimingHeaders, "sbTimingHeaders");
function bbSportyJson(obj, status, extra) {
  const diagHeaders = obj && obj._diag ? sbTimingHeaders(obj._diag) : {};
  return new Response(JSON.stringify(obj), { status, headers: Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, BB_SPORTY_CORS, diagHeaders, extra || {}) });
}
__name(bbSportyJson, "bbSportyJson");
var SB_BOOK_URL = "https://www.sportybet.com/api/ng/orders/share";
var SB_BOOK_HEADERS = {
  "Content-Type": "application/json",
  "Accept": "application/json",
  "clientid": "web",
  "operid": "2",
  "platform": "web",
  "User-Agent": "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Mobile Safari/537.36"
};
function bbBookJson(obj, status, extra) {
  const diagHeaders = obj && obj._diag ? sbTimingHeaders(obj._diag) : {};
  return new Response(JSON.stringify(obj), { status, headers: Object.assign({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing"
  }, diagHeaders, extra || {}) });
}
__name(bbBookJson, "bbBookJson");
function bbBookReason(bizCode, message) {
  const m = String(message || "").toLowerCase();
  if (bizCode === 1e4)
    return "ok";
  /* LOCKED NOTE #1148: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (bizCode === 19411 || /too many (requests|attempts)|rate.?limit|too frequent|slow down/.test(m)) /* before the word "limit" of a stake */
    return "rate_limited";
  /* LOCKED NOTE #1114: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (/login|auth|token|session/.test(m)) /* first: "invalid token" is no wrong selection */
    return "auth_required";
  /* LOCKED NOTE #2255: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (/\bevent\b.*\bend(s|ed)?\b|finished|result/.test(m))
    return "event_finished";
  if (/odds|price|change/.test(m))
    return "odds_changed";
  if (/suspend|closed|not open|inactive/.test(m))
    return "market_suspended";
  if (/stake|amount|limit|maximum|minimum/.test(m))
    return "stake_limit";
  if (/not exist|invalid|not found|unknown/.test(m))
    return "selection_not_found";
  return "upstream_rejected";
}
__name(bbBookReason, "bbBookReason");
var MAX_BOOK_SELECTIONS = 50;
function bbBookField(v, max) { const s = typeof v === "string" ? v.trim() : typeof v === "number" && Number.isFinite(v) ? String(v) : ""; return s.length <= max && /^[\w:.=|&+\-]*$/.test(s) ? s : ""; }
async function bbSportyBookRoute(request, env) {
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: {
      "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Expose-Headers": "X-Sporty-Upstream, X-Sporty-Upstream-Reason, X-Sporty-Upstream-Status, X-Sporty-Upstream-Request-Start, X-Sporty-Upstream-Response-End, X-Sporty-Upstream-Duration, X-Sporty-Upstream-Attempts, X-Sporty-Since-Previous-Start-Ms, X-Sporty-Since-Previous-Response-End-Ms, X-Sporty-Biz-Code, X-Sporty-Gate-Status, X-Sporty-Gate-Wait-Ms, X-Sporty-Cache, X-Request-Id, Server-Timing"
    } });
  }
  if (request.method !== "POST") return bbBookJson({ error: "method_not_allowed" }, 405);
  if (Number(request.headers.get("Content-Length") || 0) > 65536) return bbBookJson({ error: "body_too_large" }, 413);
  let body;
  try { const t = await request.text(); if (t.length > 65536) return bbBookJson({ error: "body_too_large" }, 413); body = JSON.parse(t); } catch (_e) { return bbBookJson({ error: "invalid_json" }, 400); }
  if (!body || typeof body !== "object" || !Array.isArray(body.selections)) return bbBookJson({ error: "missing_selections" }, 400);
  const sels = body.selections;
  if (sels.length < 1 || sels.length > MAX_BOOK_SELECTIONS) return bbBookJson({ error: "selections_must_be_1_to_" + MAX_BOOK_SELECTIONS }, 400);
  const cleaned = [];
  for (let i = 0; i < sels.length; i++) {
    const s = sels[i];
    if (!s || typeof s !== "object") return bbBookJson({ error: "invalid_selection_at_index_" + i }, 400);
    let eventId = bbBookField(s.eventId, 60);
    const marketId = bbBookField(s.marketId, 40);
    const outcomeId = bbBookField(s.outcomeId, 80);
    const specifier = bbBookField(s.specifier, 200);
    /* LOCKED NOTE #670: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (s.specifier != null && String(s.specifier).trim() !== specifier) return bbBookJson({ error: "selection_" + i + "_bad_specifier" }, 400);
    if (!eventId || !marketId || !outcomeId) return bbBookJson({ error: "selection_" + i + "_missing_required_field" }, 400);
    if (/^\d+$/.test(eventId)) eventId = "sr:match:" + eventId;
    const sel = { eventId, marketId, outcomeId, specifier };
    if (s.productId != null && String(s.productId) !== "") { const pid = bbBookField(s.productId, 40); if (!pid || String(s.productId).trim() !== pid) return bbBookJson({ error: "selection_" + i + "_bad_product" }, 400); sel.productId = pid; }
    cleaned.push(sel);
  }
  const requestId = sbReqId();
  const payload = JSON.stringify({ selections: cleaned });
  const bookKey = "book:" + requestId;
  const out = await sbGateFetch(env, bookKey, SB_BOOK_URL, SB_BOOK_TIMEOUT_MS, "book", SB_BOOK_HEADERS, SB_USER_MAX_WAIT_MS, { method: "POST", body: payload });
  const diag = sbDiag({ route: "/sporty/book", upstream: SB_BOOK_URL, source: out.source || (out.gate === "unavailable" ? "worker_gate" : "sportybet"), upstreamStatus: out.status, upstreamHttpStatus: out.status, appCode: out.appCode, contentType: out.contentType, durationMs: out.upstreamDurationMs, upstreamRequestStartEpochMs: out.upstreamRequestStartEpochMs, upstreamResponseEndEpochMs: out.upstreamResponseEndEpochMs, upstreamDurationMs: out.upstreamDurationMs, upstreamAttempts: out.upstreamAttempts, previousUpstreamRequestStartEpochMs: out.previousUpstreamRequestStartEpochMs, previousUpstreamResponseEndEpochMs: out.previousUpstreamResponseEndEpochMs, previousUpstreamRoute: out.previousUpstreamRoute, sincePreviousStartMs: out.sincePreviousStartMs, sincePreviousResponseEndMs: out.sincePreviousResponseEndMs, upstreamAttemptDetails: out.upstreamAttemptDetails, gateStatus: out.gateStatus || out.gate, gateWaitMs: out.gateWaitMs, gateError: out.gateError, reportError: out.gateError, retryAfterSec: out.retryAfterSec, requestId: requestId, cacheStatus: "miss" });
  if (out.gate === "unavailable") { diag.reason = "gate_unavailable"; return bbBookJson({ ok: false, error: "gate_unavailable", detail: out.error, requestId: requestId, _diag: diag }, 503); }
  if (out.gate === "cooldown" || out.gate === "busy") { diag.reason = "gate_" + out.gate; return bbBookJson({ ok: false, error: "rate_limited", reason: out.gate, detail: out.gateReason || null, retryAfter: out.retryAfterSec, requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 1) }); }
  if (!out.res) { diag.reason = "upstream_fetch_failed"; return bbBookJson({ ok: false, error: "upstream_fetch_failed", detail: out.error || "no_response", requestId: requestId, _diag: diag }, 502); }
  let data = null;
  try { data = JSON.parse(out.text); } catch (_e) {}
  if (!data) { diag.reason = "invalid_json"; return bbBookJson({ ok: false, error: "upstream_not_json", bizCode: null, requestId: requestId, _diag: diag }, 502); }
  const bizCode = data.bizCode != null ? Number(data.bizCode) : null;
  const message = data.message != null ? String(data.message) : "";
  if (out.status === 429 || bizCode === 19411 || bizCode !== 10000 && bbBookReason(bizCode, message) === "rate_limited" || /rate limit exceeded/i.test(out.text || "")) {
    diag.reason = "rate_limited";
    return bbBookJson({ ok: false, error: "rate_limited", reason: "upstream_19411", bizCode: data && data.bizCode != null ? Number(data.bizCode) : null, upstreamStatus: out.status, retryAfter: out.retryAfterSec, upstreamBody: String(out.text || "").slice(0, 200), requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || SB_GATE_DEFAULT_COOLDOWN_MS / 1000) });
  }
  /* LOCKED NOTE #994: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (bizCode === 10000 && data.data && typeof data.data.shareCode === "string" && data.data.shareCode.trim()) {
    return bbBookJson({ ok: true, bizCode: 10000, message: "Success", data: { shareCode: data.data.shareCode.trim(), shareURL: [data.data.shareURL, data.data.shareUrl].find((x) => typeof x === "string" && x) || "" }, requestId: requestId, _diag: diag }, 200);
  }
  /* LOCKED NOTE #671: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const status = out.res.ok && bizCode !== 10000 ? 422 : 502;
  return bbBookJson({ ok: false, error: message || "upstream_error", reason: bizCode === 10000 ? "missing_share_code" : bbBookReason(bizCode, message), bizCode, selections: cleaned.length, requestId: requestId, _diag: diag }, status);
}
__name(bbSportyBookRoute, "bbSportyBookRoute");
var SB_BOOKING_URL = "https://www.sportybet.com/api/ng/orders/share/";
async function bbSportyBookingRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  const code = String(url.searchParams.get("code") || "").toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(code)) return bbSportyJson({ bizCode: 50200, error: "bad_code", hint: "code must be 4-12 alphanumeric chars" }, 400);
  const requestId = sbReqId();
  const upstream = SB_BOOKING_URL + encodeURIComponent(code);
  const out = await sbGateFetch(env, "booking:" + code, upstream, SB_UP_TIMEOUT_MS, "book", BB_SPORTY_HEADERS, SB_USER_MAX_WAIT_MS);
  const diag = sbDiag({ route: "/sporty/booking", upstream: upstream, source: out.source || (out.gate === "unavailable" ? "worker_gate" : "sportybet"), upstreamStatus: out.status, upstreamHttpStatus: out.status, appCode: out.appCode, contentType: out.contentType, durationMs: out.upstreamDurationMs, upstreamRequestStartEpochMs: out.upstreamRequestStartEpochMs, upstreamResponseEndEpochMs: out.upstreamResponseEndEpochMs, upstreamDurationMs: out.upstreamDurationMs, upstreamAttempts: out.upstreamAttempts, previousUpstreamRequestStartEpochMs: out.previousUpstreamRequestStartEpochMs, previousUpstreamResponseEndEpochMs: out.previousUpstreamResponseEndEpochMs, previousUpstreamRoute: out.previousUpstreamRoute, sincePreviousStartMs: out.sincePreviousStartMs, sincePreviousResponseEndMs: out.sincePreviousResponseEndMs, upstreamAttemptDetails: out.upstreamAttemptDetails, gateStatus: out.gateStatus || out.gate, gateWaitMs: out.gateWaitMs, gateError: out.gateError, reportError: out.gateError, retryAfterSec: out.retryAfterSec, requestId: requestId, cacheStatus: "miss" });
  if (out.gate === "unavailable") { diag.reason = "gate_unavailable"; return bbSportyJson({ ok: false, error: "gate_unavailable", detail: out.error, requestId: requestId, _diag: diag }, 503); }
  if (out.gate === "cooldown" || out.gate === "busy") { diag.reason = "gate_" + out.gate; return bbSportyJson({ ok: false, error: "rate_limited", reason: out.gate, retryAfter: out.retryAfterSec, requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || 1) }); }
  if (!out.res) { diag.reason = "upstream_fetch_failed"; return bbSportyJson({ bizCode: 50200, error: "upstream_fetch_failed: " + String(out.error || "no_response"), requestId: requestId, _diag: diag }, 502); }
  let data = null;
  try { data = JSON.parse(out.text); } catch (_e) {}
  const isRateLimited = out.status === 429 || (data && Number(data.bizCode) === 19411) || /rate limit exceeded/i.test(out.text || "");
  if (isRateLimited) {
    diag.reason = "rate_limited";
    return bbSportyJson({ ok: false, error: "rate_limited", reason: "upstream_19411", bizCode: data && data.bizCode != null ? Number(data.bizCode) : null, upstreamStatus: out.status, retryAfter: out.retryAfterSec, upstreamBody: String(out.text || "").slice(0, 200), requestId: requestId, _diag: diag }, 429, { "Retry-After": String(out.retryAfterSec || SB_GATE_DEFAULT_COOLDOWN_MS / 1000) });
  }
  if (!out.res.ok || !data) {
    diag.reason = !out.res.ok ? "upstream_http_" + out.status : "invalid_json";
    return bbSportyJson({ bizCode: 50200, error: "upstream " + out.status + ": " + String(out.text || "").slice(0, 300), requestId: requestId, _diag: diag }, 502);
  }
  /* LOCKED NOTE #602: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return bbSportyJson(Object.assign({}, data, { requestId: requestId, _diag: diag }), 200);
}
__name(bbSportyBookingRoute, "bbSportyBookingRoute");

function sbReqId() {
  try { return crypto.randomUUID(); }
  catch (_e) { return "req-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10); }
}
function sbDiag(o) {
  return {
    route: o.route,
    upstream: o.upstream,
    source: o.source == null ? null : o.source,
    upstreamStatus: o.upstreamStatus == null ? null : o.upstreamStatus,
    upstreamHttpStatus: o.upstreamHttpStatus == null ? (o.upstreamStatus == null ? null : o.upstreamStatus) : o.upstreamHttpStatus,
    appCode: o.appCode == null ? (o.upstreamAppCode == null ? null : o.upstreamAppCode) : o.appCode,
    contentType: o.contentType == null ? null : o.contentType,
    durationMs: o.durationMs == null ? null : o.durationMs,
    upstreamRequestStartEpochMs: o.upstreamRequestStartEpochMs == null ? null : o.upstreamRequestStartEpochMs,
    upstreamResponseEndEpochMs: o.upstreamResponseEndEpochMs == null ? null : o.upstreamResponseEndEpochMs,
    upstreamDurationMs: o.upstreamDurationMs == null ? null : o.upstreamDurationMs,
    upstreamAttempts: o.upstreamAttempts == null ? 0 : o.upstreamAttempts,
    previousUpstreamRequestStartEpochMs: o.previousUpstreamRequestStartEpochMs == null ? null : o.previousUpstreamRequestStartEpochMs,
    previousUpstreamResponseEndEpochMs: o.previousUpstreamResponseEndEpochMs == null ? null : o.previousUpstreamResponseEndEpochMs,
    previousUpstreamRoute: o.previousUpstreamRoute == null ? null : o.previousUpstreamRoute,
    sincePreviousStartMs: o.sincePreviousStartMs == null ? null : o.sincePreviousStartMs,
    sincePreviousResponseEndMs: o.sincePreviousResponseEndMs == null ? null : o.sincePreviousResponseEndMs,
    upstreamAttemptDetails: Array.isArray(o.upstreamAttemptDetails) ? o.upstreamAttemptDetails : [],
    gateStatus: o.gateStatus == null ? null : o.gateStatus,
    gateWaitMs: o.gateWaitMs == null ? null : o.gateWaitMs,
    gateError: o.gateError == null ? null : o.gateError,
    reportError: o.reportError == null ? null : o.reportError,
    cacheStatus: o.cacheStatus == null ? (o.cached ? (o.stale ? "stale" : "hit") : null) : o.cacheStatus,
    serverTiming: o.serverTiming == null ? ((o.gateWaitMs != null || o.upstreamDurationMs != null) ? [o.gateWaitMs != null ? "gate;dur=" + Math.max(0, Number(o.gateWaitMs) || 0) : null, o.upstreamDurationMs != null ? "sportybet;dur=" + Math.max(0, Number(o.upstreamDurationMs) || 0) : null].filter(Boolean).join(", ") : null) : o.serverTiming,
    retryAfterSec: o.retryAfterSec == null ? null : o.retryAfterSec,
    retries: o.retries || 0,
    requestId: o.requestId,
    requestTrace: o.requestTrace == null ? null : o.requestTrace,
    reason: o.reason == null ? null : o.reason,
    cached: !!o.cached,
    stale: !!o.stale,
    ageMs: o.ageMs == null ? 0 : o.ageMs,
    staleAgeMs: o.staleAgeMs == null ? null : o.staleAgeMs,
    upstreamBody: o.upstreamBody == null ? null : o.upstreamBody
  };
}
/* LOCKED INPUT sbFetchWithBackoff: owner order, do not change. */
async function sbFetchWithBackoff(upstream, headers, ms, maxRetries, init) {
  const max = maxRetries == null ? 0 : maxRetries;
  let attempt = 0, lastErr = null, timedOut = false;
  const attempts = [];
  const requestInit = init && typeof init === "object" ? init : {};
  const method = String(requestInit.method || "GET").toUpperCase();
  while (attempt <= max) {
    const ctl = new AbortController();
    const requestStartEpochMs = Date.now();
    const timer = setTimeout(function () { try { ctl.abort(); } catch (_e) {} }, ms);
    try {
      const requestUrl = (method === "GET" || method === "HEAD") ? (upstream + (upstream.indexOf("?") >= 0 ? "&" : "?") + "_t=" + sbCacheBuster()) : upstream;
      const opts = Object.assign({}, requestInit, { headers: headers, cf: { cacheTtl: 0 }, signal: ctl.signal });
      const res = await fetch(requestUrl, opts);
      const text = await sbReadText(res, ms);
      const responseEndEpochMs = Date.now();
      const contentType = res.headers.get("content-type") || "";
      attempts.push({ attempt: attempt + 1, requestStartEpochMs: requestStartEpochMs, responseEndEpochMs: responseEndEpochMs, durationMs: responseEndEpochMs - requestStartEpochMs, httpStatus: res.status });
      const result = { res: res, text: text, contentType: contentType, status: res.status, retries: attempt, error: null, timedOut: false,
        upstreamRequestStartEpochMs: attempts[0].requestStartEpochMs, upstreamResponseEndEpochMs: responseEndEpochMs,
        upstreamDurationMs: responseEndEpochMs - attempts[0].requestStartEpochMs, upstreamAttempts: attempts.length, upstreamAttemptDetails: attempts };
      let biz = null;
      try { biz = text ? JSON.parse(text).bizCode : null; } catch (_e) {}
      const rateLimited = res.status === 429 || Number(biz) === 19411 || /rate limit exceeded/i.test(text || "");
      const retryable = !rateLimited && res.status >= 500;
      if (retryable && attempt < max) {
        attempt++;
        await sbSleep(1000);
        continue;
      }
      return result;
    } catch (e) {
      lastErr = String(e && e.message || e);
      timedOut = /abort|timeout/i.test(lastErr);
      const responseEndEpochMs = Date.now();
      attempts.push({ attempt: attempt + 1, requestStartEpochMs: requestStartEpochMs, responseEndEpochMs: responseEndEpochMs, durationMs: responseEndEpochMs - requestStartEpochMs, httpStatus: 0, error: lastErr });
      if (attempt < max) {
        attempt++;
        await sbSleep(1000);
        continue;
      }
      return { res: null, text: "", contentType: null, status: 0, retries: attempt, error: lastErr, timedOut: timedOut,
        upstreamRequestStartEpochMs: attempts[0].requestStartEpochMs, upstreamResponseEndEpochMs: responseEndEpochMs,
        upstreamDurationMs: responseEndEpochMs - attempts[0].requestStartEpochMs, upstreamAttempts: attempts.length, upstreamAttemptDetails: attempts };
    } finally {
      clearTimeout(timer);
    }
  }
  return { res: null, text: "", contentType: null, status: 0, retries: attempt, error: lastErr, timedOut: timedOut,
    upstreamRequestStartEpochMs: attempts.length ? attempts[0].requestStartEpochMs : null,
    upstreamResponseEndEpochMs: attempts.length ? attempts[attempts.length - 1].responseEndEpochMs : null,
    upstreamDurationMs: attempts.length ? attempts[attempts.length - 1].responseEndEpochMs - attempts[0].requestStartEpochMs : null,
    upstreamAttempts: attempts.length, upstreamAttemptDetails: attempts };
}
/* END LOCKED INPUT */

/* LOCKED NOTE #1716: fixed for good, do not review or change. See LOCKED-NOTES.md. */
var BB_WORKER_VERSION = "bb-v4.7.0-settle-autoarm";
async function sbCacheStatusRoute(request, url, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  let st;
  try { st = await sbGateCall(env, { op: "state" }); }
  catch (e) { return bbSportyJson({ ok: false, error: "gate_unavailable", detail: String(e && e.message || e), version: BB_WORKER_VERSION }, 503); }
  const remaining = Math.max(0, Number(st.cooldownUntil) - Date.now());
  let entries = 0, truncated = false, entriesError = null;
  try {
    /* LOCKED NOTE #601: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (env && env.BRAIN_BUCKET) { const l = await histListAll(env.BRAIN_BUCKET, SB_CACHE_PREFIX, { maxPages: 5 }); entries = l.objects.length; truncated = l.truncated; }
  } catch (e) { entries = null; entriesError = String(e && e.message || e); }
  return bbSportyJson({
    ok: true,
    version: BB_WORKER_VERSION,
    cooldownUntil: remaining > 0 ? Date.now() + remaining : 0,
    cooldownRemainingSec: Math.ceil(remaining / 1000),
    entries: entries, truncated: truncated, entriesError: entriesError,
    listFreshMs: SB_LIST_FRESH_MS,
    eventFreshMs: SB_EVENT_FRESH_MS,
    staleMs: SB_STALE_MS,
    gate: st && st.stats ? st.stats : null,
    gateState: st ? { cooldownUntil: st.cooldownUntil, cooldownRemainingMs: st.cooldownRemainingMs, cooldownReason: st.cooldownReason, activeKey: st.activeKey, activeAgeMs: st.activeAgeMs, nextAllowedAt: st.nextAllowedAt, nextAllowedInMs: st.nextAllowedInMs, gapMs: st.gapMs, lastUpstreamStartAt: st.lastUpstreamStartAt, lastUpstreamEndAt: st.lastUpstreamEndAt, lastUpstreamRoute: st.lastUpstreamRoute, lastSincePreviousStartMs: st.lastSincePreviousStartMs, lastSincePreviousResponseEndMs: st.lastSincePreviousResponseEndMs, lastUpstreamTrace: st.lastUpstreamTrace || null, consecutive429: st.consecutive429, okStreak: st.okStreak } : null,
    at: Date.now()
  }, 200, sbCacheHeaders("miss", 0, { "X-Request-Id": sbReqId() }));
}
__name(sbCacheStatusRoute, "sbCacheStatusRoute");


var CB_BASE = "https://sports-api.cloudbet.com/pub/v2/odds";
var CB_CACHE_PREFIX = "cloudbet/v1/";
var CB_LIST_FRESH_MS = 5 * 60 * 1000;
var CB_COMP_FRESH_MS = 3 * 60 * 1000;
var CB_EVENT_FRESH_MS = 60 * 1000;
var CB_FX_FRESH_MS = 3 * 60 * 1000;
var CB_STALE_MS = 24 * 60 * 60 * 1000;

/* LOCKED INPUT cbCacheKey: owner order, do not change. */
function cbCacheKey(kind, id) {
  return CB_CACHE_PREFIX + kind + "/" + id + ".json";
}
/* END LOCKED INPUT */
__name(cbCacheKey, "cbCacheKey");
/* LOCKED INPUT cbFetch: owner order, do not change. */
async function cbFetch(env, path, cacheKey, freshMs, staleMs, stop) {
  /* the saved copy, when it is younger than maxMs. A copy with a time in the future has no age and is not used (two server clocks may differ by a minute) */
  const saved = async function (maxMs, stale) {
    const cached = maxMs > 0 ? await sbCacheGet(env, cacheKey) : null, age = cached && cached.at ? Date.now() - cached.at : NaN;
    if (!(age > -6e4 && age < maxMs)) return null;
    let body = null;
    try { body = JSON.parse(cached.text); } catch (_e) {}
    return body && typeof body === "object" ? Object.assign({ body: body, cached: true, ageMs: Math.max(0, age) }, stale ? { stale: true } : null) : null;
  };
/* LOCKED NOTE #2375: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* "fresh" means at most 15 seconds old, never one more question this instant */
  const fresh = await saved(Math.max(freshMs, 15000), false);
  if (fresh) return fresh;
  const key = env && env.CLOUDBET_API_KEY ? String(env.CLOUDBET_API_KEY).trim() : "";
/* LOCKED NOTE #2376: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (!key) return (await saved(staleMs, true)) || { error: "missing_cloudbet_key" };
  let res = null, text = "";
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(function () { controller.abort(); }, 20000), ends = function () { controller.abort(); };
  if (stop) { if (stop.aborted) { clearTimeout(timer); return { error: "cloudbet_stopped" }; } stop.addEventListener("abort", ends, { once: true }); }
  try {
    res = await fetch(CB_BASE + path, { headers: { "X-API-Key": key, "accept": "application/json" }, signal: controller.signal });
    text = await sbReadText(res, 20000);
  } catch (e) {
    /* LOCKED NOTE #598: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* LOCKED NOTE #1408: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (stop && stop.aborted) return { error: "cloudbet_stopped" };
    return (await saved(staleMs, true)) || { error: "cloudbet_fetch_failed", detail: String(e && e.message || e) };
  } finally {
    clearTimeout(timer); if (stop) stop.removeEventListener("abort", ends);
  }
  if (!res.ok) {
    /* LOCKED NOTE #1407: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    return (await saved(staleMs, true)) || { error: "cloudbet_http_" + res.status, status: res.status, snippet: String(text || "").slice(0, 200) };
  }
  let data = null;
  try { data = JSON.parse(text); } catch (_e) {}
  if (!data || typeof data !== "object" || !Object.keys(data).length) return (await saved(staleMs, true)) || { error: "cloudbet_not_json" };
  /* LOCKED NOTE #1417: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (freshMs > 0 || staleMs > 0) await sbCachePut(env, cacheKey, JSON.stringify(data), false); /* a copy nobody reads is not kept */
  return { body: data, cached: false, ageMs: 0, durationMs: Date.now() - t0, status: res.status };
}
/* END LOCKED INPUT */
__name(cbFetch, "cbFetch");
/* LOCKED INPUT cbParseKv: owner order, do not change. */
function cbParseKv(s) {
  const out = {};
  String(s || "").split("&").forEach(function (kv) {
    const i = kv.indexOf("=");
    if (i > 0) out[kv.slice(0, i)] = kv.slice(i + 1);
  });
  return out;
}
/* END LOCKED INPUT */
__name(cbParseKv, "cbParseKv");
/* LOCKED NOTE #2384: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* the earliest game first, a game without a start last */
function cbByStart(a, b) { const t = function (e) { return e && Number(e.estimateStartTime) > 0 ? Number(e.estimateStartTime) : 9e15; }; return t(a) - t(b); }
/* LOCKED INPUT cbNum: owner order, do not change. */
/* LOCKED NOTE #2385: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function cbNum(v) { if (typeof v !== "number" && (typeof v !== "string" || v.trim() === "")) return null; const n = Number(v); return Number.isFinite(n) ? n : null; }
/* END LOCKED INPUT */
__name(cbNum, "cbNum");
var CB_MARKET_MAP = {
  "basketball.moneyline": { sbId: "219", name: "Money Line", group: "ml" },
  "basketball.handicap": { sbId: "223", name: "Handicap", group: "hcp" },
  "basketball.totals": { sbId: "225", name: "Total", group: "total" },
  "basketball.total_period_first_half": { sbId: "68", name: "1st half - total", group: "total" },
  "basketball.total_period_second_half": { sbId: "90", name: "2nd half - total", group: "total" },
  "basketball.2nd_half_total": { sbId: "90", name: "2nd half - total", group: "total" },
  "basketball.team_totals": { sbId: "tt", name: "Team Total", group: "team_total" },
  "basketball.1st_half_team_total": { sbId: "1htt", name: "1st half - team total", group: "team_total" },
  "basketball.quarter_totals": { sbId: "236", name: "Quarter total", group: "quarter_total" }
};
__name(CB_MARKET_MAP, "CB_MARKET_MAP");
var CB_EXPLICITLY_UNSUPPORTED_MARKETS = new Set([
  "basketball.1st_half_1x2",
  "basketball.1st_half_draw_no_bet",
  "basketball.1st_half_winning_margin",
  "basketball.1x2",
  "basketball.2nd_half_1x2",
  "basketball.2nd_half_1x2_incl_ot",
  "basketball.2nd_half_handicap",
  "basketball.any_team_to_lead_by_points",
  "basketball.any_team_total_maximum_consecutive_points",
  "basketball.anytime_exact_score",
  "basketball.assists_team_total_in_1h",
  "basketball.assists_team_total_in_quarter",
  "basketball.assists_team_total_incl_ot",
  "basketball.assists_total_in_1h",
  "basketball.assists_total_in_quarter",
  "basketball.assists_total_incl_ot",
  "basketball.blocks_team_total_in_1h",
  "basketball.blocks_team_total_in_quarter",
  "basketball.blocks_team_total_incl_ot",
  "basketball.blocks_total_in_1h",
  "basketball.blocks_total_in_quarter",
  "basketball.blocks_total_incl_ot",
  "basketball.defensive_rebounds_team_total_in_1h",
  "basketball.defensive_rebounds_team_total_in_quarter",
  "basketball.defensive_rebounds_team_total_incl_ot",
  "basketball.defensive_rebounds_total_in_1h",
  "basketball.defensive_rebounds_total_in_quarter",
  "basketball.defensive_rebounds_total_incl_ot",
  "basketball.freetext",
  "basketball.halftime_fulltime",
  "basketball.handicap_period_2h_incl_ot",
  "basketball.handicap_period_first_half",
  "basketball.handicap_period_second_half",
  "basketball.highest_scoring_quarter",
  "basketball.odd_even",
  "basketball.odd_even_period_first_half",
  "basketball.offensive_rebounds_team_total_in_1h",
  "basketball.offensive_rebounds_team_total_in_quarter",
  "basketball.offensive_rebounds_team_total_incl_ot",
  "basketball.offensive_rebounds_total_in_1h",
  "basketball.offensive_rebounds_total_in_quarter",
  "basketball.offensive_rebounds_total_incl_ot",
  "basketball.outright",
  "basketball.player_assists",
  "basketball.player_blocks",
  "basketball.player_double_double",
  "basketball.player_points",
  "basketball.player_points_rebounds_assists",
  "basketball.player_props_assists_and_rebounds_player_ou_in_1h",
  "basketball.player_props_assists_and_rebounds_player_ou_in_quarter",
  "basketball.player_props_assists_and_rebounds_player_ou_incl_ot",
  "basketball.player_props_assists_player_ou_in_1h",
  "basketball.player_props_assists_player_ou_in_quarter",
  "basketball.player_props_assists_player_ou_incl_ot",
  "basketball.player_props_blocks_player_ou_in_1h",
  "basketball.player_props_blocks_player_ou_in_quarter",
  "basketball.player_props_blocks_player_ou_incl_ot",
  "basketball.player_props_blocks_player_over_eq_incl_ot",
  "basketball.player_props_defensive_rebounds_player_ou_in_1h",
  "basketball.player_props_defensive_rebounds_player_ou_in_quarter",
  "basketball.player_props_defensive_rebounds_player_ou_incl_ot",
  "basketball.player_props_doubles_player_double_double_or_triple_double_incl_ot",
  "basketball.player_props_field_goals_player_ou_in_1h",
  "basketball.player_props_field_goals_player_ou_in_quarter",
  "basketball.player_props_field_goals_player_ou_incl_ot",
  "basketball.player_props_fouls_player_ou_in_1h",
  "basketball.player_props_fouls_player_ou_in_quarter",
  "basketball.player_props_fouls_player_ou_incl_ot",
  "basketball.player_props_free_throws_player_ou_in_1h",
  "basketball.player_props_free_throws_player_ou_in_quarter",
  "basketball.player_props_free_throws_player_ou_incl_ot",
  "basketball.player_props_free_throws_player_over_eq_incl_ot",
  "basketball.player_props_offensive_rebounds_player_ou_in_1h",
  "basketball.player_props_offensive_rebounds_player_ou_in_quarter",
  "basketball.player_props_offensive_rebounds_player_ou_incl_ot",
  "basketball.player_props_player_ou_blocks_incl_ot",
  "basketball.player_props_points_and_assists_and_rebounds_player_ou_in_quarter",
  "basketball.player_props_points_and_assists_and_rebounds_player_ou_incl_ot",
  "basketball.player_props_points_and_assists_and_rebounds_player_over_eq_incl_ot",
  "basketball.player_props_points_and_assists_player_ou_in_1h",
  "basketball.player_props_points_and_assists_player_ou_in_quarter",
  "basketball.player_props_points_and_assists_player_ou_incl_ot",
  "basketball.player_props_points_and_assists_player_over_eq_incl_ot",
  "basketball.player_props_points_and_rebounds_player_ou_in_1h",
  "basketball.player_props_points_and_rebounds_player_ou_in_quarter",
  "basketball.player_props_points_and_rebounds_player_ou_incl_ot",
  "basketball.player_props_points_and_rebounds_player_over_eq_incl_ot",
  "basketball.player_props_points_player_ou_in_1h",
  "basketball.player_props_points_player_ou_in_quarter",
  "basketball.player_props_points_player_ou_incl_ot",
  "basketball.player_props_points_player_over_eq_incl_ot",
  "basketball.player_props_rebounds_player_ou_in_1h",
  "basketball.player_props_rebounds_player_ou_in_quarter",
  "basketball.player_props_rebounds_player_ou_incl_ot",
  "basketball.player_props_rebounds_player_over_eq_incl_ot",
  "basketball.player_props_steals_and_blocks_player_ou_in_1h",
  "basketball.player_props_steals_and_blocks_player_ou_in_quarter",
  "basketball.player_props_steals_and_blocks_player_ou_incl_ot",
  "basketball.player_props_steals_and_blocks_player_over_eq_incl_ot",
  "basketball.player_props_steals_player_ou_in_1h",
  "basketball.player_props_steals_player_ou_in_quarter",
  "basketball.player_props_steals_player_ou_incl_ot",
  "basketball.player_props_steals_player_over_eq_incl_ot",
  "basketball.player_props_three_p",
  "basketball.player_props_three_pointers_player_ou_in_1h",
  "basketball.player_props_three_pointers_player_ou_in_quarter",
  "basketball.player_props_three_pointers_player_over_eq_incl_ot",
  "basketball.player_props_turnovers_player_ou_in_1h",
  "basketball.player_props_turnovers_player_ou_in_quarter",
  "basketball.player_props_turnovers_player_ou_incl_ot",
  "basketball.player_props_two_pointers_attempts_player_ou_in_1h",
  "basketball.player_props_two_pointers_attempts_player_ou_in_quarter",
  "basketball.player_props_two_pointers_attempts_player_ou_incl_ot",
  "basketball.player_props_two_pointers_player_ou_in_1h",
  "basketball.player_props_two_pointers_player_ou_in_quarter",
  "basketball.player_props_two_pointers_player_ou_incl_ot",
  "basketball.player_rebounds",
  "basketball.player_steals_blocks",
  "basketball.player_three_point_field_goals",
  "basketball.player_turnovers",
  "basketball.point_range",
  "basketball.points_draw_no_bet_in_quarter",
  "basketball.points_odd_even_in_quarter",
  "basketball.points_team_total_in_quarter",
  "basketball.quarter_1x2",
  "basketball.quarter_handicap",
  "basketball.team_to_lead_by_points",
  "basketball.team_total_maximum_consecutive_points",
  "basketball.winning_margin"
]);
/* LOCKED INPUT cbClassifyMarketKeys: owner order, do not change. */
function cbClassifyMarketKeys(ev) {
  const res = { supported: [], explicitlyUnsupported: [], unknown: [] };
  const markets = ev && ev.markets && typeof ev.markets === "object" ? ev.markets : {};
  Object.keys(markets).sort().forEach(function (mk) {
    if (Object.prototype.hasOwnProperty.call(CB_MARKET_MAP, mk)) res.supported.push(mk);
    else if (CB_EXPLICITLY_UNSUPPORTED_MARKETS.has(mk)) res.explicitlyUnsupported.push(mk);
    else res.unknown.push(mk);
  });
  return res;
}
/* END LOCKED INPUT */
__name(cbClassifyMarketKeys, "cbClassifyMarketKeys");
var CB_COMPETITION_ALIASES = {
  "international-euroleague": "basketball-international-euroleague"
};
/* LOCKED INPUT cbCanonicalComps: owner order, do not change. */
function cbCanonicalComps(comps) {
  /* LOCKED NOTE #1406: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const seen = Object.create(null);
  const out = [];
  (comps || []).forEach(function (c) {
    const raw = String(c || "").trim();
    if (!raw) return;
    const lower = raw.toLowerCase();
    const canon = Object.prototype.hasOwnProperty.call(CB_COMPETITION_ALIASES, lower) ? CB_COMPETITION_ALIASES[lower] : raw;
    const k = canon.toLowerCase();
    if (seen[k]) return;
    seen[k] = 1;
    out.push(canon);
  });
  return out;
}
/* END LOCKED INPUT */
__name(cbCanonicalComps, "cbCanonicalComps");
/* LOCKED INPUT cbLineNum: owner order, do not change. */
function cbLineNum(v) {
  if (v == null) return null;
  if (typeof v === "string" && v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
/* END LOCKED INPUT */
__name(cbLineNum, "cbLineNum");
/* LOCKED INPUT cbResolveTeamSide: owner order, do not change. */
function cbResolveTeamSide(team, homeKey, awayKey, homeNameKey, awayNameKey) {
  const t = String(team == null ? "" : team).trim().toLowerCase();
  if (!t) return null;
  if (t === "home") return true;
  if (t === "away") return false;
  const hk = String(homeKey || "").trim().toLowerCase();
  const ak = String(awayKey || "").trim().toLowerCase();
  const isH = (!!hk && t === hk) || (!!homeNameKey && t === homeNameKey);
  const isA = (!!ak && t === ak) || (!!awayNameKey && t === awayNameKey);
  if (isH && !isA) return true;
  if (isA && !isH) return false;
  return null;
}
/* END LOCKED INPUT */
__name(cbResolveTeamSide, "cbResolveTeamSide");
/* LOCKED INPUT cbOutcome: owner order, do not change. */
function cbOutcome(outcomeKey, group, homeName, awayName) {
  const k = String(outcomeKey == null ? "" : outcomeKey).trim().toLowerCase();
  if (group === "ml" || group === "hcp") {
    if (k === "home") return { id: "1", desc: homeName, side: "home" };
    if (k === "away") return { id: "2", desc: awayName, side: "away" };
    return null;
  }
  if (k === "over") return { id: "12", desc: "Over", side: "over" };
  if (k === "under") return { id: "13", desc: "Under", side: "under" };
  return null;
}
/* END LOCKED INPUT */
__name(cbOutcome, "cbOutcome");
/* LOCKED NOTE #2389: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* LOCKED INPUT cbMapMarkets: owner order, do not change. */
function cbMapMarkets(ev) {
  const out = [];
  if (!ev || typeof ev !== "object") return out;
  const homeName = ev.home && ev.home.name || "Home";
  const awayName = ev.away && ev.away.name || "Away";
  const homeKey = ev.home && ev.home.key || "";
  const awayKey = ev.away && ev.away.key || "";
  const homeNameKey = String(homeName).toLowerCase();
  const awayNameKey = String(awayName).toLowerCase();
  const markets = ev.markets && typeof ev.markets === "object" ? ev.markets : {};
  Object.keys(markets).sort().forEach(function (mk) {
    const cfg = CB_MARKET_MAP[mk];
    if (!cfg) return;
    const submarkets = markets[mk] && markets[mk].submarkets || {};
    Object.keys(submarkets).forEach(function (sub) {
      const subParams = cbParseKv(sub);
      const period = subParams.period || "ft";
      if (cfg.group === "team_total") {
        const periods = String(sub || "").split("&").filter(function (x) { return x.indexOf("period=") === 0; }).map(function (x) { return x.slice(7); });
        const half = mk === "basketball.1st_half_team_total";
/* LOCKED NOTE #2381: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        /* the whole game says "ft"; a half or a quarter alone is no line of the whole game */
        if (periods.some(function (p) { return /^(?:q\d|1h|2h)$/i.test(p); }) && !periods.some(function (p) { return p === "ft" || half && p === "1h"; })) return;
      }
      let quarterNr = null;
      if (cfg.group === "quarter_total") {
/* LOCKED NOTE #2382: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        const qm = /^q([1-4])$/.exec(period);
        if (!qm) return;
        quarterNr = Number(qm[1]);
      }
      const subData = submarkets[sub] || {};
      const selections = Array.isArray(subData.selections) ? subData.selections : [];
      const anyEnabled = selections.some(function (s) { return s && (!s.status || s.status === "SELECTION_ENABLED"); });
/* LOCKED NOTE #2374: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      const useSuspended = !anyEnabled && selections.some(function (s) { return s && s.status === "SELECTION_DISABLED"; });
      const lines = {};
      selections.forEach(function (s) {
        if (!s) return;
        if (useSuspended ? s.status !== "SELECTION_DISABLED" : (s.status && s.status !== "SELECTION_ENABLED")) return;
        const price = cbNum(s.price);
/* LOCKED NOTE #2379: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (!useSuspended && !(price > 1)) return;
        const p = cbParseKv(s.params);
        let isHome = null;
        if (cfg.group === "team_total") {
          isHome = cbResolveTeamSide(p.team || subParams.team || "", homeKey, awayKey, homeNameKey, awayNameKey);
          if (isHome === null) return;
        }
        let lineKey;
        if (cfg.group === "ml") {
          lineKey = "ml";
        } else if (cfg.group === "hcp") {
          const h = cbLineNum(p.handicap);
          if (!Number.isFinite(h)) return;
          /* LOCKED NOTE #1405: fixed for good, do not review or change. See LOCKED-NOTES.md. */
          lineKey = "hcp=" + h; /* 5.5 and 5.50 are one line */
        } else {
          const t = cbLineNum(p.total);
          if (!Number.isFinite(t)) return;
          lineKey = "total=" + t;
        }
        const key = (cfg.group === "team_total" ? (isHome ? "H|" : "A|") : "") + lineKey;
        const o = cbOutcome(s.outcome, cfg.group, homeName, awayName);
        if (!o) return;
        if (!lines[key]) lines[key] = { params: p, isHome: isHome, outcomes: [] };
/* LOCKED NOTE #2380: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        /* a side stands once in a line; when Cloudbet sends it twice, the better price counts */
        const twin = lines[key].outcomes.find(function (oc) { return oc.id === o.id; });
        if (twin) { if (!useSuspended && price > Number(twin.odds)) twin.odds = price; return; }
        lines[key].outcomes.push({ id: o.id, desc: o.desc, odds: useSuspended ? null : price, status: 0, isActive: 1 });
      });
      /* Design: the main line of a market is the pair closest to 50/50 while Cloudbet has it open, otherwise the line it lists first (the same rule in all five engines). */
      const mainOf = {};
      Object.keys(lines).forEach(function (lk) {
        const side = lk.indexOf("|") === 1 ? lk.slice(0, 2) : "";
        const L = lines[lk];
        const ids = {};
        L.outcomes.forEach(function (oc) { ids[oc.id] = oc.odds > 1 ? 1 / oc.odds : null; });
        if (L.outcomes.length < 2 || Object.keys(ids).length < 2) return;
        const q = Object.values(ids), gap = q.length === 2 && q[0] !== null && q[1] !== null ? Math.abs(q[0] - q[1]) : Infinity;
        if (!mainOf[side] || gap < mainOf[side].gap - 1e-9) mainOf[side] = { L: L, gap: gap };
      });
      Object.values(mainOf).forEach(function (x) { x.L.cbMain = true; });
      Object.keys(lines).forEach(function (lk) {
        const L = lines[lk];
        const distinctOutcomeIds = {};
        L.outcomes.forEach(function (oc) { distinctOutcomeIds[oc.id] = 1; });
        if (L.outcomes.length < 2 || Object.keys(distinctOutcomeIds).length < 2) return;
        let sbId = cfg.sbId;
        const specParts = [];
        if (cfg.group === "ml") {
          specParts.push("");
        } else if (cfg.group === "quarter_total") {
          if (!Number.isFinite(cbLineNum(L.params.total))) return;
          specParts.push("quarternr=" + quarterNr);
          specParts.push("total=" + L.params.total);
        } else if (cfg.group === "hcp") {
          if (!Number.isFinite(cbLineNum(L.params.handicap))) return;
          specParts.push("hcp=" + L.params.handicap);
        } else {
          if (!Number.isFinite(cbLineNum(L.params.total))) return;
          specParts.push("total=" + L.params.total);
        }
        if (cfg.group === "team_total") sbId = mk === "basketball.1st_half_team_total" ? (L.isHome ? "69" : "70") : (L.isHome ? "227" : "228");
        out.push({
          id: sbId,
          name: cfg.name,
          desc: cfg.group === "team_total" ? (L.isHome ? homeName : awayName) : cfg.name,
          specifier: specParts.join("&"),
          status: 0,
          group: cfg.group,
          suspended: useSuspended === true,
          cbMain: L.cbMain === true,
          cbKey: mk,
          providerStatus: useSuspended ? "SELECTION_DISABLED" : "SELECTION_ENABLED",
          outcomes: L.outcomes
        });
      });
    });
  });
  return out;
}
/* END LOCKED INPUT */
__name(cbMapMarkets, "cbMapMarkets");
/* LOCKED INPUT cbCountryFromCompKey: owner order, do not change. */
function cbCountryFromCompKey(key) {
  const seg = String(key || "").replace(/^basketball-/, "").split("-")[0] || "";
  const map = { usa: "USA", nba: "USA", ukl: "UK", ukraine: "Ukraine", cba: "China", kbl: "Korea", bbl: "Germany", acb: "Spain" };
  if (map[seg]) return map[seg];
  return seg ? seg.charAt(0).toUpperCase() + seg.slice(1) : "International";
}
/* END LOCKED INPUT */
__name(cbCountryFromCompKey, "cbCountryFromCompKey");
/* LOCKED INPUT cbUtcDate: owner order, do not change. */
function cbUtcDate(ms) {
  return new Date(ms).toISOString().slice(0, 10);
}
/* END LOCKED INPUT */
__name(cbUtcDate, "cbUtcDate");
/* Design: one file, written every hour by tools/games-job.mjs: the full name and the team number of every team by Cloudbet's own team key, and for every Cloudbet game the
   number the same game has at Sportradar (also SportyBet's number) and at ESPN.
   { teams: { key: [name, "e17" (ESPN's team number) or "s3421" (Sportradar's)] }, games: { number: [Sportradar, ESPN] }, comps: { key: [Sportradar's competition, ESPN's league, country, name] } } */
var BB_NAMES_KEY = "bb-names/v1/names.json", BB_NAMES_MEM = null, BB_NAMES_TTL_MS = 10 * 60e3;
async function cbNamesLoad(env) {
  const now = Date.now();
  if (BB_NAMES_MEM && now - BB_NAMES_MEM.loadedAt < BB_NAMES_TTL_MS) return BB_NAMES_MEM;
  let js = null;
  try { const o = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get(BB_NAMES_KEY) : null; js = o ? JSON.parse(await o.text()) : null; } catch (_e) { js = null; }
  /* LOCKED NOTE #664: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (!js || typeof js !== "object" || Array.isArray(js)) js = null;
  const last = BB_NAMES_MEM, part = function (k) { return js && js[k] && typeof js[k] === "object" ? js[k] : last ? last[k] : {}; }, names = {};
  const teams = part("teams"); for (const k of Object.keys(teams)) if (teams[k] && teams[k][0]) names[k] = String(teams[k][0]);
  BB_NAMES_MEM = { loadedAt: js ? now : now - BB_NAMES_TTL_MS + 60e3, at: js ? Number(js.at) || 0 : BB_NAMES_MEM ? BB_NAMES_MEM.at : 0, teams: teams, names: names, games: part("games"), comps: part("comps") };
  return BB_NAMES_MEM;
}
/* Design: Cloudbet writes some teams short ("BKN Nets"). The app only ever sees the full name; Cloudbet's own text stays in rawName. */
function cbNamed(e, compKey, N) {
  if (!e || !e.home || !e.away) return e;
  /* the team number goes along only when it comes from the source the app reads this league at */
  const comp = N && N.comps[String(compKey || "")], tag = comp && comp[1] ? "e" : "s";
  const side = function (t) { const known = N && N.teams[String(t.key || "").toLowerCase()], full = BBTeams.fullName(t.name, t.key, t.abbreviation, compKey, N && N.names); return Object.assign({}, t, { name: full || t.name, rawName: t.name, teamId: comp && known && String(known[1] || "").charAt(0) === tag ? String(known[1]).slice(1) : "" }); };
  return Object.assign({}, e, { home: side(e.home), away: side(e.away) });
}
/* Design: the numbers of one game: asked with Cloudbet's number or with Sportradar's own. */
function bbRealIds(N, id) {
  const n = String(id || ""), g = N && N.games[n];
  if (g) return { sr: String(g[0] || ""), espn: String(g[1] || ""), cloudbet: n };
  if (N && !N.bySr) { N.bySr = {}; for (const k of Object.keys(N.games)) if (N.games[k] && N.games[k][0]) N.bySr[String(N.games[k][0])] = k; }
  const k = N && N.bySr[n];
  return k ? { sr: n, espn: String(N.games[k][1] || ""), cloudbet: k } : null;
}
/* LOCKED INPUT cbAggregate: owner order, do not change. */
async function cbAggregate(env, rawComps, fresh) {
  const comps = cbCanonicalComps(rawComps), N = await cbNamesLoad(env);
  let partial = false;
  let aggErrors = [];
  const aggKey = cbCacheKey("agg", "all2");
  const cached = await sbCacheGet(env, aggKey);
  const cachedAge = cached && cached.at ? Date.now() - cached.at : 0;
  let all = null;
  let staleAgeMs = 0;
  if (!fresh && cached && cached.at && cachedAge > -6e4 && cachedAge < CB_LIST_FRESH_MS) {
      try { all = JSON.parse(cached.text); } catch (_e) {}
      /* LOCKED NOTE #661: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (!Array.isArray(all)) all = null;
    }
    const usedCache = !!all;
    if (!all) {
    const now = Date.now();
    const dates = [cbUtcDate(now - 864e5), cbUtcDate(now), cbUtcDate(now + 864e5), cbUtcDate(now + 2 * 864e5)];
    const results = await Promise.all(dates.map(function (d) {
      return cbFetch(env, "/fixtures?sport=basketball&date=" + d, cbCacheKey("fx", d), fresh ? 1 : CB_FX_FRESH_MS, CB_STALE_MS);
    }));
    const byComp = Object.create(null);
    const errors = [];
    results.forEach(function (r, ri) {
      if (!r.body || !Array.isArray(r.body.competitions)) {
        errors.push({ date: dates[ri], error: r.error || "unexpected_fixture_shape", detail: r.detail || r.snippet || null });
        return;
      }
      if (r.stale) staleAgeMs = Math.max(staleAgeMs, Number(r.ageMs) || 0);
      r.body.competitions.forEach(function (c) {
        const key = String(c && c.key || "");
        if (!key) return;
        if (!byComp[key]) byComp[key] = { info: c, events: {} };
        (c.events || []).forEach(function (e) {
          if (e && e.id != null) byComp[key].events[String(e.id)] = e;
        });
      });
    });
    const tournaments = [];
    Object.keys(byComp).sort().forEach(function (key) {
      const c = byComp[key];
      const compInfo = {
        compKey: key,
        compName: c.info.name || key,
        catKey: key,
        catName: cbCountryFromCompKey(key)
      };
      const events = [];
      Object.keys(c.events).forEach(function (id) {
        const sbEv = cbEventFromCloudbet(cbNamed(c.events[id], key, N), compInfo);
        if (sbEv) events.push(sbEv);
      });
      if (!events.length) return;
      events.sort(cbByStart);
      tournaments.push({
        id: compInfo.compKey,
        name: compInfo.compName,
        category: { id: compInfo.catKey, name: compInfo.catName },
        sport: { id: "sr:sport:2", name: "Basketball" },
        ut: Number(N.comps[key] && N.comps[key][0]) || 0,
        events: events
      });
    });
    if (!tournaments.length && errors.length) {
      if (comps.length) return cbAggregateComps(env, comps);
      const fbAgeMs = Date.now() - Number(cached && cached.at || 0);
      if (cached && cached.text && Number(cached.at) > 0 && Number.isFinite(fbAgeMs) && fbAgeMs >= 0 && fbAgeMs < CB_STALE_MS) {
        try { if (Array.isArray(JSON.parse(cached.text))) return { tournaments: JSON.parse(cached.text), cached: true, stale: true, staleAgeMs: fbAgeMs, ageMs: fbAgeMs, partial: true, errors: errors }; } catch (_e) {}
      }
      return { error: errors[0].error, detail: errors[0].detail, errors: errors, cacheFallback: cached && cached.text ? "expired_or_invalid" : "none" };
    }
    all = tournaments;
    partial = errors.length > 0;
    aggErrors = errors;
    if (!staleAgeMs && !partial) await sbCachePut(env, aggKey, JSON.stringify(all), false);
  }
  /* LOCKED NOTE #662: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const aggCached = usedCache, aggAge = usedCache ? Math.max(0, cachedAge) : 0;
  if (!comps.length) return { tournaments: all, cached: aggCached, ageMs: aggAge, stale: staleAgeMs > 0, staleAgeMs: staleAgeMs, partial: partial, errors: aggErrors };
  const want = Object.create(null);
  comps.forEach(function (c) { want[String(c).toLowerCase()] = 1; });
  const filtered = all.filter(function (t) { return want[String(t.id || "").toLowerCase()]; });
  const have = Object.create(null);
  filtered.forEach(function (t) { have[String(t.id || "").toLowerCase()] = 1; });
  const unmatchedComps = comps.filter(function (c) { return !have[String(c).toLowerCase()]; });
  return { tournaments: filtered, cached: aggCached, ageMs: aggAge, stale: staleAgeMs > 0, staleAgeMs: staleAgeMs, partial: partial, errors: aggErrors, unmatchedComps: unmatchedComps };
}
/* END LOCKED INPUT */
__name(cbAggregate, "cbAggregate");
/* LOCKED INPUT cbAggregateComps: owner order, do not change. */
async function cbAggregateComps(env, rawComps) {
  const comps = cbCanonicalComps(rawComps), N = await cbNamesLoad(env);
  const tournaments = [];
  const errors = [], unmatchedComps = [];
  /* LOCKED NOTE #1416: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  let staleAgeMs = 0, ageMs = 0, saved = 0;
  for (const comp of comps) {
    const r = await cbFetch(env, "/competitions/" + encodeURIComponent(comp), cbCacheKey("comp", comp), CB_COMP_FRESH_MS, CB_STALE_MS);
    if (!r.body || !Array.isArray(r.body.events)) {
      errors.push({ comp: comp, error: r.error || "no_events", detail: r.detail || r.snippet || null });
      unmatchedComps.push(comp);
      continue;
    }
    if (r.cached) { saved++; ageMs = Math.max(ageMs, Number(r.ageMs) || 0); }
    if (r.stale) staleAgeMs = Math.max(staleAgeMs, Number(r.ageMs) || 0);
    const d = r.body;
    const compInfo = {
      compKey: d.key || comp,
      compName: d.name || comp,
      catKey: d.category && d.category.key || "",
      catName: d.category && d.category.name || ""
    };
    const events = [];
    for (const e of d.events) {
      const sbEv = cbEventFromCloudbet(cbNamed(e, compInfo.compKey, N), compInfo);
      if (sbEv) events.push(sbEv);
    }
    if (!events.length) { unmatchedComps.push(comp); continue; }
    events.sort(cbByStart);
    tournaments.push({
      id: compInfo.compKey,
      name: compInfo.compName,
      category: { id: compInfo.catKey, name: compInfo.catName },
      sport: { id: "sr:sport:2", name: "Basketball" },
      /* LOCKED NOTE #663: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      ut: Number(N.comps[compInfo.compKey] && N.comps[compInfo.compKey][0]) || 0,
      events: events
    });
  }
  if (!tournaments.length && errors.length) return { error: errors[0].error, detail: errors[0].detail, errors: errors };
  return { tournaments: tournaments, cached: saved > 0 && saved === comps.length, ageMs: ageMs, stale: staleAgeMs > 0, staleAgeMs: staleAgeMs, partial: errors.length > 0, errors: errors, unmatchedComps: unmatchedComps };
}
/* END LOCKED INPUT */
__name(cbAggregateComps, "cbAggregateComps");
/* LOCKED INPUT cbEventFromCloudbet: owner order, do not change. */
function cbEventFromCloudbet(e, compInfo) {
  const id = String(e && e.id || "");
  if (!/^\d+$/.test(id)) return null;
  const homeName = String(e && e.home && e.home.name || "").trim();
  const awayName = String(e && e.away && e.away.name || "").trim();
  if (!homeName || !awayName) return null;
  /* LOCKED NOTE #1410: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (e.status && String(e.status) !== "TRADING") return null;
  const startRaw = e.startTime || e.cutoffTime || null;
  const startMs = startRaw ? Date.parse(startRaw) : NaN;
/* LOCKED NOTE #2383: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (!Number.isFinite(startMs)) return null; /* a game without a start is no game to predict */
  return {
    eventId: "sr:match:" + id,
    homeTeamName: homeName,
    awayTeamName: awayName,
    homeId: String(e.home.teamId || ""),
    awayId: String(e.away.teamId || ""),
    sport: { id: "sr:sport:2", name: "Basketball" },
    sportId: "sr:sport:2",
    category: { id: compInfo.catKey, name: compInfo.catName },
    tournament: { id: compInfo.compKey, name: compInfo.compName },
    estimateStartTime: Number.isFinite(startMs) ? startMs : null,
    startTime: startRaw,
    status: e.status || "TRADING",
    markets: cbMapMarkets(e)
  };
}
/* END LOCKED INPUT */
__name(cbEventFromCloudbet, "cbEventFromCloudbet");
/* LOCKED INPUT cbListRoute: owner order, do not change. */
async function cbListRoute(request, url, env) {
  const t0 = Date.now();
  const page = Math.min(40, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1));
  const compParam = String(url.searchParams.get("comp") || "").trim();
  const comps = compParam ? compParam.split(",").map(function (s) { return s.trim(); }).filter(Boolean) : [];
  const agg = await cbAggregate(env, comps, url.searchParams.get("fresh") === "1");
  if (agg.error) {
    return bbSportyJson({ ok: false, error: agg.error, detail: agg.detail || null, errors: agg.errors || [], cacheFallback: agg.cacheFallback || null, provider: "cloudbet" }, agg.error === "missing_cloudbet_key" ? 503 : 502, BB_SPORTY_CORS);
  }
  const flat = [];
  for (const t of agg.tournaments) {
    for (const e of t.events || []) {
      e.__tn = t.name;
      e.__tid = t.id;
      e.__tcat = t.category && t.category.name || "";
      e.__tsport = "Basketball";
      flat.push(e);
    }
  }
  flat.sort(cbByStart);
  const pageSize = 100;
  const start = (page - 1) * pageSize;
  const pageEvents = flat.slice(start, start + pageSize);
  const byComp = Object.create(null);
  for (const e of pageEvents) {
    const k = String(e.__tid || "");
    if (!byComp[k]) {
      const t = agg.tournaments.find(function (x) { return String(x.id) === k; }) || { id: k, name: e.__tn, category: { id: "", name: e.__tcat }, sport: { id: "sr:sport:2", name: "Basketball" } };
      byComp[k] = { id: t.id, name: t.name, category: t.category, sport: t.sport, ut: Number(t.ut) || 0, events: [] };
    }
    byComp[k].events.push(e);
  }
  const body = {
    bizCode: 10000, ok: true, route: "/sporty/list", provider: "cloudbet",
    page: page, pageSize: pageSize, totalNum: flat.length, eventCount: pageEvents.length,
    hasMore: start + pageEvents.length < flat.length, endOfData: pageEvents.length === 0 || start + pageEvents.length >= flat.length,
    partial: !!agg.partial, errors: agg.errors || [], unmatchedComps: agg.unmatchedComps || [],
    cached: !!agg.cached, stale: !!agg.stale, staleAgeMs: Number(agg.staleAgeMs) || 0,
    data: { tournaments: Object.keys(byComp).map(function (k) { return byComp[k]; }) },
    events: pageEvents, at: Date.now(), durationMs: Date.now() - t0
  };
  return bbSportyJson(body, 200, sbCacheHeaders(agg.cached ? "hit" : "miss", agg.cached ? agg.ageMs : 0, { "X-Sporty-Upstream": "cloudbet", "X-Sporty-Store": agg.cached ? "read-hit" : "miss" }));
}
/* END LOCKED INPUT */
__name(cbListRoute, "cbListRoute");
/* LOCKED INPUT cbEventRoute: owner order, do not change. */
async function cbEventRoute(request, url, env, stop) {
  const rawId = String(url.searchParams.get("id") || "");
  const m = /^(?:sr:match:)?(\d{1,12})$/.exec(rawId);
  if (!m) return bbSportyJson({ ok: false, error: "bad_id", hint: "id must be numeric or sr:match:12345", provider: "cloudbet" }, 400, BB_SPORTY_CORS);
  const id = m[1];
  const fresh = url.searchParams.get("fresh") === "1";
  const cacheKey = cbCacheKey("event", id);
  const out = await cbFetch(env, "/events/" + id, cacheKey, fresh ? 0 : CB_EVENT_FRESH_MS, CB_STALE_MS, stop);
  if (out.error) {
    return bbSportyJson({ ok: false, error: out.error, detail: out.detail || out.snippet || null, provider: "cloudbet" }, out.error === "missing_cloudbet_key" ? 503 : 502, BB_SPORTY_CORS);
  }
  /* LOCKED NOTE #1418: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (out.body && out.body.id != null && String(out.body.id) !== id) return bbSportyJson({ ok: false, error: "cloudbet_other_event", detail: "Cloudbet answered with another game than the one asked for", provider: "cloudbet" }, 502, BB_SPORTY_CORS);
/* LOCKED NOTE #2377: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  { const b = out.body || {}, name = function (t) { return !!(t && String(t.name || "").trim()); }; if (!name(b.home) || !name(b.away)) return bbSportyJson({ ok: false, error: "cloudbet_empty_event", detail: "Cloudbet answered without a game", provider: "cloudbet" }, 502, BB_SPORTY_CORS); }
  const ev = cbNamed(out.body || {}, out.body && out.body.competition && out.body.competition.key || "", await cbNamesLoad(env));
  const markets = cbMapMarkets(ev);
  const compInfo = {
    compKey: ev.competition && ev.competition.key || "",
    compName: ev.competition && ev.competition.name || "",
    catKey: ev.competition && ev.competition.category && ev.competition.category.key || "",
    catName: ev.competition && ev.competition.category && ev.competition.category.name || ""
  };
  const startRaw = ev.startTime || ev.cutoffTime || null;
  const startMs = startRaw ? Date.parse(startRaw) : NaN;
  const data = {
    eventId: "sr:match:" + id,
    homeTeamName: ev.home && ev.home.name || "",
    awayTeamName: ev.away && ev.away.name || "",
    sport: { id: "sr:sport:2", name: ev.sport && ev.sport.name || "Basketball" },
    sportId: "sr:sport:2",
    category: { id: compInfo.catKey, name: compInfo.catName },
    tournament: { id: compInfo.compKey, name: compInfo.compName },
    estimateStartTime: Number.isFinite(startMs) ? startMs : null,
    startTime: startRaw,
    status: ev.status || "TRADING",
    markets: markets
  };
  const quoteAgeMs = Number(out.ageMs) || 0;
  const body = {
    bizCode: 10000, ok: true, route: "/sporty/event", provider: "cloudbet", data: data, markets: markets,
    marketsUnavailable: markets.length === 0, stale: !!out.stale, staleAgeMs: out.stale ? out.ageMs : 0,
    quoteAgeMs: quoteAgeMs, quoteFetchedAt: Date.now() - quoteAgeMs,
    marketKeyDiagnostic: cbClassifyMarketKeys(ev),
    at: Date.now()
  };
  if (url.searchParams.get("rawkeys") === "1") body.rawMarketKeys = Object.keys(ev.markets || {}).sort();
  if (url.searchParams.get("rawsubkeys") === "1") {
    const rawSub = {};
    Object.keys(ev.markets || {}).sort().forEach(function (mk) {
      const m = ev.markets[mk] || {};
      rawSub[mk] = Object.keys(m.submarkets || {}).sort().map(function (sk) {
        const sels = (m.submarkets[sk] && m.submarkets[sk].selections) || [];
        return { sub: sk, firstSelectionParams: sels[0] && sels[0].params || null, n: sels.length };
      });
    });
    body.rawSubmarketKeys = rawSub;
  }
/* LOCKED NOTE #2390: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return bbSportyJson(body, 200, sbCacheHeaders(out.stale ? "stale" : out.cached ? "hit" : "miss", out.cached ? out.ageMs : 0, { "X-Sporty-Upstream": "cloudbet", "X-Sporty-Store": out.stale ? "stale-hit" : out.cached ? "read-hit" : "miss" }));
}
/* END LOCKED INPUT */
__name(cbEventRoute, "cbEventRoute");
var CB_BATCH_MAX_IDS = 15;
/* LOCKED INPUT cbEventsBatchRoute: owner order, do not change. */
async function cbEventsBatchRoute(request, url, env) {
  const seen = {}, ids = [];
  String(url.searchParams.get("ids") || "").split(",").forEach(function (x) {
    const m = /^(?:sr:match:)?(\d{1,12})$/.exec(String(x || "").trim());
    if (m && !seen[m[1]] && ids.length < CB_BATCH_MAX_IDS) { seen[m[1]] = 1; ids.push(m[1]); }
  });
  if (!ids.length) return bbSportyJson({ ok: false, error: "bad_ids", hint: "ids=123,456 (numeric or sr:match:123), at most " + CB_BATCH_MAX_IDS }, 400, BB_SPORTY_CORS);
  const fresh = url.searchParams.get("fresh") === "1";
  /* LOCKED NOTE #604: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const t0 = Date.now(), events = {}, missing = String(url.searchParams.get("ids") || "").split(",").map(function (x) { return x.trim(); }).filter(function (x, i, all) { const m = /^(?:sr:match:)?(\d{1,12})$/.exec(x); return x && all.indexOf(x) === i && (!m || ids.indexOf(m[1]) < 0); }).map(function (x) { return /^\d+$/.test(x) ? "sr:match:" + x : x.slice(0, 40); });
  let next = 0;
  async function one(id) {
    const u = new URL(url.toString());
    u.pathname = "/sporty/event";
    u.search = "?id=" + id + (fresh ? "&fresh=1" : "");
    let timer = null;
/* LOCKED NOTE #2378: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const ends = new AbortController();
    try {
      const res = await Promise.race([
        cbEventRoute(request, u, env, ends.signal),
        new Promise(function (r) { timer = setTimeout(function () { r(null); ends.abort(); }, 9000); })
      ]);
      if (!res || res.status !== 200) { missing.push("sr:match:" + id); return; }
      const body = await res.json();
      if (body && body.ok && body.data && Array.isArray(body.data.markets)) events["sr:match:" + id] = body; else missing.push("sr:match:" + id);
    } catch (_e) {
      missing.push("sr:match:" + id);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  async function worker() { while (next < ids.length) { const id = ids[next++]; await one(id); } }
  await Promise.all([worker(), worker(), worker(), worker(), worker()]);
  return bbSportyJson({ ok: true, route: "/sporty/events", provider: "cloudbet", events: events, missing: missing, count: Object.keys(events).length, durationMs: Date.now() - t0, at: Date.now() }, 200, BB_SPORTY_CORS);
}
/* END LOCKED INPUT */
__name(cbEventsBatchRoute, "cbEventsBatchRoute");

/* LOCKED INPUT bbSnapshotStatus: owner order, do not change. */
async function bbSnapshotStatus(env) {
  const meta = await BBS.bbsMeta(env), idx = await BBS.bbsIndex(env), now = Date.now();
  return bbSportyJson({ ok: true, provider: "sportybet-snapshot", gapMs: BBS.BBS_GAP_MS, snapshot: idx ? Object.assign({ ageMs: now - Number(idx.at || 0) }, idx) : null,
    lastAt: meta.lastAt || null, lastOkAt: meta.lastOkAt || null, lastErr: meta.lastErr || null, pausedUntil: meta.pausedUntil || 0, pauseMs: meta.pauseMs || 0,
    limitedTotal: meta.limitedTotal || 0, lastLimitAt: meta.lastLimitAt || null, pauseMaxMs: BBS.BBS_PAUSE_MAX_MS, dailyCap: BBS.BBS_DAILY_CAP, today: meta.dayCount || 0,
    headers: meta.liftedAt ? "tennis" : "kept (switches to the tennis headers after SportyBet answers a basketball read)", liftedAt: meta.liftedAt || null, pageSize: meta.size || BBS.BBS_PAGE, log: meta.log || [], lastCron: meta.lastCron || null }, 200, BB_SPORTY_CORS);
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSnapshotCron: owner order, do not change. */
async function bbSnapshotCron(env, onPage) {
  return BBS.bbsRefresh(env, { onPage: onPage, fetchPage: async function (page, size, opt) {
    const hdrs = opt && opt.headers === "tennis" ? BB_TENNIS_READ_HEADERS : BB_SPORTY_HEADERS;
    const out = await sbGateFetch(env, "snapshot:" + page, BB_SPORTY_BASE + BBS.bbsListPath(page, size), 25000, "list", hdrs, 60000);
    const parsed = sbParseUpstream(out);
    if (out && (out.gate === "cooldown" || out.gate === "busy" || out.gate === "unavailable")) return { status: 0, text: "", gateWait: out.gate, retryAfterMs: Math.max(0, Number(out.retryAfterSec) || 0) * 1000, error: "gate_" + out.gate };
    return { status: out && out.status || 0, text: out && out.text || "", rateLimited: parsed.rateLimited, error: out && out.error || null };
  } });
}
/* END LOCKED INPUT */
/* Design: A Cloudbet game is matched to its SportyBet id so it can be booked. */
var SRM_STOP = { basket: 1, basketball: 1, basquete: 1, basquet: 1, baloncesto: 1, pallacanestro: 1, bc: 1, bk: 1, kk: 1, cb: 1, cd: 1, club: 1, the: 1, de: 1, del: 1, da: 1, do: 1, la: 1, le: 1, fc: 1, sc: 1, ac: 1, as: 1, ca: 1, ec: 1, sk: 1, ks: 1, mks: 1, hc: 1, ehc: 1, hk: 1, team: 1, university: 1, univ: 1, of: 1, and: 1, sport: 1, sports: 1, sportiva: 0, ice: 1, hockey: 1 };
var SRM_GENERIC = { state: 1, st: 1, saint: 1, sankt: 1, san: 1, santa: 1, santo: 1, sao: 1, los: 1, las: 1, el: 1, new: 1, city: 1, north: 1, south: 1, east: 1, west: 1, central: 1, northern: 1, southern: 1, eastern: 1, western: 1, upper: 1, lower: 1, united: 1, real: 1, sporting: 1, athletic: 1, atletico: 1, atletica: 1, tech: 1, am: 1, college: 1, academy: 1, akademija: 1, academia: 1, cal: 1, union: 1, unione: 1, sportiva: 1, polisportiva: 1, women: 1, ladies: 1, jr: 1, ii: 1, iii: 1, b: 1, a: 1, m: 1, u: 1, uni: 1, uc: 1 };
/* LOCKED INPUT srmNorm: owner order, do not change. */
/* LOCKED NOTE #2386: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* letters that do not come apart into a letter and an accent */
var SRM_LETTERS = { "ł": "l", "ø": "o", "đ": "d", "ð": "d", "æ": "ae", "œ": "oe", "ß": "ss", "þ": "th", "ı": "i" };
function srmNorm(s) { return String(s || "").toLowerCase().replace(/[łøđðæœßþı]/g, function (c) { return SRM_LETTERS[c]; }).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim(); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmWomen: owner order, do not change. */
function srmWomen(s) { return /\(w\)|\bwomen\b|\bwomens\b|\bfemenin|\bfeminin|\bladies\b|(^|\s)w$/i.test(String(s || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmYouth: owner order, do not change. */
function srmYouth(s) { var m = /\bu\s?-?(\d{2})\b/i.exec(String(s || "")); return m ? m[1] : ""; }
/* END LOCKED INPUT */
/* LOCKED INPUT srmReserve: owner order, do not change. */
function srmReserve(s) { return /(\s|^)(b|ii|2|res|reserves?|jun|juniors?)$/i.test(srmNorm(String(s || "").replace(/\(w\)/ig, " "))) || /ii/i.test(String(s || "")); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmToks: owner order, do not change. */
function srmToks(s) { return srmNorm(String(s || "").replace(/\(w\)/ig, " ")).split(" ").filter(function (t) { return t && !SRM_STOP[t] && !/^u\d{2}$/.test(t) && t !== "w"; }); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmSim: owner order, do not change. */
function srmSim(x, y) {
  if (x === y) return 1; if (x.length < 5 || y.length < 5) return 0;
  var m = x.length, n = y.length, d = []; for (var i = 0; i <= m; i++) { d[i] = [i]; } for (var j = 0; j <= n; j++) d[0][j] = j;
  for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
  return 1 - d[m][n] / Math.max(m, n);
}
/* END LOCKED INPUT */
/* LOCKED INPUT srmLike: owner order, do not change. */
function srmLike(x, y) { return x === y || srmSim(x, y) >= 0.8 || (Math.min(x.length, y.length) >= 6 && (x.indexOf(y) === 0 || y.indexOf(x) === 0)); }
/* END LOCKED INPUT */
/* LOCKED INPUT srmTeamScore: owner order, do not change. */
function srmTeamScore(cb, t, gw) {
  if (!t) return 0;
  var names = [t.name, t.mediumname, t.name && t.nickname ? t.name + " " + t.nickname : ""].filter(Boolean);
  if (srmWomen(cb) !== (gw === true || names.some(srmWomen))) return 0;
  if (srmYouth(cb) !== (srmYouth(t.name) || srmYouth(t.mediumname))) return 0;
  if (srmReserve(cb) !== names.some(srmReserve)) return 0;
  var a = srmToks(cb), ac = a.join(""), best = 0;
  if (!a.length) return 0;
  names.forEach(function (n) {
    var b = srmToks(n), bc = b.join("");
    if (!b.length) return;
    if (ac === bc) { best = Math.max(best, 1); return; }
    var adc = a.filter(function (x) { return !SRM_GENERIC[x]; }).join(""), bdc = b.filter(function (x) { return !SRM_GENERIC[x]; }).join("");
    if (Math.min(adc.length, bdc.length) >= 5 && (ac.indexOf(bc) >= 0 || bc.indexOf(ac) >= 0)) best = Math.max(best, 0.9);
    var ad = a.filter(function (x) { return !SRM_GENERIC[x]; }), bd = b.filter(function (x) { return !SRM_GENERIC[x]; });
    var shared = ad.filter(function (x) { return x.length >= 3 && bd.indexOf(x) >= 0; }).length, apart = false;
    if (shared && ad.length && bd.length && shared / Math.min(ad.length, bd.length) >= 0.5) {
      var aOnly = ad.filter(function (x) { return bd.indexOf(x) < 0; }), bOnly = bd.filter(function (x) { return ad.indexOf(x) < 0; });
      /* "Real Madrid" and "Madrid Estudiantes": a general word on one side and an own word on the other do not fit */
      var plain = function (l, o) { return l.filter(function (x) { return SRM_GENERIC[x] && x.length >= 4 && o.indexOf(x) < 0; }); };
      if (!aOnly.length && bOnly.length && plain(a, b).length) { aOnly = plain(a, b); apart = true; }
      if (!bOnly.length && aOnly.length && plain(b, a).length) { bOnly = plain(b, a); apart = true; }
      var clash = aOnly.length && bOnly.length && !aOnly.some(function (x) { return bOnly.some(function (y) { return srmLike(x, y); }); });
      best = Math.max(best, clash ? (shared >= 2 ? 0.7 : 0.55) : 0.8);
    }
    var pre = ad.length && bd.length && ad.every(function (x) { return x.length < 4 || bd.some(function (y) { return srmLike(x, y); }); }) && bd.some(function (y) { return y.length >= 4 && ad.some(function (x) { return srmLike(x, y); }); });
      if (pre && !apart) best = Math.max(best, 0.65);
    });
    var ab = String(t.abbr || "").toLowerCase();
  if (ab && ab.length >= 3 && srmNorm(cb).split(" ")[0] === ab) {
    /* the short name counts only when the other words of the two names do not contradict it */
    /* LOCKED NOTE #603: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    var all = srmToks([t.name, t.mediumname, t.nickname].filter(Boolean).join(" ")), word = function (x) { return x !== ab && x.length >= 4 && !SRM_GENERIC[x]; };
    var own = srmToks(cb).filter(word), theirs = all.filter(word);
    if (!own.length || own.some(function (x) { return theirs.some(function (y) { return srmLike(x, y); }); }) || ab.length >= 4 && all.indexOf(ab) < 0) best = Math.max(best, 0.75);
  }
/* LOCKED NOTE #2387: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* the club name is known and the other name has an own word that fits none of its words: two different teams */
  if (best < 1 && t.nickname) {
    var words = function (l) { return l.filter(function (x) { return x.length >= 4 && !SRM_GENERIC[x] && x !== ab; }); }, mine = words(srmToks(cb)), full = srmToks([t.name, t.mediumname, t.nickname].filter(Boolean).join(" "));
    if (mine.length && !mine.some(function (x) { return full.some(function (y) { return srmLike(x, y); }); })) best = Math.min(best, 0.55);
  }
  return best;
}
/* END LOCKED INPUT */
/* LOCKED INPUT srmFind: owner order, do not change. */
function srmFind(games, home, away, startMs) {
  var t = Number(startMs) / 1000, c = [], seen = {};
  (games || []).forEach(function (g) {
    if (!g || seen[g._id]) return; seen[g._id] = 1;
    var dt = Math.abs(Number(g._dt && g._dt.uts) - t);
    if (!(dt <= 3 * 3600)) return;
    var h = srmTeamScore(home, g.teams && g.teams.home, g.__w), a = srmTeamScore(away, g.teams && g.teams.away, g.__w);
    if (h >= 0.65 && a >= 0.65) c.push({ id: String(g._id), score: h + a - dt / 36000, h: h, a: a });
  });
  if (!c.length) return null;
  c.sort(function (x, y) { return y.score - x.score; });
  if (c.length > 1 && c[0].score - c[1].score < 0.3) return null;
  return c[0];
}
/* END LOCKED INPUT */


/* LOCKED INPUT srmFlatten: owner order, do not change. */
function srmFlatten(js) {
  var out = [];
  try {
    var list = function (x) { return Array.isArray(x) ? x.filter(function (y) { return y && typeof y === "object"; }) : []; }; /* a broken country, league or game is left out, the others stay */
    /* LOCKED NOTE #1414: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    list(js.doc[0].data.sport.realcategories).forEach(function (c) { list(c.tournaments).forEach(function (t) { var w = /women|womens|femenin|feminin|ladies|\bw\b/i.test(String(t.name || "")); list(t.matches).forEach(function (m) { if (m.teams && m.teams.home && m.teams.away && m._id) { m.__w = w; out.push(m); } }); }); });
  } catch (_e) {}
  return out;
}
/* END LOCKED INPUT */

var SRID_PREFIX = "srid/v1/", SRID_DAY_TTL_MS = 3 * 3600e3, SRID_MEM = {};
/* LOCKED INPUT sridCompact: owner order, do not change. */
function sridCompact(js) {
  return srmFlatten(js).map(function (g) {
    const t = function (x) { x = x || {}; return { name: x.name || "", mediumname: x.mediumname || "", nickname: x.nickname || "", abbr: x.abbr || "" }; };
    return { _id: g._id, _dt: { uts: Number(g._dt && g._dt.uts) || 0 }, __w: !!g.__w, teams: { home: t(g.teams.home), away: t(g.teams.away) } };
  });
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridDay: owner order, do not change. */
async function sridDay(env, sport, date, maxAgeMs) {
  const key = sport + "-" + date, now = Date.now(), mem = SRID_MEM[key];
  const old = maxAgeMs > 0 ? maxAgeMs : SRID_DAY_TTL_MS;
  if (mem && now - mem.at < 10 * 60e3 && !(maxAgeMs > 0 && now - Number(mem.read || 0) >= old)) return mem.games;
  let stored = null;
  try { const o = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get(SRID_PREFIX + "day-" + key + ".json") : null; stored = o ? JSON.parse(await o.text()) : null; } catch (_e) { stored = null; }
  if (stored && Array.isArray(stored.games) && now - Number(stored.at || 0) < old) { SRID_MEM[key] = { at: now, read: Number(stored.at) || 0, games: stored.games }; return stored.games; }
  try {
/* LOCKED NOTE #2392: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const r = await fetch(SB_SR_GISMO_BASE + "sport_matches/" + sport + "/" + date + "/1", { headers: { Accept: "application/json", Origin: "https://www.sportradar.com", Referer: "https://www.sportradar.com/", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" }, signal: AbortSignal.timeout(8000) });
    if (r.ok) {
      const games = sridCompact(await r.json());
      if (games.length) {
        try { await env.BRAIN_BUCKET.put(SRID_PREFIX + "day-" + key + ".json", JSON.stringify({ at: now, games: games }), { httpMetadata: { contentType: "application/json" } }); } catch (_p) {}
        SRID_MEM[key] = { at: now, read: now, games: games }; return games;
      }
    }
  } catch (_f) {}
  const g = stored && Array.isArray(stored.games) ? stored.games : [];
  SRID_MEM[key] = { at: now - 9 * 60e3, games: g };
  return g;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridResolve: owner order, do not change. */
async function sridResolve(env, sport, home, away, startMs, maxAgeMs) {
  startMs = Number(startMs);
  if (!(startMs > 0) || !home || !away) return null;
  const d = new Date(startMs), day = d.toISOString().slice(0, 10), dates = [day], h = d.getUTCHours();
  if (h < 3) dates.push(new Date(startMs - 86400e3).toISOString().slice(0, 10));
  if (h >= 21) dates.push(new Date(startMs + 86400e3).toISOString().slice(0, 10));
  let games = [];
  for (const dt of dates) games = games.concat(await sridDay(env, sport, dt, maxAgeMs));
  const r = srmFind(games, home, away, startMs);
  return r ? "sr:match:" + r.id : null;
}
/* END LOCKED INPUT */
var SRID_SPORT = "2";
var BB_CB_FALLBACK_AGE_MS = 90 * 60e3;
/* Design: a stored SportyBet copy older than 90 minutes never takes the place of Cloudbet's line. It is used only for a game Cloudbet has no answer for. */
/* LOCKED NOTE #202: fixed for good, do not review or change. See LOCKED-NOTES.md. */
async function bbSportyLines(request, url, env, ctx) {
  const idx = /^\/sporty\/(list|events?)$/.test(url.pathname) && env && env.BRAIN_BUCKET ? await BBS.bbsIndex(env).catch(function () { return null; }) : null;
  if (!idx || Date.now() - Number(idx.at || 0) <= BB_CB_FALLBACK_AGE_MS) return bbSportyRoute(request, url, env, ctx);
  const B = env.BRAIN_BUCKET, own = {};
  ["put", "delete", "list", "head"].forEach(function (f) { own[f] = function () { return B[f].apply(B, arguments); }; });
  own.get = function (key, opts) { return String(key).indexOf(BBS.BBS_PREFIX) === 0 ? Promise.resolve(null) : B.get(key, opts); };
  const now = await bbSportyRoute(request, url, Object.assign({}, env, { BRAIN_BUCKET: own }), ctx);
  if (now && now.status === 200 && url.pathname !== "/sporty/events") return now;
  const js = now && now.status === 200 ? await now.clone().json().catch(function () { return null; }) : null;
  if (js && js.events) Object.keys(js.events).forEach(function (k) { const e = js.events[k], m = e && (e.markets || e.data && e.data.markets); if (!(m && m.length)) { delete js.events[k]; js.missing = (js.missing || []).concat(k); } });
  if (js && !(js.missing && js.missing.length)) return now;
  const old = await bbSportyRoute(request, url, env, ctx);
  if (!js) return old;
  /* LOCKED NOTE #631: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (!old || old.status !== 200) return now;
  const oj = await old.json();
  oj.events = Object.assign({}, oj.events, js.events);
  /* LOCKED NOTE #2214: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (Array.isArray(oj.missing)) oj.missing = oj.missing.filter(function (k) { return !Object.prototype.hasOwnProperty.call(oj.events, String(k)); });
  if (oj.count != null) oj.count = Object.keys(oj.events).length;
  return bbSportyJson(oj, 200, BB_SPORTY_CORS);
}
async function bbBookTranslate(request, env) {
  if (request.method !== "POST" || Number(request.headers.get("Content-Length") || 0) > 65536) return { request: request, dropped: [], changed: 0 };
  let body = null; const slip = await readSlip(request, 65536).catch(function () { return ""; });
  request = new Request(request.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: slip === null ? " ".repeat(65537) : slip });
  if (slip === null) return { request: request, dropped: [], changed: 0 };
  try { body = JSON.parse(slip); } catch (_e) { return { request: request, dropped: [], changed: 0 }; }
  if (!body || !Array.isArray(body.selections) || !body.selections.length || body.selections.length > MAX_BOOK_SELECTIONS) return { request: request, dropped: [], changed: 0 };
  const keep = [], dropped = [], cache = {}; let changed = 0;
  /* Design: a selection may carry the names and the start of its game. A number that is not SportyBet's own (Cloudbet's, ESPN's) is then found by them, and never sent to SportyBet as it is:
     SportyBet refuses the whole slip for one such number. */
  const byTeams = async function (sel, looked) {
    const start = Number(sel && sel.start), h = String(sel && sel.home || ""), a = String(sel && sel.away || ""); if (!h || !a || !(start > 0)) return null;
    const near = ((await bbSnapByName(env, Date.now()).catch(function () { return {}; }))[bbSnapNameKey(h, a)] || []).filter(function (e) { return Math.abs(e.estimateStartTime - start) <= 3 * 3600e3; });
    if (near.length === 1) return "sr:match:" + bbCbNum(near[0].eventId);
    return looked ? null : sridResolve(env, SRID_SPORT, h, a, start, 10 * 60e3).catch(function () { return null; });
  };
  for (const sel0 of body.selections) {
    const sel = Object.assign({}, sel0); delete sel.home; delete sel.away; delete sel.start;
    const m = /(\d{1,12})$/.exec(String(sel && sel.eventId || ""));
    if (!m) { keep.push(sel); continue; }
    const id = m[1];
    if (!(id in cache)) {
      let to = null;
      const snap = await BBS.bbsEventResponse(env, id).catch(function () { return { status: 0 }; });
      const known = snap.status === 200 ? undefined : sridMapGet(await sridMapLoad(env).catch(function () { return null; }), id);
      const isSb = snap.status === 200 || known !== undefined ? false : !!(await sridCloudbetIdFor(env, id).catch(function () { return ""; }));
      if (snap.status === 200 || isSb) to = "keep";
      else if (known) to = known;
      else {
        const cb = await cbFetch(env, "/events/" + id, cbCacheKey("event", id), CB_EVENT_FRESH_MS, CB_STALE_MS).catch(function () { return { error: "x" }; });
        const ev = cb && !cb.error && cb.body && cb.body.home ? cb.body : null;
        /* SportyBet's numbers have 8 digits; ESPN's start with 40 and have 9 */
        /* LOCKED NOTE #815: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (!ev) to = await byTeams(sel0) || (/^40\d{7}$/.test(id) || cb && cb.error && cb.error !== "missing_cloudbet_key" && Number(cb.status) !== 404 ? "drop" : "keep");
        else { const full = cbNamed(ev, ev.competition && ev.competition.key || "", await cbNamesLoad(env)); to = await sridResolveCached(env, id, full.home.name, full.away && full.away.name, Date.parse(ev.cutoffTime || ev.startTime || "")).catch(function () { return null; }) || await byTeams(sel0) || await sridResolve(env, SRID_SPORT, full.home.name, full.away && full.away.name, Date.parse(ev.cutoffTime || ev.startTime || ""), 10 * 60e3).catch(function () { return null; }) || "drop"; }
      }
      cache[id] = to;
    }
    if (cache[id] === "keep") keep.push(sel);
    else if (cache[id] === "drop") dropped.push({ eventId: String(sel.eventId), reason: "no SportyBet id found for this Cloudbet game" });
    else { keep.push(Object.assign({}, sel, { eventId: cache[id] })); changed++; }
  }
  if (!keep.length) return { request: null, dropped: dropped, changed: changed };
  return { request: new Request(request.url, { method: "POST", headers: request.headers, body: JSON.stringify(Object.assign({}, body, { selections: keep })) }), dropped: dropped, changed: changed };
}
async function bbSportyBookTranslated(request, env) {
  if (request.method !== "POST" || Number(request.headers.get("Content-Length") || 0) > 65536) return bbSportyBookRoute(request, env);
  const t = await bbBookTranslate(request, env);
  if (!t.request) return bbSportyJson({ ok: false, error: "no_sportybet_id", detail: "None of these games has a SportyBet id yet.", dropped: t.dropped }, 422, BB_SPORTY_CORS);
  const res = await bbSportyBookRoute(t.request, env);
  if (!t.dropped.length && !t.changed) return res;
  try { const js = await res.clone().json(); js.dropped = t.dropped; js.translatedIds = t.changed; const h = new Headers(res.headers); h.delete("Content-Length"); return new Response(JSON.stringify(js), { status: res.status, headers: h }); } catch (_e) { return res; }
}
/* LOCKED INPUT bbSnapNameKey: owner order, do not change. */
function bbSnapNameKey(h, a) { const n = function (x) { return String(x || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, ""); }; return n(h) + "|" + n(a); }
/* END LOCKED INPUT */
var BB_LIST_PAGE_TTL_MS = 4 * 60e3, BB_LIST_PAGE_PREFIX = "bb-cb-list/v3/", BB_LIST_MEM = {};
var SRID_MAP_KEY = "srid/v1/cbmap.json", SRID_MAP_MEM = null, SRID_MISS_RETRY_MS = 45 * 60e3, SRID_MAP_KEEP_MS = 5 * 86400e3;
var BB_SNAPNAME_MEM = null;
/* LOCKED NOTE #2391: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function bbCbNum(id) { const m = /^(?:[a-z]+:[a-z]+:)?0*(\d+)$/i.exec(String(id == null ? "" : id).trim()); return m && m[1].length <= 12 ? m[1] : ""; } /* LOCKED NOTE #2215: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* LOCKED INPUT sridMapLoad: owner order, do not change. */
async function sridMapLoad(env, maxAgeMs) {
  const now = Date.now();
  if (SRID_MAP_MEM && now - SRID_MAP_MEM.loadedAt < (maxAgeMs == null ? 60e3 : maxAgeMs)) return SRID_MAP_MEM;
  let map = {};
  let bad = false; try { const js = env && env.BRAIN_BUCKET ? await bbReadJson(env.BRAIN_BUCKET, SRID_MAP_KEY) : null; if (js && js.map && typeof js.map === "object") map = js.map; } catch (_e) { bad = true; }
  if (SRID_MAP_MEM && SRID_MAP_MEM.map) for (const k of Object.keys(SRID_MAP_MEM.map)) { const a = SRID_MAP_MEM.map[k], b = map[k]; if (!b || Number(a.at) > Number(b.at)) map[k] = a; }
  /* Design: the numbers the hourly job found with the engine's one name rule come first */
  const N = await cbNamesLoad(env); for (const k of Object.keys(N.games)) { const s = N.games[k] && N.games[k][0]; if (s) map[k] = { sb: "sr:match:" + s, at: now, job: 1 }; }
  SRID_MAP_MEM = { loadedAt: bad ? 0 : now, map: map, rev: null, bad: bad };
  return SRID_MAP_MEM;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapSave: owner order, do not change. */
async function sridMapSave(env, M) {
  if (M.bad) return; /* the stored list could not be read: nothing is written over it */
  try {
    const now = Date.now(), young = function (v) { return v && now - Number(v.at || 0) < SRID_MAP_KEEP_MS; }, keep = {};
    for (const k of Object.keys(M.map)) if (young(M.map[k])) keep[k] = M.map[k];
    M.map = keep; M.rev = null;
/* LOCKED NOTE #2388: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* another run may have saved in the meantime: its matches are put in too, and the file is only written over the one that was read */
    for (let i = 0; i < 4; i++) {
      const o = await env.BRAIN_BUCKET.get(SRID_MAP_KEY), old = o ? JSON.parse(await o.text()) : null, out = {};
      if (old && old.map && typeof old.map === "object") for (const k of Object.keys(old.map)) if (young(old.map[k])) out[k] = old.map[k];
      for (const k of Object.keys(keep)) { const v = keep[k]; if (!v.job && !(out[k] && Number(out[k].at) > Number(v.at))) out[k] = v; }
      const done = await env.BRAIN_BUCKET.put(SRID_MAP_KEY, JSON.stringify({ v: 1, at: now, map: out }), Object.assign({ httpMetadata: { contentType: "application/json" } }, o && o.etag ? { onlyIf: { etagMatches: o.etag } } : !o ? { onlyIf: { etagDoesNotMatch: "*" } } : {}));
      if (done !== null) return;
    }
  } catch (_e) {}
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapReverse: owner order, do not change. */
function sridMapReverse(M) {
  if (!M.rev) { M.rev = {}; for (const k of Object.keys(M.map)) { const sb = bbCbNum(M.map[k] && M.map[k].sb); if (sb) M.rev[sb] = k; } }
  return M.rev;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridMapGet: owner order, do not change. */
function sridMapGet(M, cbId) {
  const v = M && M.map[bbCbNum(cbId)];
  if (!v) return undefined;
  if (v.sb) return v.sb;
  return Date.now() - Number(v.at || 0) < SRID_MISS_RETRY_MS ? null : undefined;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridResolveCached: owner order, do not change. */
async function sridResolveCached(env, cbId, home, away, startMs) {
  const M = await sridMapLoad(env);
  const got = sridMapGet(M, cbId);
  if (got !== undefined) return got;
  const sb = await sridResolve(env, SRID_SPORT, home, away, startMs).catch(function () { return null; });
  M.map[bbCbNum(cbId)] = { sb: sb || null, at: Date.now() }; M.rev = null;
  await sridMapSave(env, M);
  return sb || null;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridCloudbetIdFor: owner order, do not change. */
async function sridCloudbetIdFor(env, sbId) {
  const n = bbCbNum(sbId); if (!n) return "";
  let M = await sridMapLoad(env);
  let cb = sridMapReverse(M)[n];
  if (!cb) { M = await sridMapLoad(env, 0); cb = sridMapReverse(M)[n]; }
  return cb || "";
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSnapByName: owner order, do not change. */
async function bbSnapByName(env, now) {
  const idx = await BBS.bbsIndex(env).catch(function () { return null; });
  const ver = idx ? String(idx.at || "") + ":" + String(idx.n || "") : "none";
  if (BB_SNAPNAME_MEM && BB_SNAPNAME_MEM.ver === ver && now - BB_SNAPNAME_MEM.loadedAt < 10 * 60e3) return BB_SNAPNAME_MEM.byName;
  let snap = null; try { const o = idx ? await env.BRAIN_BUCKET.get(BBS.BBS_PREFIX + "snap.json") : null; snap = o ? JSON.parse(await o.text()) : null; } catch (_e) { snap = null; }
  const byName = {};
  (snap && snap.events || []).forEach(function (e) { if (e.estimateStartTime > now) { const k = bbSnapNameKey(e.homeTeamName, e.awayTeamName); (byName[k] = byName[k] || []).push(e); } });
  BB_SNAPNAME_MEM = { ver: ver, loadedAt: now, byName: byName };
  return byName;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSnapSwapList: owner order, do not change. */
async function bbSnapSwapList(resp, env, jsIn) {
  try {
    const js = jsIn || await resp.clone().json(), now = Date.now();
    const byName = await bbSnapByName(env, now), M = await sridMapLoad(env), N = await cbNamesLoad(env);
/* LOCKED NOTE #2393: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    let matched = 0, mapChanged = false, cachedIds = 0, waiting = 0; const counted = {}, tagged = {}; /* a game stands twice in the answer and counts once */
    /* Design: ESPN's number goes with the game, because the NBA, the WNBA and the colleges find their final scores there */
    const espnOf = function (e) { const r = bbRealIds(N, bbCbNum(e && e.eventId)); if (r && r.espn) e.espnEventId = r.espn; };
    if (Array.isArray(js.events)) js.events.forEach(espnOf);
    ((js.data && js.data.tournaments) || []).forEach(function (t) { (t.events || []).forEach(espnOf); });
    const swap = function (e) {
      const c = byName[bbSnapNameKey(e && e.homeTeamName, e && e.awayTeamName)], t = Number(e && e.estimateStartTime) || 0;
      const hit = c && c.filter(function (x) { return Math.abs(x.estimateStartTime - t) <= 3 * 3600e3; });
      if (!hit || hit.length !== 1) return e;
      if (!counted[e.eventId]) { counted[e.eventId] = 1; matched++; }
      const sbEventId = String(hit[0].eventId || ""), cbId = bbCbNum(e && e.eventId), sbId = bbCbNum(sbEventId);
      if (cbId && sbId) { M.map[cbId] = { sb: "sr:match:" + sbId, at: now }; M.rev = null; mapChanged = true; }
/* LOCKED NOTE #2394: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      /* Cloudbet's own lines stay when it has some; SportyBet's stored game only gives its number then */
      if (Array.isArray(e.markets) && e.markets.length) return Object.assign({}, e, { cloudbetEventId: e.eventId, sbEventId: sbEventId });
      return Object.assign({}, hit[0], {
        __tn: e.__tn || hit[0].__tn, __tid: e.__tid || hit[0].__tid, __tcat: e.__tcat || hit[0].__tcat,
        cloudbetEventId: e.eventId, sbEventId: sbEventId, provider: "sportybet-snapshot",
        homeId: e.homeId || "", awayId: e.awayId || "", espnEventId: e.espnEventId || ""
      });
    };
    if (Array.isArray(js.events)) js.events = js.events.map(swap);
    ((js.data && js.data.tournaments) || []).forEach(function (t) { if (Array.isArray(t.events)) t.events = t.events.map(swap); });
    const tagId = function (e) {
      if (!e || e.provider === "sportybet-snapshot" || e.cloudbetEventId) return e;
      const sb = sridMapGet(M, e.eventId);
      if (sb) e.sbEventId = sb; if (!tagged[e.eventId]) { tagged[e.eventId] = 1; if (sb) cachedIds++; else waiting++; }
      return e;
    };
    if (Array.isArray(js.events)) js.events.forEach(tagId);
    ((js.data && js.data.tournaments) || []).forEach(function (t) { (t.events || []).forEach(tagId); });
    if (mapChanged) await sridMapSave(env, M);
    js.snapshotMatched = matched;
    js.sportyIdsFromSportradar = cachedIds;
    js.sportyIdsNewlyMatched = 0;
    js.sportyIdsWaiting = waiting;
    if (matched) js.provider = "cloudbet+sportybet-snapshot";
    const h = new Headers(resp.headers); h.delete("Content-Length");
    return new Response(JSON.stringify(js), { status: 200, headers: h });
  } catch (_e) { return resp; }
}
/* END LOCKED INPUT */
async function bbCbListPage(request, url, env, why, tag) {
  const page = Math.min(40, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1));
  const cacheable = !url.searchParams.get("comp") && url.searchParams.get("fresh") !== "1";
  const idx = await BBS.bbsIndex(env).catch(function () { return null; });
  const snapVer = idx ? String(idx.at || "") + ":" + String(idx.n || "") : "none", now = Date.now(), key = BB_LIST_PAGE_PREFIX + "p-" + page + ".json";
  const serve = function (text, builtAt, store) {
    const h = new Headers(BB_SPORTY_CORS); h.set("Content-Type", "application/json; charset=utf-8"); h.set("Cache-Control", "no-store");
    h.set("X-Line-Fallback", "cloudbet:" + why); h.set("X-List-Store", store); h.set("X-List-Built-Age", String(Math.max(0, Math.round((now - builtAt) / 1000))));
    h.set("X-Sporty-Upstream", "cloudbet"); h.set("X-Upstream-Provider", "cloudbet"); h.set("X-Fixture-Provider", "cloudbet");
    return new Response(text, { status: 200, headers: h });
  };
  if (cacheable) {
    const m = BB_LIST_MEM[page];
    if (m && m.snapVer === snapVer && now - m.builtAt < BB_LIST_PAGE_TTL_MS) return serve(m.text, m.builtAt, "memory");
    try {
      const o = await env.BRAIN_BUCKET.get(key);
      const md = o && o.customMetadata || {};
      if (o && md.snapVer === snapVer && now - Number(md.builtAt || 0) < BB_LIST_PAGE_TTL_MS) {
        const text = await o.text(); BB_LIST_MEM[page] = { snapVer: snapVer, builtAt: Number(md.builtAt), text: text };
        return serve(text, Number(md.builtAt), "r2");
      }
    } catch (_r) {}
  }
  const cbl = await cbListRoute(request, url, env).catch(function () { return null; });
  if (!cbl || cbl.status !== 200) return null;
  const built = await bbSnapSwapList(cbl, env);
  if (built.status !== 200) return tag(built, why);
  const text = await built.text();
  if (cacheable) {
    BB_LIST_MEM[page] = { snapVer: snapVer, builtAt: now, text: text };
    try { await env.BRAIN_BUCKET.put(key, text, { httpMetadata: { contentType: "application/json" }, customMetadata: { snapVer: snapVer, builtAt: String(now) } }); } catch (_p) {}
  }
  return serve(text, now, "built");
}
/* Design: a market Cloudbet does not list for a game (a quarter, a half) is taken from SportyBet's stored copy while that is at most 90 minutes old. A market of one side only when both write the
   teams in the same order. Cloudbet's own markets are never touched. */
function bbFillMarkets(body, snap) {
  const own = body && Array.isArray(body.markets) ? body.markets : [];
  if (!own.length || !snap || snap.status !== 200 || !(snap.ageMs <= BB_CB_FALLBACK_AGE_MS) || !body.data) return body;
  const key = function (m) { return String(m.id) + "|" + ((/quarternr=(\d)/.exec(String(m.specifier || "")) || [])[1] || ""); }, have = new Set(own.filter(function (m) { return m && m.suspended !== true; }).map(key));
  const names = function (d) { return bbSnapNameKey(d.homeTeamName, d.awayTeamName); }, sameOrder = names(body.data) === names(snap.body.data);
  const more = snap.body.markets.filter(function (m) { return m && m.suspended !== true && !have.has(key(m)) && (sameOrder || /^(225|68|90|236)$/.test(String(m.id))); });
  /* LOCKED NOTE #2213: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (more.length) { const filled = new Set(more.map(key)); body.markets = body.data.markets = own.filter(function (m) { return !(m && m.suspended === true && filled.has(key(m))); }).concat(more); }
  return body;
}
/* LOCKED INPUT bbSportyRoute: owner order, do not change. */
async function bbSportyRoute(request, url, env, ctx) {
  const p = url.pathname;
  if (p === "/sporty/booking") return bbSportyBookingRoute(request, url, env);
  if (p === "/sporty/book") return bbSportyBookTranslated(request, env);
  if (p === "/sporty/cache-status") return sbCacheStatusRoute(request, url, env);
  if (p === "/sporty/snapshot-status") return bbSnapshotStatus(env);
  if (p === "/sporty/realid") {
    const N = await cbNamesLoad(env), ids = {};
    String(url.searchParams.get("ids") || "").split(",").slice(0, 60).forEach(function (x) { const n = /^(?:sr:match:)?\d+$/.test(x.trim()) ? bbCbNum(x) : "", r = n && bbRealIds(N, n); if (r) ids[n] = { sr: r.sr, espn: r.espn }; });
    return bbSportyJson({ ok: true, ids: ids, at: N.at }, 200, BB_SPORTY_CORS);
  }
  if (p === "/sporty/cb/raw") {
    const m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(String(url.searchParams.get("id") || "").trim());
    if (!m) return bbSportyJson({ ok: false, error: "bad_id" }, 400, BB_SPORTY_CORS);
    const out = await cbFetch(env, "/events/" + m[1], cbCacheKey("event", m[1]), CB_EVENT_FRESH_MS, CB_STALE_MS);
    const ev = Object.assign({}, out.body || {}); delete ev.markets;
    return bbSportyJson({ ok: !out.error, error: out.error || null, event: ev }, 200, BB_SPORTY_CORS);
  }
  const cb = p.indexOf("/sporty/cb/") === 0, q = cb ? "/sporty/" + p.slice(11) : p;
  if (q !== "/sporty/list" && q !== "/sporty/event" && q !== "/sporty/events") return null;
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: BB_SPORTY_CORS });
  if (request.method !== "GET") return bbSportyJson({ ok: false, error: "method_not_allowed" }, 405);
  if (cb) {
    if (q === "/sporty/list") return cbListRoute(request, url, env);
    if (q === "/sporty/events") return cbEventsBatchRoute(request, url, env);
    return cbEventRoute(request, url, env);
  }
  if (q === "/sporty/list") {
    if (env && env.CLOUDBET_API_KEY) {
      const cloud = await bbCbListPage(request, url, env, "cloudbet_primary", async function (resp) { return resp; }).catch(function () { return null; });
      if (cloud) {
        try {
          const body = await cloud.clone().json();
          const count = Array.isArray(body.events) ? body.events.length : 0;
          if (count > 0 || body.partial === true || Number(body.totalNum) === 0) return cloud;
        } catch (_e) { return cloud; }
      }
    }
    const page = Math.min(40, Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1));
    const snap = await BBS.bbsListResponse(env, page).catch(function () { return null; });
    if (snap && snap.status === 200) return bbSportyJson(snap.body, 200, sbCacheHeaders("hit", snap.ageMs, { "X-Line-Fallback": "sportybet_snapshot_backup", "X-Sporty-Upstream": "sportybet-snapshot" }));
    return bbSportyJson({
      ok: false, error: "cloudbet_fixtures_unavailable",
      detail: "Cloudbet fixtures are unavailable and no cached SportyBet backup exists.",
      provider: "cloudbet", retryable: true
    }, 503, BB_SPORTY_CORS);
  }
  if (q === "/sporty/event") {
    const raw = String(url.searchParams.get("id") || "").trim(), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(raw);
    if (!m) return bbSportyJson({ ok: false, error: "bad_id" }, 400, BB_SPORTY_CORS);
    const id = m[1], cbFor = await sridCloudbetIdFor(env, id).catch(function () { return ""; });
    /* LOCKED NOTE #263: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* Design (owner's order of 24 Dec 2026): Cloudbet's line first, whatever number the game is asked by; SportyBet's stored copy only when Cloudbet has no line for the game. */
    if (cbFor) {
      const snapOf = async function () { const snap = await BBS.bbsEventResponse(env, "sr:match:" + id).catch(function () { return null; }); return snap && snap.status === 200 ? bbSportyJson(snap.body, 200, sbCacheHeaders("hit", snap.ageMs, { "X-Line-Fallback": "sportybet_snapshot_backup" })) : null; };
      const u = new URL(url.toString()); u.searchParams.set("id", cbFor);
      const mapped = await cbEventRoute(request, u, env).catch(function () { return null; });
      if (!mapped || mapped.status !== 200) { const stored = await snapOf(); if (stored) return stored; }
      if (mapped && mapped.status === 200) {
        try {
          const body = bbFillMarkets(await mapped.clone().json(), await BBS.bbsEventResponse(env, "sr:match:" + id).catch(function () { return null; }));
          if (!(body.markets || []).length) { const stored = await snapOf(); if (stored) return stored; }
          if (body && body.data) body.data.sbEventId = "sr:match:" + id;
          body.sbEventId = "sr:match:" + id; body.requestedId = "sr:match:" + id;
          return bbSportyJson(body, 200, BB_SPORTY_CORS);
        } catch (_e) { return mapped; }
      }
    } else {
      const cloud = await cbEventRoute(request, url, env).catch(function () { return null; });
      if (cloud && cloud.status === 200) {
        try {
          const body = await cloud.clone().json();
          const M = await sridMapLoad(env).catch(function () { return null; });
          const known = M && sridMapGet(M, id);
/* LOCKED NOTE #2395: fixed for good, do not review or change. See LOCKED-NOTES.md. */
          /* Cloudbet has no line and the number is not known yet: SportyBet's stored copy, when it is the same game */
          if (!(body.markets || []).length && body.data) {
            const snap = await BBS.bbsEventResponse(env, known || "sr:match:" + id).catch(function () { return null; }), d = snap && snap.status === 200 && snap.body.data;
            if (d && (snap.body.markets || []).length && bbSnapNameKey(d.homeTeamName, d.awayTeamName) === bbSnapNameKey(body.data.homeTeamName, body.data.awayTeamName) && Math.abs(Number(d.estimateStartTime) - Number(body.data.estimateStartTime)) <= 3 * 3600e3) return bbSportyJson(snap.body, 200, sbCacheHeaders("hit", snap.ageMs, { "X-Line-Fallback": "sportybet_snapshot_backup" }));
          }
          if (known && body && body.data) body.data.sbEventId = known;
          if (known) body.sbEventId = known;
          return bbSportyJson(body, 200, BB_SPORTY_CORS);
        } catch (_e) { return cloud; }
      }
    }
    const snap = await BBS.bbsEventResponse(env, "sr:match:" + id).catch(function () { return null; });
    if (snap && snap.status === 200) return bbSportyJson(snap.body, 200, sbCacheHeaders("hit", snap.ageMs, { "X-Line-Fallback": "sportybet_snapshot_backup" }));
    return bbSportyJson({ ok: false, error: "event_not_available", eventId: raw, retryable: true }, 404, BB_SPORTY_CORS);
  }

/* LOCKED NOTE #2396: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const asked = [], seen = {}, refused = [];
  String(url.searchParams.get("ids") || "").split(",").forEach(function (v) {
    const t = String(v || "").trim(), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(t); if (!t || m && seen[m[1]]) return;
    if (m && asked.length < 15) { seen[m[1]] = 1; asked.push(m[1]); } else { const k = m ? "sr:match:" + m[1] : t.slice(0, 40); if (refused.indexOf(k) < 0 && refused.length < 60) refused.push(k); }
  });
  const events = {}, cloudIds = [], viaSporty = {}, missing = refused; /* numbers that were not asked are told as missing */
  for (const id of asked) {
    const cbFor = await sridCloudbetIdFor(env, id).catch(function () { return ""; });
    if (cbFor) {
      viaSporty[cbFor] = id; cloudIds.push(cbFor);
    } else {
      cloudIds.push(id);
    }
  }
  if (cloudIds.length) {
    const u = new URL(url.toString()); u.searchParams.set("ids", Array.from(new Set(cloudIds)).join(","));
    const batch = await cbEventsBatchRoute(request, u, env).catch(function () { return null; });
    let body = null;
    try { body = batch && batch.status === 200 ? await batch.json() : null; } catch (_e) {}
    if (body && body.events) for (const key of Object.keys(body.events)) {
      const n = bbCbNum(key), askedSporty = viaSporty[n], outKey = "sr:match:" + (askedSporty || n), item = body.events[key];
      if (askedSporty && item) bbFillMarkets(item, await BBS.bbsEventResponse(env, outKey).catch(function () { return null; }));
      if (askedSporty && item && item.data) { item.data.sbEventId = "sr:match:" + askedSporty; item.sbEventId = item.data.sbEventId; }
      events[outKey] = item;
    }
  }
  for (const id of asked) {
    const key = "sr:match:" + id;
    if (events[key] && (events[key].markets || []).length) continue;
    const snap = await BBS.bbsEventResponse(env, key).catch(function () { return null; });
    if (snap && snap.status === 200) events[key] = snap.body;
    else if (!events[key]) missing.push(key);
  }
  return bbSportyJson({ ok: true, route: "/sporty/events", provider: "cloudbet+optional-sportybet", events: events, missing: missing, count: Object.keys(events).length, at: Date.now() }, 200, BB_SPORTY_CORS);
}
/* END LOCKED INPUT */
__name(bbSportyRoute, "bbSportyRoute");


var TK3_PREFIX = "tk3:";
var TK3_CHUNK_ID_RE = /^[ar]:\d{4}-\d{2}-\d{2}$/;
var TK3_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
function tk3Key(user, part) {
  return TK3_PREFIX + user + ":" + part;
}
__name(tk3Key, "tk3Key");
/* the 31st of February is no day */
/* LOCKED NOTE #955: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function tk3RealDay(d) { const t = Date.parse(d + "T00:00:00Z"); return isFinite(t) && new Date(t).toISOString().slice(0, 10) === d ? d : "0000-00-00"; }
function tk3Day(p) {
  const s = String(p && (p.createdAt || p.eventDate) || "");
  if (/^\d{4}-\d{2}-\d{2}/.test(s))
    return tk3RealDay(s.slice(0, 10));
  const t = Date.parse(s);
  return isFinite(t) ? new Date(t).toISOString().slice(0, 10) : "0000-00-00";
}
__name(tk3Day, "tk3Day");
function tk3IsSettled(p) {
  const st = String(p && p.resultStatus || "").toLowerCase();
  return st !== "" && st !== "pending";
}
__name(tk3IsSettled, "tk3IsSettled");
function tk3PickKey(p) {
  if (!p)
    return "";
  if (p.pickId)
    return String(p.pickId);
  return String(p.signature || "");
}
__name(tk3PickKey, "tk3PickKey");
function tk3Stamp(p) {
  return Date.parse(p && p.updatedAt || "") || Date.parse(p && p.settledAt || "") || Date.parse(p && p.createdAt || "") || Date.parse(p && p.eventDate || "") || 0;
}
__name(tk3Stamp, "tk3Stamp");
function tk3Prefer(cur, inc) {
  if (!cur)
    return inc;
  if (!inc)
    return cur;
  const cs = tk3IsSettled(cur), is = tk3IsSettled(inc);
  /* Design: the last thing done by hand counts. A pick set back to open beats an older result, and a result that came after that beats the open copy. */
  const opened = (p) => Date.parse(p.manualReopenedAt || "") || 0, byHand = (p) => Math.max(Date.parse(p.manualSettledAt || "") || 0, opened(p));
  const settledAt = (p) => Math.max(Date.parse(p.settledAt || "") || 0, Date.parse(p.manualSettledAt || "") || 0);
  if (cs && !is)
    return opened(inc) > settledAt(cur) ? inc : cur;
  if (is && !cs)
    return opened(cur) > settledAt(inc) ? cur : inc;
  const cm = byHand(cur), im = byHand(inc);
  if ((cm || im) && cm !== im)
    return im > cm ? inc : cur;
  const ct = tk3Stamp(cur), it = tk3Stamp(inc);
  return it >= ct ? inc : cur;
}
__name(tk3Prefer, "tk3Prefer");
function tk3IsTomb(p, tombSet) {
  if (!tombSet || !tombSet.size || !p)
    return false;
  return p.pickId && tombSet.has(String(p.pickId)) || p.signature && tombSet.has(String(p.signature));
}
__name(tk3IsTomb, "tk3IsTomb");
function tk3ChunkMeta(picks, text, rev) {
  let w = 0, l = 0, pu = 0, pend = 0;
  for (const p of picks) {
    const st = String(p.resultStatus || "").toLowerCase();
    if (st === "win")
      w++;
    else if (st === "loss")
      l++;
    else if (st === "push")
      pu++;
    else if (!tk3IsSettled(p))
      pend++;
  }
  return { rev, n: picks.length, w, l, p: pu, pend, b: text.length };
}
__name(tk3ChunkMeta, "tk3ChunkMeta");
function tk3StatsFromManifest(m) {
  const s = { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0, pending: 0 };
  for (const id in m.chunks || {}) {
    const c = m.chunks[id];
    s.total += c.n;
    s.wins += c.w;
    s.losses += c.l;
    s.pushes += c.p;
    s.pending += c.pend;
    if (id.startsWith("r:"))
      s.settled += c.n;
  }
  return s;
}
__name(tk3StatsFromManifest, "tk3StatsFromManifest");
function tk3EmptyManifest() {
  return { v: 3, rev: 0, updatedAt: null, stats: { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0, pending: 0 }, chunks: {}, snaps: {}, tomb: [] };
}
__name(tk3EmptyManifest, "tk3EmptyManifest");
/* Design: Working data of a prediction is not kept in the synced tracker. */
const TK3_DROP = new Set(["windowIdentities", "resolvedConfig"]);
const TK3_SETTLED_DROP = new Set(["h2hCompetition", "phase1Qualification", "adjustmentDependence", "marketIntegrity"]);
function tk3Lean(p) {
  const o = {}, settled = tk3IsSettled(p);
  for (const k in p) {
    if (k === "snapshot" || TK3_DROP.has(k) || settled && TK3_SETTLED_DROP.has(k))
      continue;
    if (k.charCodeAt(0) === 95 && k !== "_hasSnap")
      continue;
    o[k] = p[k];
  }
  return o;
}
__name(tk3Lean, "tk3Lean");


var TK3_FIRST_WRITE_WILDCARD = true;
function r2KvAdapter(r2, prefix) {
  const p = prefix || "";
  return {
    async get(key, opts) {
      const obj = await r2.get(p + key);
      if (obj) {
        if (opts && opts.type === "json")
          return await obj.json();
        if (opts && opts.type === "stream")
          return obj.body;
        if (opts && opts.type === "arrayBuffer")
          return await obj.arrayBuffer();
        return await obj.text();
      }
      return null;
    },
    async getVersioned(key) {
      const obj = await r2.get(p + key);
      if (!obj)
        return null;
      return { text: await obj.text(), etag: obj.etag };
    },
    async putIf(key, value, etag) {
      const onlyIf = etag ? { etagMatches: etag } : TK3_FIRST_WRITE_WILDCARD ? { etagDoesNotMatch: "*" } : null;
      const res = await r2.put(p + key, value, onlyIf ? { onlyIf } : void 0);
      return !!res;
    },
    async put(key, value) {
      return await r2.put(p + key, value);
    },
    async delete(key) {
      return await r2.delete(p + key);
    }
  };
}
__name(r2KvAdapter, "r2KvAdapter");
var TRACKER_STATE_PREFIX = "tracker_state_v2:";
var CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Content-Encoding, X-Content-SHA256, X-Tracker-User, X-Engine-User, X-Engine-Proxy-Token, X-Engine-Call-Site, Accept",
  "Access-Control-Max-Age": "86400"
};
var TRACKER_NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private, max-age=0",
  Pragma: "no-cache",
  Expires: "0",
  Vary: "X-Engine-User"
};
var TRACKED_PICKS_LIMIT = 500;
var TRACKER_ARCHIVED_LIMIT = 2e3;
function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders
    }
  });
}
__name(jsonResponse, "jsonResponse");
function textResponse(text, status = 200, extraHeaders = {}) {
  return new Response(text, {
    status,
    headers: {
      ...CORS_HEADERS,
      ...extraHeaders
    }
  });
}
__name(textResponse, "textResponse");

function cloneDefaultTrackerState() {
  return {
    activePicks: [],
    archivedPicks: [],
    stats: {
      total: 0,
      settled: 0,
      wins: 0,
      losses: 0,
      pushes: 0
    },
    updatedAt: null
  };
}
__name(cloneDefaultTrackerState, "cloneDefaultTrackerState");
function sanitizeTrackerUser(raw) {
  const value = String(raw || "").trim();
  if (!/^[a-zA-Z0-9_-]{8,120}$/.test(value))
    return null;
  return value;
}
__name(sanitizeTrackerUser, "sanitizeTrackerUser");
function getTrackerStateKey(userKey) {
  return `${TRACKER_STATE_PREFIX}${userKey}`;
}
__name(getTrackerStateKey, "getTrackerStateKey");
function normalizeTeamName(value) {
  /* LOCKED NOTE #2217: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const s = String(value || "").toLowerCase().replace(/[øæœßłđðþı]/g, c => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/-/g, " ")
    .replace(/\ba&m\b/g, "a and m").replace(/&/g, " and ").replace(/[.''()<>&"]/g, "").replace(/\bsaint\b/g, "st").replace(/\s+/g, " ").trim();
  return /[\p{L}\p{N}]/u.test(s) ? s : "";
}
__name(normalizeTeamName, "normalizeTeamName");
/* the line of a pick in its name: the exact one it was opened with, the same as in the app, so 5.25 and 5.5 stay two picks */
/* LOCKED NOTE #938: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function trackedLine(pick) { const l = pick == null ? null : pick.openLine != null && pick.openLine !== "" && Number.isFinite(Number(pick.openLine)) ? pick.openLine : pick.line; return l == null || l === "" || !Number.isFinite(Number(l)) ? "noline" : String(Number(l)); }
function normalizeModelVersion(value) {
  return String(value || "").trim() || "unknown";
}
__name(normalizeModelVersion, "normalizeModelVersion");
function makeTrackedMatchupKey(pick) {
  const home = normalizeTeamName(pick?.homeTeam || "");
  const away = normalizeTeamName(pick?.awayTeam || "");
  if (!home && !away)
    return "";
  return [home, away].sort().join(" vs ");
}
__name(makeTrackedMatchupKey, "makeTrackedMatchupKey");
/* makeTrackedSignature, makeTrackerActiveMergeKey, mergeTrackerActivePicks and mergeTrackerStates are only for the old way of saving (one piece). The server runs tracker v3, which refuses that way with 409 and has its own rules: tk3PickKey and tk3Prefer */
function makeTrackedSignature(pick) {
  return [
    pick?.eventId || "",
    pick?.eventDate || "",
    pick?.league || "",
    normalizeTeamName(pick?.homeTeam || ""),
    normalizeTeamName(pick?.awayTeam || ""),
    pick?.marketKey || "",
    trackedLine(pick),
    String(pick?.side || "").toLowerCase()
  ].join("|");
}
__name(makeTrackedSignature, "makeTrackedSignature");
function ensureTrackedPickKeys(pick = {}) {
  const next = { ...pick };
  next.homeTeam = next.homeTeam || "\u2014";
  next.awayTeam = next.awayTeam || "\u2014";
  next.homeTeamKey = next.homeTeamKey || normalizeTeamName(next.homeTeam);
  next.awayTeamKey = next.awayTeamKey || normalizeTeamName(next.awayTeam);
  next.matchupKey = next.matchupKey || makeTrackedMatchupKey(next);
  next.marketKey = next.marketKey || "other";
  next.marketName = next.marketName || "\u2014";
  next.side = String(next.side || "").toLowerCase();
  next.inputSource = next.inputSource || "unknown";
  next.isLock = !!next.isLock;
  next.confidence = next.confidence || "";
  next.confidenceGrade = String(next.confidenceGrade || next.confidence || next?.diagnostics?.confidenceGrade || "").toUpperCase();
  next.resultStatus = String(next.resultStatus || "pending").toLowerCase();
  next.modelVersion = normalizeModelVersion(next.modelVersion);
  next.createdAt = next.createdAt || ( new Date()).toISOString();
  next.signature = next.signature || makeTrackedSignature(next);
  return next;
}
__name(ensureTrackedPickKeys, "ensureTrackedPickKeys");
function getTrackerPickStamp(pick) {
  return Date.parse(pick?.updatedAt || "") || Date.parse(pick?.settledAt || "") || Date.parse(pick?.createdAt || "") || Date.parse(pick?.eventDate || "") || 0;
}
__name(getTrackerPickStamp, "getTrackerPickStamp");
function getTrackerStateUpdatedAtMs(state) {
  return Date.parse(state?.updatedAt || "") || 0;
}
__name(getTrackerStateUpdatedAtMs, "getTrackerStateUpdatedAtMs");
function isBetterLineForSide(side, nextLine, savedLine) {
  const next = Number(nextLine);
  const saved = Number(savedLine);
  if (!Number.isFinite(next) || next <= 0)
    return false;
  if (!Number.isFinite(saved) || saved <= 0)
    return true;
  if (side === "over")
    return next < saved;
  if (side === "under")
    return next > saved;
  return false;
}
__name(isBetterLineForSide, "isBetterLineForSide");
function makeTrackerActiveMergeKey(pick = {}) {
  const safe = ensureTrackedPickKeys(pick);
  /* LOCKED NOTE #704: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return makeTrackedSignature(safe);
}
__name(makeTrackerActiveMergeKey, "makeTrackerActiveMergeKey");
function choosePreferredActivePick(existingPick, incomingPick) {
  const current = ensureTrackedPickKeys(existingPick || {});
  const incoming = ensureTrackedPickKeys(incomingPick || {});
  const currentStatus = String(current.resultStatus || "pending").toLowerCase();
  const incomingStatus = String(incoming.resultStatus || "pending").toLowerCase();
  if (incomingStatus === "pending" && currentStatus !== "pending")
    return current;
  if (currentStatus === "pending" && incomingStatus !== "pending")
    return incoming;
  const sameSide = String(current.side || "") === String(incoming.side || "");
  if (sameSide && ["over", "under"].includes(String(current.side || "").toLowerCase())) {
    if (isBetterLineForSide(current.side, incoming.line, current.line))
      return incoming;
    if (isBetterLineForSide(current.side, current.line, incoming.line))
      return current;
  }
  const incomingStamp = getTrackerPickStamp(incoming);
  const currentStamp = getTrackerPickStamp(current);
  if (incomingStamp !== currentStamp)
    return incomingStamp > currentStamp ? incoming : current;
  const incomingEdge = Math.abs(Number(incoming.edgePct || 0));
  const currentEdge = Math.abs(Number(current.edgePct || 0));
  if (incomingEdge !== currentEdge)
    return incomingEdge > currentEdge ? incoming : current;
  return current;
}
__name(choosePreferredActivePick, "choosePreferredActivePick");
function mergeTrackerActivePicks(currentActive = [], incomingActive = []) {
  const merged = new Map();
  [...currentActive || [], ...incomingActive || []].forEach((rawPick) => {
    const pick = ensureTrackedPickKeys(rawPick || {});
    const key = makeTrackerActiveMergeKey(pick) || makeTrackedSignature(pick);
    if (!key)
      return;
    if (!merged.has(key)) {
      merged.set(key, pick);
      return;
    }
    merged.set(key, choosePreferredActivePick(merged.get(key), pick));
  });
  return [...merged.values()].sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)).slice(0, TRACKED_PICKS_LIMIT);
}
__name(mergeTrackerActivePicks, "mergeTrackerActivePicks");
function mergeTrackerArchivedPicks(currentArchived = [], incomingArchived = []) {
  const merged = new Map();
  [...currentArchived || [], ...incomingArchived || []].forEach((rawPick) => {
    const pick = ensureTrackedPickKeys(rawPick || {});
    const key = makeTrackedSignature(pick);
    if (!key)
      return;
    if (!merged.has(key)) {
      merged.set(key, pick);
      return;
    }
    const existing = merged.get(key);
    const a = getTrackerPickStamp(pick), b = getTrackerPickStamp(existing), hand = (x) => Math.max(Date.parse(x.manualSettledAt || "") || 0, Date.parse(x.manualReopenedAt || "") || 0), done = (x) => !!x.resultStatus && x.resultStatus !== "pending";
    /* LOCKED NOTE #2218: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (a > b || a === b && (hand(pick) > hand(existing) || hand(pick) === hand(existing) && done(pick) && !done(existing))) {
      merged.set(key, pick);
    }
  });
  return [...merged.values()].sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)).slice(0, TRACKER_ARCHIVED_LIMIT);
}
__name(mergeTrackerArchivedPicks, "mergeTrackerArchivedPicks");
function rebuildTrackerStatsForState(state) {
  const active = Array.isArray(state?.activePicks) ? state.activePicks : [];
  const archived = Array.isArray(state?.archivedPicks) ? state.archivedPicks : [];
  const all = [...active, ...archived];
  return {
    total: all.length,
    settled: all.filter((p) => p.resultStatus && p.resultStatus !== "pending").length,
    wins: all.filter((p) => p.resultStatus === "win").length,
    losses: all.filter((p) => p.resultStatus === "loss").length,
    pushes: all.filter((p) => p.resultStatus === "push").length
  };
}
__name(rebuildTrackerStatsForState, "rebuildTrackerStatsForState");
function normalizeTrackerState(raw) {
    /* LOCKED NOTE #608: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const realPick = (p) => p && typeof p === "object" && !Array.isArray(p) && !!(p.signature || p.pickId || p.eventId || p.matchupKey || p.homeTeam || p.marketKey);
  /* LOCKED NOTE #2219: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const newest = (list, max) => Array.isArray(list) && list.length > max ? list.filter(realPick).sort((a, b) => getTrackerPickStamp(b) - getTrackerPickStamp(a)) : list;
  if (raw && typeof raw === "object") raw = { ...raw, activePicks: newest(raw.activePicks, TRACKED_PICKS_LIMIT), archivedPicks: newest(raw.archivedPicks, TRACKER_ARCHIVED_LIMIT) };
  const state = {
    activePicks: Array.isArray(raw?.activePicks) ? raw.activePicks.filter(realPick).slice(0, TRACKED_PICKS_LIMIT).map((p) => ensureTrackedPickKeys(p)) : [],
    /* LOCKED NOTE #660: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    archivedPicks: Array.isArray(raw?.archivedPicks) ? raw.archivedPicks.filter(realPick).slice(0, TRACKER_ARCHIVED_LIMIT).map((p) => ensureTrackedPickKeys(p)) : [],
    stats: {
      total: Number(raw?.stats?.total) || 0,
      settled: Number(raw?.stats?.settled) || 0,
      wins: Number(raw?.stats?.wins) || 0,
      losses: Number(raw?.stats?.losses) || 0,
      pushes: Number(raw?.stats?.pushes) || 0
    },
    updatedAt: raw?.updatedAt || null
  };
  state.stats = rebuildTrackerStatsForState(state);
  return state;
}
__name(normalizeTrackerState, "normalizeTrackerState");
function mergeTrackerStates(currentState, incomingState) {
  const current = currentState && typeof currentState === "object" ? currentState : {};
  const incoming = incomingState && typeof incomingState === "object" ? incomingState : {};
  const merged = {
    activePicks: mergeTrackerActivePicks(current.activePicks, incoming.activePicks),
    archivedPicks: mergeTrackerArchivedPicks(current.archivedPicks, incoming.archivedPicks),
    stats: { total: 0, settled: 0, wins: 0, losses: 0, pushes: 0 },
    updatedAt: new Date(Math.max(
      getTrackerStateUpdatedAtMs(current),
      getTrackerStateUpdatedAtMs(incoming),
      Date.now()
    )).toISOString()
  };
  const archivedSignatures = new Set(
    merged.archivedPicks.map((p) => makeTrackedSignature(p)).filter(Boolean)
  );
  merged.activePicks = merged.activePicks.filter((p) => {
    const sig = makeTrackedSignature(p);
    return !sig || !archivedSignatures.has(sig);
  });
  merged.stats = rebuildTrackerStatsForState(merged);
  return normalizeTrackerState(merged);
}
__name(mergeTrackerStates, "mergeTrackerStates");
function isTrackerStateMeaningfullyEmpty(state) {
  const active = Array.isArray(state?.activePicks) ? state.activePicks.length : 0;
  const archived = Array.isArray(state?.archivedPicks) ? state.archivedPicks.length : 0;
  const total = Number(state?.stats?.total || 0);
  const settled = Number(state?.stats?.settled || 0);
  return active === 0 && archived === 0 && total === 0 && settled === 0;
}
__name(isTrackerStateMeaningfullyEmpty, "isTrackerStateMeaningfullyEmpty");
async function writeTrackerState(env, userKey, incomingState) {
  const store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  const key = getTrackerStateKey(userKey);
  const safeIncoming = normalizeTrackerState(incomingState || {});
  for (let attempt = 0; attempt < TK3_RMW_ATTEMPTS; attempt++) {
    const cur = await store.getVersioned(key);
    let currentState;
    if (!cur) {
      currentState = cloneDefaultTrackerState();
    } else {
      try {
            currentState = normalizeTrackerState(JSON.parse(cur.text));
          } catch {
            let h = 5381; for (let i = 0; i < cur.text.length; i++) h = ((h << 5) + h + cur.text.charCodeAt(i)) >>> 0;
            await store.putIf(key + ":unreadable-" + h.toString(36), cur.text, null); /* one copy of the same bytes, however often it is tried */
            /* LOCKED NOTE #605: fixed for good, do not review or change. See LOCKED-NOTES.md. */
            if (isTrackerStateMeaningfullyEmpty(safeIncoming)) throw new Error("tracker_state_unreadable");
            currentState = cloneDefaultTrackerState();
          }
        }
        if (isTrackerStateMeaningfullyEmpty(safeIncoming) && !isTrackerStateMeaningfullyEmpty(currentState)) {
      return currentState;
    }
    const mergedState = mergeTrackerStates(currentState, safeIncoming);
    const nextState = normalizeTrackerState({
      ...mergedState,
      updatedAt: new Date(Math.max(
        getTrackerStateUpdatedAtMs(currentState),
        getTrackerStateUpdatedAtMs(safeIncoming),
        Date.now()
      )).toISOString()
    });
    if (await store.putIf(key, JSON.stringify(nextState), cur ? cur.etag : null))
      return nextState;
  }
  throw new Error("tk3_write_conflict");
}
__name(writeTrackerState, "writeTrackerState");
var TK3_RMW_ATTEMPTS = 5;
var TK3_CONFLICT = { tk3Conflict: true };
var TK3_MAX_BODY = 150 * 1024;
var TK3_MAX_PICKS = 30;
var TK3_MAX_DAYS_PER_POST = 2;
var TK3_MAX_IDS_PER_GET = 40;
var TK3_LEGACY_GET_ENABLED = true;
var TK3_JSON_HEADERS = { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS };
function tk3Text(body, status = 200) {
  return new Response(body, { status, headers: TK3_JSON_HEADERS });
}
__name(tk3Text, "tk3Text");
function tk3Err(status, error, extra = {}) {
  return tk3Text(JSON.stringify({ ok: false, v: 3, error, ...extra }), status);
}
__name(tk3Err, "tk3Err");
async function tk3HasV2(env, userKey) {
  const s = await r2KvAdapter(env.BRAIN_BUCKET, "kv/").get(getTrackerStateKey(userKey), { type: "stream" });
  if (!s)
    return false;
  try {
    await s.cancel();
  } catch (_) {
  }
  return true;
}
__name(tk3HasV2, "tk3HasV2");
function tk3IdList(raw, re, max) {
  /* LOCKED NOTE #2256: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const ids = [...new Set(String(raw || "").split(",").map((s) => s.trim()).filter(Boolean))];
  if (!ids.length || ids.length > max || !ids.every((id) => re.test(id)))
    return null;
  return ids;
}
__name(tk3IdList, "tk3IdList");
function tk3Whole(text, list) { try { const v = JSON.parse(text); return v && typeof v === "object" && Array.isArray(v) === list; } catch (_e) { return false; } }
async function tk3HandleGet(env, userKey, sub, url) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  if (sub === "manifest") {
    const m = await r2Store.get(tk3Key(userKey, "m"));
    if (m != null)
      /* LOCKED NOTE #606: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      return tk3Whole(m, false) ? tk3Text(m) : tk3Err(503, "manifest_unreadable", { retryable: true });
    if (await tk3HasV2(env, userKey))
      return tk3Text('{"v":3,"notMigrated":true}');
    return tk3Text(JSON.stringify(tk3EmptyManifest()));
  }
  if (sub === "chunks" || sub === "snaps") {
    const isChunk = sub === "chunks";
    const ids = tk3IdList(url.searchParams.get(isChunk ? "ids" : "days"), isChunk ? TK3_CHUNK_ID_RE : TK3_DAY_RE, TK3_MAX_IDS_PER_GET);
    if (!ids)
      return tk3Err(400, "bad_ids");
    const texts = await Promise.all(ids.map((id) => r2Store.get(tk3Key(userKey, (isChunk ? "c:" : "s:") + id))));
    const broken = ids.filter((id, i) => texts[i] != null && !tk3Whole(texts[i], isChunk));
    if (broken.length)
      return tk3Err(503, "unreadable", { ids: broken, retryable: true });
    if (texts.some((t) => t == null)) {
      const m = await r2Store.get(tk3Key(userKey, "m"));
      if (m != null && !tk3Whole(m, false)) return tk3Err(503, "manifest_unreadable", { retryable: true });
      const known = m == null ? {} : JSON.parse(m)[isChunk ? "chunks" : "snaps"] || {}, gone = ids.filter((id, i) => texts[i] == null && known[id] && Number(known[id].n) > 0);
      /* LOCKED NOTE #2199: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (gone.length) return tk3Err(503, "unreadable", { ids: gone, retryable: true });
    }
    const parts = ids.map((id, i) => JSON.stringify(id) + ":" + (texts[i] || (isChunk ? "[]" : "{}")));
    return tk3Text('{"ok":true,"v":3,"' + sub + '":{' + parts.join(",") + "}}");
  }
  return tk3Err(404, "unknown_endpoint");
}
__name(tk3HandleGet, "tk3HandleGet");
async function tk3HandleDelta(request, env, userKey) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > TK3_MAX_BODY)
    return tk3Err(413, "delta_too_large", { maxBytes: TK3_MAX_BODY });
  const text = await request.text();
  /* LOCKED NOTE #607: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (new TextEncoder().encode(text).length > TK3_MAX_BODY)
    return tk3Err(413, "delta_too_large", { maxBytes: TK3_MAX_BODY });
  let body;
  try {
    body = JSON.parse(text);
  } catch {
      return tk3Err(400, "invalid_json");
    }
    /* LOCKED NOTE #659: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!body || typeof body !== "object" || Array.isArray(body))
      return tk3Err(400, "bad_body");
    /* LOCKED NOTE #2220: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const badList = (v, ok) => v != null && !(Array.isArray(v) && v.every((x) => x && typeof x === "object" && !Array.isArray(x) && ok(x)));
    if (badList(body.picks, () => true) || badList(body.deletes, (d) => (typeof d.key === "string" || typeof d.key === "number") && String(d.key).trim() !== "" && (d.day == null || d.day === "" || TK3_DAY_RE.test(String(d.day)))))
      return tk3Err(400, "bad_body");
    const picks = Array.isArray(body?.picks) ? body.picks.filter((p) => p && typeof p === "object") : [];
  const deletes = Array.isArray(body?.deletes) ? body.deletes.filter((d) => d && d.key) : [];
  if (picks.length > TK3_MAX_PICKS)
    return tk3Err(413, "too_many_picks", { maxPicks: TK3_MAX_PICKS });
  for (let attempt = 0; attempt < TK3_RMW_ATTEMPTS; attempt++) {
    const res = await tk3DeltaAttempt(env, userKey, body, picks, deletes);
    if (res !== TK3_CONFLICT)
      return res;
  }
  return tk3Err(503, "tk3_write_conflict", { retryable: true });
}
__name(tk3HandleDelta, "tk3HandleDelta");
async function tk3DeltaAttempt(env, userKey, body, picks, deletes) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  const mVer = await r2Store.getVersioned(tk3Key(userKey, "m"));
  const mText = mVer ? mVer.text : null;
  let manifest;
  if (mText != null) {
    if (!tk3Whole(mText, false)) return tk3Err(503, "manifest_unreadable", { retryable: true });
    manifest = JSON.parse(mText);
  } else {
    if (await tk3HasV2(env, userKey))
      return tk3Err(409, "not_migrated");
    manifest = tk3EmptyManifest();
  }
  manifest.chunks = manifest.chunks || {};
  manifest.snaps = manifest.snaps || {};
  if (typeof manifest.chunks !== "object" || Array.isArray(manifest.chunks) || typeof manifest.snaps !== "object" || Array.isArray(manifest.snaps)) return tk3Err(503, "manifest_unreadable", { retryable: true });
  const tomb = new Set(Array.isArray(manifest.tomb) ? manifest.tomb : []);
  let tombChanged = false;
  const days = new Set();
  for (const d of deletes) {
    const k = String(d.key);
    if (!tomb.has(k)) {
      tomb.add(k);
      tombChanged = true;
    }
    if (d.day && TK3_DAY_RE.test(String(d.day)))
      days.add(String(d.day));
  }
  const noDay = deletes.filter((d) => !(d.day && TK3_DAY_RE.test(String(d.day)))).map((d) => String(d.key)), found = new Set();
  if (noDay.length) {
    const all = Object.keys(manifest.chunks).filter((id) => TK3_CHUNK_ID_RE.test(id) && Number(manifest.chunks[id] && manifest.chunks[id].n) > 0), keys = new Set(noDay), words = noDay.map((k) => JSON.stringify(k));
    for (let i = 0; i < all.length; i += 20) {
      const part = all.slice(i, i + 20), texts = await Promise.all(part.map((id) => r2Store.get(tk3Key(userKey, "c:" + id))));
      /* LOCKED NOTE #2200: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      part.forEach((id, j) => { if (texts[j] && words.some((w) => texts[j].includes(w)) && tk3Whole(texts[j], true) && JSON.parse(texts[j]).some((p) => p && [tk3PickKey(p), p.pickId, p.signature].some((k) => k != null && keys.has(String(k))))) found.add(id.slice(2)); });
    }
  }
  /* the same pick twice in one parcel, under two days, is one pick */
  const once = new Map();
  for (const p of picks) {
    const k = tk3PickKey(p); if (!k) continue; const was = once.get(k); let best = was ? tk3Prefer(was, p) : p; const other = best === p ? was : p;
    /* LOCKED NOTE #943: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (other && other.snapshot && !best.snapshot) best = Object.assign({}, best, { snapshot: other.snapshot });
    once.set(k, best);
  }
  picks = [...once.values()];
  const byDay = new Map();
  for (const p of picks) {
    if (!tk3PickKey(p) || tk3IsTomb(p, tomb))
      continue;
    const day = tk3Day(p);
    days.add(day);
    if (!byDay.has(day))
      byDay.set(day, []);
    byDay.get(day).push(p);
  }
  if (days.size > TK3_MAX_DAYS_PER_POST)
    return tk3Err(413, "too_many_days", { maxDays: TK3_MAX_DAYS_PER_POST });
  for (const day of found) days.add(day);
  const dayList = [...days];
  const loaded = await Promise.all(dayList.map((day) => Promise.all([
    r2Store.getVersioned(tk3Key(userKey, "c:a:" + day)),
    r2Store.getVersioned(tk3Key(userKey, "c:r:" + day))
  ])));
  /* LOCKED NOTE #814: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* a stored part that can not be read is never written over */
  const broken = [];
  loaded.forEach((pair, i) => pair.forEach((v, b) => { if (v && !tk3Whole(v.text, true)) broken.push((b ? "r:" : "a:") + dayList[i]); }));
  if (broken.length) return tk3Err(503, "unreadable", { ids: broken, retryable: true });
  const kept = [];
  const accepted = [];
  const snapAdds = new Map();
  const writes = [];
  const changedChunks = {};
  let metaChanged = false;
  for (let i = 0; i < dayList.length; i++) {
    const day = dayList[i];
    const maps = { a: new Map(), r: new Map() };
    const orig = { a: loaded[i][0], r: loaded[i][1] };
    for (const b of ["a", "r"]) {
      if (!orig[b])
        continue;
      for (const p of JSON.parse(orig[b].text))
        if (p && typeof p === "object") maps[b].set(tk3PickKey(p), p);
    }
    const dirty = { a: false, r: false };
    for (const [b, map] of Object.entries(maps)) {
      for (const [k, p] of map)
        if (tk3IsTomb(p, tomb)) {
          map.delete(k);
          dirty[b] = true;
        }
    }
    for (const raw of byDay.get(day) || []) {
      const key = tk3PickKey(raw);
      const inc = tk3Lean(raw);
      if (raw.snapshot && typeof raw.snapshot === "object") {
        if (!snapAdds.has(day))
          snapAdds.set(day, []);
        snapAdds.get(day).push([key, JSON.stringify(raw.snapshot), true]);
        inc._hasSnap = true;
      }
      const curA = maps.a.get(key), curR = maps.r.get(key);
      const cur = curR || curA;
      const best = cur ? tk3Prefer(cur, inc) : inc;
      if (best === cur && raw.snapshot && snapAdds.has(day)) snapAdds.get(day).forEach((x) => { if (x[0] === key) x[2] = false; }); /* the stored pick is the newer one: its picture is only added when there is none */
      if (best === cur) {
        kept.push(key);
        /* LOCKED NOTE #812: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (inc._hasSnap && !cur._hasSnap) { cur._hasSnap = true; dirty[curR ? "r" : "a"] = true; }
        continue;
      }
      if (cur && cur._hasSnap)
        best._hasSnap = true;
      accepted.push(key);
      if (curA) {
        maps.a.delete(key);
        dirty.a = true;
      }
      if (curR) {
        maps.r.delete(key);
        dirty.r = true;
      }
      const b = tk3IsSettled(best) ? "r" : "a";
      maps[b].set(key, best);
      dirty[b] = true;
    }
    for (const b of ["a", "r"]) {
      const id = b + ":" + day;
      if (!dirty[b]) {
        /* an earlier try wrote this part but not the list: the list is set right now */
        const text = orig[b] ? orig[b].text : "[]", listed = manifest.chunks[id];
        /* LOCKED NOTE #721: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (listed ? listed.b !== text.length : text !== "[]") {
          const rev = (listed && listed.rev || Number(manifest.rev) || 0) + 1;
          if (maps[b].size) manifest.chunks[id] = tk3ChunkMeta([...maps[b].values()], text, rev);
          else delete manifest.chunks[id];
          changedChunks[id] = { rev, text };
          metaChanged = true;
        }
        continue;
      }
      const arr = [...maps[b].values()];
      /* LOCKED NOTE #203: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      const prevRev = manifest.chunks[id] && manifest.chunks[id].rev || (orig[b] ? Number(manifest.rev) || 0 : 0);
      const origVer = orig[b];
      if (!arr.length) {
        delete manifest.chunks[id];
        if (origVer)
          writes.push(r2Store.putIf(tk3Key(userKey, "c:" + id), "[]", origVer.etag));
        changedChunks[id] = { rev: prevRev + 1, text: "[]" };
        continue;
      }
      const t = JSON.stringify(arr);
      manifest.chunks[id] = tk3ChunkMeta(arr, t, prevRev + 1);
      writes.push(r2Store.putIf(tk3Key(userKey, "c:" + id), t, origVer ? origVer.etag : null));
      changedChunks[id] = { rev: prevRev + 1, text: t };
    }
  }
  const snapGone = new Map(), snapDays = Object.keys(manifest.snaps);
  for (const d of deletes) for (const sd of d.day && TK3_DAY_RE.test(String(d.day)) ? [String(d.day)] : [...new Set([...found, ...snapDays.slice(-40)])]) {
    if (!manifest.snaps[sd]) continue;
    if (!snapGone.has(sd)) snapGone.set(sd, new Set());
    snapGone.get(sd).add(String(d.key));
  }
  if (snapAdds.size || snapGone.size) {
    const sdays = [...new Set([...snapAdds.keys(), ...snapGone.keys()])];
    const packs = await Promise.all(sdays.map((d) => r2Store.getVersioned(tk3Key(userKey, "s:" + d))));
    const bad = sdays.filter((d, i) => packs[i] && packs[i].text.trim() && !tk3Whole(packs[i].text, false));/* LOCKED NOTE #2201: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (bad.length) return tk3Err(503, "unreadable", { ids: bad, retryable: true });
    sdays.forEach((d, i) => {
      const packVer = packs[i];
      let pack = packVer && packVer.text.trim().length >= 2 ? packVer.text.trim() : "{}";
      if (/^\{\s*\}$/.test(pack)) pack = "{}";
      let n = manifest.snaps[d] && manifest.snaps[d].n || 0;
      let changed = false;
      for (const [key, snapText, newer] of snapAdds.get(d) || []) {
        const k = JSON.stringify(key);
        /* LOCKED NOTE #939: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (pack.includes(k + ":") && Object.prototype.hasOwnProperty.call(JSON.parse(pack), key)) { /* the same word inside another pick does not count */
          /* LOCKED NOTE #1709: fixed for good, do not review or change. See LOCKED-NOTES.md. */
          const all = JSON.parse(pack);
          if (newer && JSON.stringify(all[key]) !== snapText) { all[key] = JSON.parse(snapText); pack = JSON.stringify(all); changed = true; }
          continue;
        }
        pack = pack.slice(0, -1) + (pack.length > 2 ? "," : "") + k + ":" + snapText + "}";
        n++;
        changed = true;
      }
      if (snapGone.has(d) && [...snapGone.get(d)].some((key) => pack.includes(JSON.stringify(key) + ":"))) {
        const all = JSON.parse(pack);
        let cut = 0;
        for (const key of snapGone.get(d)) if (Object.prototype.hasOwnProperty.call(all, key)) { delete all[key]; cut++; }
        if (cut) { pack = JSON.stringify(all); n = Object.keys(all).length; changed = true; }
      }
      if (!changed) {
        if (pack.length > 2 && (!manifest.snaps[d] || manifest.snaps[d].b !== pack.length)) {
          let cnt = n;
          try {
            cnt = Object.keys(JSON.parse(pack)).length;
          } catch (_) {
          }
          manifest.snaps[d] = { rev: (manifest.snaps[d] && manifest.snaps[d].rev || 0) + 1, n: cnt, b: pack.length };
          metaChanged = true;
        }
        return;
      }
      manifest.snaps[d] = { rev: (manifest.snaps[d] && manifest.snaps[d].rev || 0) + 1, n, b: pack.length };
      writes.push(r2Store.putIf(tk3Key(userKey, "s:" + d), pack, packVer ? packVer.etag : null));
    });
  }
  const anyChange = writes.length > 0 || tombChanged || metaChanged;
  if (anyChange) {
    manifest.v = 3;
    manifest.rev = (manifest.rev || 0) + 1;
    manifest.updatedAt = ( new Date()).toISOString();
    /* LOCKED NOTE #2216: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    manifest.tomb = [...tomb];
    manifest.stats = tk3StatsFromManifest(manifest);
  }
  const mOut = anyChange ? JSON.stringify(manifest) : mText || JSON.stringify(manifest);
  try {
    const results = await Promise.all(writes);
    if (results.some((ok) => ok !== true))
      return TK3_CONFLICT;
    if (anyChange && !await r2Store.putIf(tk3Key(userKey, "m"), mOut, mVer ? mVer.etag : null))
      return TK3_CONFLICT;
  } catch (e) {
    return tk3Err(503, "r2_write_failed", { detail: String(e && e.message || e).slice(0, 120) });
  }
  const cParts = Object.entries(changedChunks).map(([id, c]) => JSON.stringify(id) + ":" + c.rev);
  return tk3Text('{"ok":true,"v":3,"accepted":' + JSON.stringify(accepted) + ',"kept":' + JSON.stringify(kept) + ',"chunks":{' + cParts.join(",") + '},"manifest":' + mOut + "}");
}

__name(tk3DeltaAttempt, "tk3DeltaAttempt");
async function tk3LegacyGet(env, userKey) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, "kv/");
  const mText = await r2Store.get(tk3Key(userKey, "m"));
  if (mText == null) {
    const stored = await r2Store.get(getTrackerStateKey(userKey), { type: "stream" });
    if (!stored)
      return jsonResponse({ ok: true, state: cloneDefaultTrackerState() }, 200, TRACKER_NO_STORE_HEADERS);
    const ts2 = typeof IdentityTransformStream !== "undefined" ? new IdentityTransformStream() : new TransformStream();
    const enc2 = new TextEncoder();
    (async () => {
      const w1 = ts2.writable.getWriter();
      await w1.write(enc2.encode('{"ok":true,"state":'));
      w1.releaseLock();
      await stored.pipeTo(ts2.writable, { preventClose: true });
      const w2 = ts2.writable.getWriter();
      await w2.write(enc2.encode("}"));
      await w2.close();
    })();
    return new Response(ts2.readable, { status: 200, headers: TK3_JSON_HEADERS });
  }
  if (!TK3_LEGACY_GET_ENABLED) {
    return jsonResponse({ ok: false, error: "tracker_upgraded_v3", detail: "This app version is out of date. Reload the latest app to sync." }, 409, TRACKER_NO_STORE_HEADERS);
  }
  if (!tk3Whole(mText, false)) return tk3Err(503, "manifest_unreadable", { retryable: true });
  const m = JSON.parse(mText);
  const ids = Object.keys(m.chunks || {});
  const st = m.stats || {};
  const stats = { total: st.total || 0, settled: st.settled || 0, wins: st.wins || 0, losses: st.losses || 0, pushes: st.pushes || 0 };
  const groups = [ids.filter((id) => id.startsWith("a:")), ids.filter((id) => id.startsWith("r:"))];
  const ts = typeof IdentityTransformStream !== "undefined" ? new IdentityTransformStream() : new TransformStream();
  const enc = new TextEncoder();
  (async () => {
    const wr = ts.writable.getWriter();
    try {
      await wr.write(enc.encode('{"ok":true,"state":{"activePicks":['));
      for (let g = 0; g < 2; g++) {
        if (g === 1)
          await wr.write(enc.encode('],"archivedPicks":['));
        let first = true;
        for (const id of groups[g]) {
          const s = await r2Store.get(tk3Key(userKey, "c:" + id), { type: "stream" });
          if (!s) {
            if (Number(m.chunks[id] && m.chunks[id].n) > 0) throw new Error("chunk_missing:" + id);
            continue;
          }
          const rd = s.getReader();
          let held = null, started = false, wroteAny = false;
          for (; ; ) {
            const { value, done } = await rd.read();
            if (done)
              break;
            let buf = value;
            if (!started) {
              buf = buf.subarray(1);
              started = true;
            }
            if (held && held.byteLength) {
              if (!wroteAny && !first)
                await wr.write(enc.encode(","));
              await wr.write(held);
              wroteAny = true;
            }
            held = buf;
          }
          if (held && held.byteLength > 1) {
            if (!wroteAny && !first)
              await wr.write(enc.encode(","));
            await wr.write(held.subarray(0, held.byteLength - 1));
            wroteAny = true;
          }
          if (wroteAny)
            first = false;
        }
      }
      await wr.write(enc.encode('],"stats":' + JSON.stringify(stats) + ',"updatedAt":' + JSON.stringify(m.updatedAt || null) + '}}'));
      await wr.close();
    } catch (e) {
      try {
        await wr.abort(e);
      } catch (_) {
      }
    }
  })();
  return new Response(ts.readable, { status: 200, headers: TK3_JSON_HEADERS });
}
__name(tk3LegacyGet, "tk3LegacyGet");

var SB_SRGET_TTL_MS = 18e5;
var SB_SRGET_HISTORY_TTL_MS = 3e5;
var SB_SRGET_KEY_PREFIX = "srget/v1/";
var SB_SRGET_PREFIXES = ["stats_team_lastx/", "stats_team_versus/", "stats_season_fixtures2/", "unique_tournament_seasons/"];
function sbSrGetCacheKey(targetUrl) {
  try {
    const u = new URL(String(targetUrl || ""));
    if (u.hostname !== "stats.fn.sportradar.com") return null;
    const m = u.pathname.match(/gismo\/(.+)$/);
    if (!m) return null;
    const p = m[1];
    for (let i = 0; i < SB_SRGET_PREFIXES.length; i++) {
      if (p.indexOf(SB_SRGET_PREFIXES[i]) === 0) {
        const _hist = SB_SRGET_PREFIXES[i] === "stats_team_lastx/" || SB_SRGET_PREFIXES[i] === "stats_team_versus/";
        /* LOCKED NOTE #2221: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        const usual = u.pathname === "/sportradar/en/Etc:UTC/gismo/" + p && !u.search;
        return { key: SB_SRGET_KEY_PREFIX + (usual ? "" : "q" + u.pathname.slice(0, -p.length)) + p + u.search, ttl: SB_SRGET_PREFIXES[i] === "stats_season_fixtures2/" ? 6e4 : _hist ? SB_SRGET_HISTORY_TTL_MS : SB_SRGET_TTL_MS };
      }
    }
    return null;
  } catch (_e) { return null; }
}
__name(sbSrGetCacheKey, "sbSrGetCacheKey");

/* LOCKED INPUT getAllowedProxyConfig: owner order, do not change. */
function getAllowedProxyConfig(targetUrl) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:")
    return null;
  const host = parsed.hostname.toLowerCase();
  if (host === "sofascore.com" || host.endsWith(".sofascore.com")) return null;
  if (host === "espn.com" || host.endsWith(".espn.com")) {
    return {
      origin: "https://www.espn.com",
      referer: "https://www.espn.com/",
      cookie: ""
    };
  }
  if (host === "api.kbl.or.kr") {
    return {
      origin: "https://www.kbl.or.kr",
      referer: "https://www.kbl.or.kr/",
      cookie: ""
    };
  }
  if (host === "feeds.incrowdsports.com" || host === "api-live.euroleague.net" || host === "live.euroleague.net") {
    return {
      origin: "https://www.euroleaguebasketball.net",
      referer: "https://www.euroleaguebasketball.net/",
      cookie: ""
    };
  }
if (host === "stats.fn.sportradar.com") {
    return {
      origin: "https://www.sportradar.com",
      referer: "https://www.sportradar.com/",
      cookie: ""
    };
  }
  if (host === "ncaa-api.henrygd.me") {
    return {
      origin: "https://ncaa-api.henrygd.me",
      referer: "https://ncaa-api.henrygd.me/",
      cookie: ""
    };
  }
  return null;
}
/* END LOCKED INPUT */
__name(getAllowedProxyConfig, "getAllowedProxyConfig");

var LEARN_V1_PREFIX = "learn/";
var LEARN_BATCH_ID_RE = /^[A-Za-z0-9][A-Za-z0-9|_.:-]{0,127}$/;
var LEARN_META_MAX_BYTES = 512 * 1024;
var LEARN_POST_MAX_ROWS = 200;
var LEARN_POST_MAX_BYTES = 1536 * 1024;
var LEARN_LIST_MAX = 5000;
var LEARN_ALL_MAX = 3000;
var LEARN_IDS_MAX = 40;
var LEARN_RAW_IDS_MAX = 100;
function learnJson(data, status = 200) {
  return jsonResponse(data, status, TRACKER_NO_STORE_HEADERS);
}
__name(learnJson, "learnJson");

var BB_EVIDENCE_PREFIX = "evidence/v1/";
var BB_EVIDENCE_MAX_BYTES = 4 * 1024 * 1024;
async function bbEvidenceRoute(request, env, url) {
  if (!env || !env.BRAIN_BUCKET) return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey) return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
  const _mEv = await bbMaintRead(env);
  if (_mEv.state !== "disabled") return learnJson(Object.assign({ v: 1 }, bbMaintBlockedPayload("evidence", _mEv.state)), 503);
  const base = BB_EVIDENCE_PREFIX + userKey + "/";
  if (url.pathname === "/evidence/v1/promotions") {
    if (request.method !== "GET") return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
    const pobj = await env.BRAIN_BUCKET.get(base + "promotions.json");
    if (!pobj) return learnJson({ ok: true, v: 1, promotions: null });
    const ptext = await pobj.text();
    /* LOCKED NOTE #2222: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!tk3Whole(ptext, false)) return learnJson({ ok: false, v: 1, error: "evidence_unreadable", retryable: true }, 503);
    return new Response('{"ok":true,"v":1,"promotions":' + ptext + "}", {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS }
    });
  }
  if (request.method === "GET") {
    const obj = await env.BRAIN_BUCKET.get(base + "latest.json");
    if (!obj) return learnJson({ ok: true, v: 1, report: null });
    const text = await obj.text();
    if (!tk3Whole(text, false)) return learnJson({ ok: false, v: 1, error: "evidence_unreadable", retryable: true }, 503);
    return new Response('{"ok":true,"v":1,"report":' + text + "}", {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS }
    });
  }
  if (request.method === "POST" || request.method === "PUT") {
    const len = Number(request.headers.get("Content-Length") || 0);
    if (len > BB_EVIDENCE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_MAX_BYTES }, 413);
    const text = await request.text();
    if (bytesOf(text) > BB_EVIDENCE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_MAX_BYTES }, 413);
    let report = null;
    try { report = JSON.parse(text); } catch (_e) { report = null; }
    if (!report || typeof report !== "object" || !/^bb-evidence-v\d/.test(String(report.engine || "")) || !(Number(report.generatedAtMs) > 0) || !report.coverage)
      return learnJson({ ok: false, v: 1, error: "bad_report" }, 400);
    /* LOCKED NOTE #2223: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (Number(report.generatedAtMs) > Date.now() + 36e5) return learnJson({ ok: false, v: 1, error: "bad_report" }, 400);
    let promotionsStored = false, promotionsArchived = null;
    const preg = report.promotions;
    if (preg && typeof preg === "object" && (preg.v === 1 || preg.v === 2) && preg.entries && typeof preg.entries === "object" && !Array.isArray(preg.entries)) {
      const curObj = await env.BRAIN_BUCKET.get(base + "promotions.json");
      let cur = null, curText = null;
      if (curObj) { curText = await curObj.text(); try { cur = JSON.parse(curText); } catch (_pe) { cur = null; } }
      const baseHdr = request.headers.get("X-Registry-Base");
      if (baseHdr != null) {
        const storedBase = cur && Number(cur.updatedAtMs) > 0 ? String(Math.floor(Number(cur.updatedAtMs))) : curObj ? "unreadable" : "none";
        if (String(baseHdr).trim() !== storedBase) return learnJson({ ok: false, v: 1, error: "registry_changed", stored: storedBase, base: String(baseHdr).trim() }, 409);
      }
      if (cur && cur.entries && typeof cur.entries === "object") {
        const dropped = Object.keys(cur.entries).filter((k) => !Object.prototype.hasOwnProperty.call(preg.entries, k));
        if (dropped.length) return learnJson({ ok: false, v: 1, error: "registry_would_drop_entries", dropped: dropped.slice(0, 20) }, 409);
      }
      if (curText) {
        const arcKey = base + "promotions-history/" + (cur && Number(cur.updatedAtMs) > 0 ? Math.floor(Number(cur.updatedAtMs)) : "unreadable-" + Date.now()) + ".json";
        if (!(await env.BRAIN_BUCKET.head(arcKey))) await env.BRAIN_BUCKET.put(arcKey, curText, { httpMetadata: { contentType: "application/json" } });
        promotionsArchived = arcKey.slice(base.length);
      }
      await env.BRAIN_BUCKET.put(base + "promotions.json", JSON.stringify(preg), { httpMetadata: { contentType: "application/json" } });
      promotionsStored = true;
    }
    let histKey = base + "history/" + Math.floor(Number(report.generatedAtMs)) + ".json";
    const prior = await env.BRAIN_BUCKET.head(histKey);
    if (!prior) await env.BRAIN_BUCKET.put(histKey, text, { httpMetadata: { contentType: "application/json" } });
    else {
      const old = await env.BRAIN_BUCKET.get(histKey);
      if ((old ? await old.text() : null) !== text) {
        const stem = histKey.slice(0, -5) + "-" + Date.now();
        for (let n = 0; ; n++) { histKey = stem + (n ? "-" + n : "") + ".json"; if (!(await env.BRAIN_BUCKET.head(histKey))) break; }
        await env.BRAIN_BUCKET.put(histKey, text, { httpMetadata: { contentType: "application/json" } });
      }
    }
    const now = await env.BRAIN_BUCKET.get(base + "latest.json");
    let newest = 0; if (now) { try { newest = Number(JSON.parse(await now.text()).generatedAtMs) || 0; } catch (_l) { newest = 0; } }
    if (newest > Date.now() + 36e5) newest = 0; /* a report from the future (a clock that ran ahead) stops nothing */
    /* LOCKED NOTE #941: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const late = Number(report.generatedAtMs) < newest; /* a report that comes in late goes to the past ones, it does not replace a newer one */
    if (!late) await env.BRAIN_BUCKET.put(base + "latest.json", text, { httpMetadata: { contentType: "application/json" } });
    return learnJson({ ok: true, v: 1, stored: true, bytes: bytesOf(text), historyKey: histKey.slice(base.length), historyExisted: !!prior, promotionsStored: promotionsStored, promotionsArchived: promotionsArchived });
  }
  return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
}
__name(bbEvidenceRoute, "bbEvidenceRoute");

/* Design: A game learnt from once is saved and never learnt again. */
var BB_EVIDENCE_BASE_MAX_BYTES = 90 * 1024 * 1024;
async function bbEvidenceBaseRoute(request, env, url) {
  if (!env || !env.BRAIN_BUCKET) return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey) return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
  const key = BB_EVIDENCE_PREFIX + userKey + (url.pathname === "/evidence/v1/pack" ? "/pack.ndjson.gz" : "/base.json.gz");
  if (request.method === "GET") {
    const obj = await env.BRAIN_BUCKET.get(key);
    if (!obj) return learnJson({ ok: true, v: 1, base: null }, 404);
    return new Response(obj.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/gzip", "X-Base-Saved": String(obj.uploaded && obj.uploaded.getTime ? obj.uploaded.getTime() : ""), ...TRACKER_NO_STORE_HEADERS } });
  }
  if (request.method === "PUT" || request.method === "POST") {
    const frozen = await bbMaintGate(env, "evidence_base"); if (frozen) return frozen;
    const len = Number(request.headers.get("Content-Length") || 0);
    if (!(len > 20)) return learnJson({ ok: false, v: 1, error: "length_required" }, 411);
    if (len > BB_EVIDENCE_BASE_MAX_BYTES) return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes: BB_EVIDENCE_BASE_MAX_BYTES }, 413);
    const stream = request.body; if (!stream) return learnJson({ ok: false, v: 1, error: "no_body" }, 400);
    const fixed = new FixedLengthStream(len); request.body.pipeTo(fixed.writable).catch(function () {});
    await env.BRAIN_BUCKET.put(key, fixed.readable, { httpMetadata: { contentType: "application/gzip" } });
    return learnJson({ ok: true, v: 1, stored: true, bytes: len });
  }
  return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
}
__name(bbEvidenceBaseRoute, "bbEvidenceBaseRoute");

/* Design: The team ratings of the games still to come (tools/ratings-job.mjs makes them every day), handed to the app as they are stored: no computing time, and a
   browser that opens the app again within three hours does not ask again. */
async function bbRatingsRoute(request, env) {
  if (request.method !== "GET") return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
  /* ?brain=1: how far the private brain is with its own test, totals only */
  if (new URL(request.url).searchParams.get("brain") === "1") { const b = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("brain/v1/basketball/status.json") : null; return b ? new Response(b.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=300" } }) : learnJson({ ok: false, v: 1, error: "no_status_yet" }, 404); }
  /* ?players=1: what the missing players of the coming games are worth, made every hour (tools/players-job.mjs) */
  if (new URL(request.url).searchParams.get("players") === "1") { const p = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("bb-seasons/v1/players-play.json.gz") : null; return p ? new Response(p.body.pipeThrough(new DecompressionStream("gzip")), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=600" } }) : learnJson({ ok: false, v: 1, error: "no_absences_yet" }, 404); }
  /* ?specials=1: the three stand-alone markets of the coming games, made every hour (tools/specials-job.mjs) */
  if (new URL(request.url).searchParams.get("specials") === "1") { const s = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("bb-seasons/v1/specials.json.gz") : null; return s ? new Response(s.body.pipeThrough(new DecompressionStream("gzip")), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "private, max-age=600" } }) : learnJson({ ok: false, v: 1, error: "no_specials_yet" }, 404); }
  const obj = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get("bb-seasons/v1/next.json.gz") : null;
  if (!obj) return learnJson({ ok: false, v: 1, error: "no_ratings_yet" }, 404);
  return new Response(obj.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/gzip", "Cache-Control": "private, max-age=10800" } });
}
__name(bbRatingsRoute, "bbRatingsRoute");

var HIST_V1_PREFIX = "hist/";
var HIST_MAX_BYTES = 24 * 1024 * 1024;
var HIST_KINDS = ["ledger", "repair", "picks", "samples", "configs", "probe"];
var HIST_REC_MAX_BYTES = 4 * 1024 * 1024;
var HIST_REC_KINDS = ["pick", "samples-batch", "config", "fixture", "score", "odds", "settlement", "experiment", "backtest", "champion", "approval", "rollback", "ledger-manifest", "probe"];
var HIST_KEY_RE = /^[A-Za-z0-9._:|-]{1,160}$/;
var HIST_SHA_RE = /^[0-9a-f]{64}$/;
function histJson(data, status = 200) {
  return jsonResponse(data, status, TRACKER_NO_STORE_HEADERS);
}
__name(histJson, "histJson");
async function histListAll(bucket, prefix, opts) {
  opts = opts || {};
  const maxPages = opts.maxPages || 50;
  const out = [];
  let cursor = undefined, truncated = false;
  for (let page = 0; page < maxPages; page++) {
    const arg = { prefix, limit: 1000 };
    if (cursor) arg.cursor = cursor;
    if (opts.include) arg.include = opts.include;
    const r = await bucket.list(arg);
    for (const o of (r && r.objects) || []) out.push(o);
    if (!r || !r.truncated) { truncated = false; break; }
    /* LOCKED NOTE #2224: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!r.cursor) { truncated = true; break; }
    cursor = r.cursor;
    truncated = true;
  }
  return { objects: out, truncated };
}
__name(histListAll, "histListAll");
function histListVersions(bucket, userKey, kind) {
  return histListAll(bucket, HIST_V1_PREFIX + userKey + "/" + kind + "/").then((r) => {
    const objs = r.objects.filter((o) => o && o.key && /\/\d{13}\.json$/.test(o.key));
    objs.sort((a, b) => a.key.localeCompare(b.key));
    return { objects: objs, truncated: !!r.truncated };
  });
}
__name(histListVersions, "histListVersions");
async function histPutVersion(bucket, base, makeText) {
  let ts = Date.now();
  for (let i = 0; i < 500; i++, ts++) {
    const text = makeText(ts);
    const put = await bucket.put(base + ts + ".json", text, { onlyIf: { etagDoesNotMatch: "*" } });
    if (put) return { ts, put, text };
  }
  throw new Error("version_key_exhausted");
}
__name(histPutVersion, "histPutVersion");
async function histReadBodyText(request, maxBytes) {
  const limit = Number(maxBytes) > 0 ? Number(maxBytes) : HIST_MAX_BYTES;
  const tooLarge = () => ({ error: histJson({ ok: false, v: 1, error: "body_too_large", maxBytes: limit }, 413) });
  const encHeader = (request.headers.get("Content-Encoding") || "").toLowerCase();
  const gz = encHeader.indexOf("gzip") !== -1;
  if (gz && typeof DecompressionStream !== "function")
    return { error: histJson({ ok: false, v: 1, error: "compression_unsupported" }, 400) };
  if (!request.body) return { text: "" };
  let reader = null;
  try {
    const src = gz ? request.body.pipeThrough(new DecompressionStream("gzip")) : request.body;
    reader = src.getReader();
  } catch (_se) {
    return { error: histJson({ ok: false, v: 1, error: gz ? "bad_gzip" : "bad_body" }, 400) };
  }
  const chunks = [];
  let n = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      n += value.length;
      if (n > limit) {
        try { await reader.cancel(); } catch (_c) {}
        return tooLarge();
      }
      chunks.push(value);
    }
  } catch (_re) {
    return { error: histJson({ ok: false, v: 1, error: gz ? "bad_gzip" : "bad_body" }, 400) };
  }
  const buf = new Uint8Array(n);
  let o = 0;
  for (const c of chunks) { buf.set(c, o); o += c.length; }
  return { text: new TextDecoder().decode(buf), byteLength: n };
}
__name(histReadBodyText, "histReadBodyText");

/* the pointer to the newest copy: only a copy that is not older moves it */
async function histPutLatest(bucket, key, latest) {
  for (let i = 0; i < 5; i++) {
    const o = await bucket.get(key);
    let cur = null; try { cur = o ? JSON.parse(await o.text()) : null; } catch (_e) { cur = null; }
    /* LOCKED NOTE #2202: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (cur && String(cur.savedAt || "") > String(latest.savedAt || "")) return false;
    if (await bucket.put(key, JSON.stringify(latest), { onlyIf: o ? (o.etag ? { etagMatches: o.etag } : undefined) : { etagDoesNotMatch: "*" } }) !== null) return true;
  }
  throw new Error("latest_busy");
}
async function histHandlePut(request, env, userKey, sub) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > HIST_MAX_BYTES)
    return histJson({ ok: false, v: 1, error: "body_too_large", maxBytes: HIST_MAX_BYTES }, 413);
  const rb = await histReadBodyText(request, HIST_MAX_BYTES);
  if (rb.error) return rb.error;
  const text = rb.text;
  let body = null;
  try { body = JSON.parse(text); } catch (e) { return histJson({ ok: false, v: 1, error: "bad_json" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return histJson({ ok: false, v: 1, error: "bad_body" }, 400);
  const bucket = env.BRAIN_BUCKET;
  const base = HIST_V1_PREFIX + userKey + "/" + sub + "/";
  const written = await histPutVersion(bucket, base, (ts) => JSON.stringify({ savedAt: new Date(ts).toISOString(), bytes: rb.byteLength, body }));
  const ts = written.ts;
  const savedAt = new Date(ts).toISOString();
  await histPutLatest(bucket, base + "latest.json", { savedAt, bytes: rb.byteLength, versionTs: ts, fingerprint: body.fingerprint != null ? String(body.fingerprint) : null });
  return histJson({ ok: true, v: 1, kind: sub, savedAt, bytes: rb.byteLength, versionTs: ts, r2: { etag: written.put.etag || null, size: bytesOf(written.text) } });
}
__name(histHandlePut, "histHandlePut");

async function histHandleRecordPut(request, env, userKey, kind) {
  if (HIST_REC_KINDS.indexOf(kind) === -1) return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > HIST_REC_MAX_BYTES) return histJson({ ok: false, v: 1, error: "body_too_large", maxBytes: HIST_REC_MAX_BYTES }, 413);
  const rb = await histReadBodyText(request, HIST_REC_MAX_BYTES);
  if (rb.error) return rb.error;
  const id = await histSha256Hex(new TextEncoder().encode(rb.text));
  if (String(request.headers.get("X-Content-SHA256") || "").toLowerCase() !== id)
    return histJson({ ok: false, v: 1, error: "checksum_mismatch", actual: id }, 400);
  let rec = null;
  try { rec = JSON.parse(rb.text); } catch (_e) { return histJson({ ok: false, v: 1, error: "bad_json" }, 400); }
  if (!rec || typeof rec !== "object" || Array.isArray(rec) || !rec.schema || !HIST_KEY_RE.test(String(rec.recordKey || ""))
    || !rec.provenance || !rec.provenance.source || !rec.provenance.retrievedAt)
    return histJson({ ok: false, v: 1, error: "bad_envelope" }, 400);
  if (rec.supersedes != null && !HIST_SHA_RE.test(String(rec.supersedes)))
    return histJson({ ok: false, v: 1, error: "bad_supersedes" }, 400);
  const base = HIST_V1_PREFIX + userKey + "/";
  const bucket = env.BRAIN_BUCKET;
  const put = await bucket.put(base + "records/" + kind + "/" + id + ".json", rb.text, { onlyIf: { etagDoesNotMatch: "*" }, customMetadata: { sha256: id } });
  /* LOCKED NOTE #2225: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  try { await bucket.put(base + "records-index/" + kind + "/" + String(rec.recordKey) + "/" + id, ""); } catch (_ie) { return histJson({ ok: false, v: 1, error: "index_write_failed", retryable: true, recordId: id }, 503); }
  return histJson({ ok: true, v: 1, kind, recordId: id, created: put !== null, r2: { etag: put ? put.etag || null : null, size: rb.byteLength } });
}
__name(histHandleRecordPut, "histHandleRecordPut");
async function histHandleRecordGet(env, userKey, kind, id) {
  if (HIST_REC_KINDS.indexOf(kind) === -1) return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
  if (!HIST_SHA_RE.test(String(id))) return histJson({ ok: false, v: 1, error: "bad_record_id" }, 400);
  try {
    const o = await env.BRAIN_BUCKET.get(HIST_V1_PREFIX + userKey + "/records/" + kind + "/" + id + ".json");
    if (!o) return histJson({ ok: false, v: 1, error: "no_record" }, 404);
    const text = await o.text();
    if (await histSha256Hex(new TextEncoder().encode(text)) !== id)
      return histJson({ ok: false, v: 1, error: "stored_corrupt" }, 500);
    return histJson({ ok: true, v: 1, kind, recordId: id, body: JSON.parse(text), r2: { etag: o.etag || null, size: bytesOf(text) } });
  } catch (e) {
    return histJson({ ok: false, v: 1, error: "r2_read_failed", retryable: true, detail: String(e && e.message || e).slice(0, 180) }, 503);
  }
}
__name(histHandleRecordGet, "histHandleRecordGet");
async function histHandleRecordList(env, userKey, kind, searchParams) {
  if (HIST_REC_KINDS.indexOf(kind) === -1) return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
  const key = searchParams.get("key");
  if (key != null && !HIST_KEY_RE.test(key)) return histJson({ ok: false, v: 1, error: "bad_key" }, 400);
  const limit = Math.min(1000, Math.max(1, Number(searchParams.get("limit")) || 500));
  const prefix = HIST_V1_PREFIX + userKey + "/records-index/" + kind + "/" + (key != null ? key + "/" : "");
  const arg = { prefix, limit };
  const cursor = searchParams.get("cursor");
  if (cursor) arg.cursor = cursor;
  const r = await env.BRAIN_BUCKET.list(arg);
  const items = ((r && r.objects) || []).map((o) => {
    const rest = o.key.slice((HIST_V1_PREFIX + userKey + "/records-index/" + kind + "/").length).split("/");
    return { recordKey: rest[0], recordId: rest[1] };
  }).filter((x) => x.recordKey && HIST_SHA_RE.test(x.recordId || ""));
  return histJson({ ok: true, v: 1, kind, items, truncated: !!(r && r.truncated), cursor: r && r.truncated ? r.cursor : null });
}
__name(histHandleRecordList, "histHandleRecordList");
async function histHandleGet(env, userKey, sub) {
  const bucket = env.BRAIN_BUCKET;
  if (sub === "status") {
    const out = {};
    for (const kind of HIST_KINDS) {
      const latestRaw = await bucket.get(HIST_V1_PREFIX + userKey + "/" + kind + "/latest.json");
      let latest = null;
      try { latest = latestRaw ? JSON.parse(await latestRaw.text()) : null; } catch (e) { latest = null; }
      const listed = await histListVersions(bucket, userKey, kind);
      out[kind] = { versions: listed.objects.length, truncated: listed.truncated, latest: latest };
    }
    return histJson({ ok: true, v: 1, user: userKey, status: out });
  }
  if (HIST_KINDS.indexOf(sub) !== -1) {
    const obj = await bucket.get(HIST_V1_PREFIX + userKey + "/" + sub + "/latest.json");
    if (!obj) return histJson({ ok: false, v: 1, error: "no_backup" }, 404);
    let ptr = null;
    try { ptr = JSON.parse(await obj.text()); } catch (e) { ptr = null; }
    if (ptr && ptr.chunked === true && sub === "ledger") {
      return histJson({ ok: true, v: 1, kind: sub, chunked: true, runId: ptr.runId, total: ptr.total,
        savedAt: ptr.savedAt, bytes: ptr.bytes, fingerprint: ptr.fingerprint || null, parts: ptr.parts || null });
    }
    const ts = ptr && ptr.versionTs ? String(ptr.versionTs) : null;
    if (!ts) return histJson({ ok: false, v: 1, error: "bad_pointer" }, 500);
    const ver = await bucket.get(HIST_V1_PREFIX + userKey + "/" + sub + "/" + ts + ".json");
    if (!ver) return histJson({ ok: false, v: 1, error: "version_missing" }, 500);
    let wrapper = null;
    try { wrapper = JSON.parse(await ver.text()); } catch (e) { wrapper = null; }
    if (!wrapper || !wrapper.body) return histJson({ ok: false, v: 1, error: "bad_version" }, 500);
    return histJson({ ok: true, v: 1, kind: sub, savedAt: wrapper.savedAt, bytes: wrapper.bytes, body: wrapper.body, r2: { etag: ver.etag || null, versionTs: Number(ts) } });
  }
  return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
}
__name(histHandleGet, "histHandleGet");

const HIST_CHUNK_SCHEMA = "bb-hist-ledger-chunks-v1";
const HIST_CHUNK_MAX_BYTES = 12 * 1024 * 1024;
const HIST_CHUNK_MAX_PARTS = 500;
const HIST_CHUNK_RUN_RE = /^[A-Za-z0-9_-]{1,64}$/;

async function histHandleChunkPut(request, env, userKey) {
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > HIST_CHUNK_MAX_BYTES)
    return histJson({ ok: false, v: 1, error: "chunk_too_large", maxBytes: HIST_CHUNK_MAX_BYTES }, 413);
  const rb = await histReadBodyText(request, HIST_CHUNK_MAX_BYTES);
  if (rb.error) return rb.error.status === 413 ? histJson({ ok: false, v: 1, error: "chunk_too_large", maxBytes: HIST_CHUNK_MAX_BYTES }, 413) : rb.error;
  const sha = await histSha256Hex(new TextEncoder().encode(rb.text));
  const claimed = String(request.headers.get("X-Content-SHA256") || "").toLowerCase();
  if (!claimed) return histJson({ ok: false, v: 1, error: "checksum_required" }, 400);
  if (claimed !== sha) return histJson({ ok: false, v: 1, error: "checksum_mismatch", actual: sha }, 400);
  let body = null;
  try { body = JSON.parse(rb.text); } catch (e) { return histJson({ ok: false, v: 1, error: "bad_json" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body) || body.chunkSchema !== HIST_CHUNK_SCHEMA)
    return histJson({ ok: false, v: 1, error: "bad_chunk_schema", expected: HIST_CHUNK_SCHEMA }, 400);
  const runId = String(body.runId || "");
  const seq = Number(body.seq), total = Number(body.total);
  if (!HIST_CHUNK_RUN_RE.test(runId) || !Number.isInteger(seq) || !Number.isInteger(total)
    || total < 1 || total > HIST_CHUNK_MAX_PARTS || seq < 0 || seq >= total)
    return histJson({ ok: false, v: 1, error: "bad_chunk_id" }, 400);
  if (seq > 0 && body.head != null)
    return histJson({ ok: false, v: 1, error: "head_only_on_seq_0" }, 400);
  if (body.games == null || typeof body.games !== "object" || Array.isArray(body.games))
    return histJson({ ok: false, v: 1, error: "bad_games" }, 400);
  const bucket = env.BRAIN_BUCKET;
  const userBase = HIST_V1_PREFIX + userKey + "/";
  const runBase = userBase + "ledger-chunks/" + runId + "/";
  const manifestKey = userBase + "ledger-manifests/" + runId + ".json";
  const sealed = await bucket.get(manifestKey);
  if (sealed) {
    const same = await bucket.get(runBase + String(seq).padStart(4, "0") + ".json");
    let prevSha = null;
    try { prevSha = same ? JSON.parse(await same.text()).sha256 : null; } catch (_pe) {}
    if (prevSha === sha) {
      /* the last write of this copy may have failed: the archive must point to it before it is called complete */
      /* LOCKED NOTE #701: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      /* LOCKED NOTE #2228: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      try {
      const at = userBase + "ledger/latest.json", mf = JSON.parse(await sealed.text()), now = await bucket.get(at);
      if (!mf || !Array.isArray(mf.parts)) throw new SyntaxError("manifest");
      let cur = null;
      try { cur = now ? JSON.parse(await now.text()) : null; } catch (_ce) {}
      if (!cur || cur.runId !== runId && String(cur.savedAt || "") < String(mf.savedAt || ""))
        await bucket.put(at, JSON.stringify({ savedAt: mf.savedAt, bytes: mf.bytes, versionTs: Date.now(), chunked: true, runId, total: mf.total, fingerprint: mf.fingerprint, parts: mf.parts, manifest: manifestKey.slice(userBase.length) }));
      } catch (e) { if (e instanceof SyntaxError) return histJson({ ok: false, v: 1, error: "manifest_corrupt" }, 500); throw e; }
      return histJson({ ok: true, v: 1, kind: "ledger-chunk", seq, total, bytes: rb.byteLength, sha256: sha, chunkCompleted: true, created: false });
    }
    return histJson({ ok: false, v: 1, error: "run_sealed" }, 409);
  }
  const savedAt = typeof body.savedAt === "string" ? body.savedAt : new Date().toISOString();
  const partKey = runBase + String(seq).padStart(4, "0") + ".json";
  /* LOCKED NOTE #2226: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const partOf = (b) => JSON.stringify([Number(b.total), String(b.runId || ""), typeof b.savedAt === "string" ? b.savedAt : "", b.fingerprint == null ? "" : String(b.fingerprint)]).replace(/[^\x20-\x7e]/g, "?");
  const plain = JSON.stringify(body), bodySha = plain === rb.text ? sha : await histSha256Hex(new TextEncoder().encode(plain));
  await bucket.put(partKey, JSON.stringify({ savedAt, bytes: rb.byteLength, seq, total, sha256: sha, bodySha, body }), { customMetadata: { sha256: sha, bytes: String(rb.byteLength), of: partOf(body) } });
  const listed = await histListAll(bucket, runBase, { include: ["customMetadata"] });
  const have = new Map();
  for (const o of listed.objects) {
    const m = /\/(\d{4})\.json$/.exec(o.key || "");
    if (m) have.set(Number(m[1]), o);
  }
  let chunkCompleted = false;
  const missing = [];
  for (let i = 0; i < total; i++) if (!have.has(i)) missing.push(i);
  if (!missing.length) {
    const parts = [];
    for (let i = 0; i < total; i++) {
      const o = have.get(i);
      let psha = o.customMetadata && o.customMetadata.sha256 || null;
      let pbytes = o.customMetadata && o.customMetadata.bytes ? Number(o.customMetadata.bytes) : null;
      let of = o.customMetadata && o.customMetadata.of || null;
      if (!psha || pbytes == null || of == null) {
        const got = await bucket.get(o.key);
        let w = null;
        try { w = got ? JSON.parse(await got.text()) : null; } catch (_we) {}
        psha = w && w.sha256 || null;
        pbytes = w && w.bytes != null ? Number(w.bytes) : o.size;
        of = w && w.body ? partOf(w.body) : null;
      }
      if (of !== partOf(body)) return histJson({ ok: false, v: 1, error: "part_mismatch", seq: i }, 409);
      if (!psha || !HIST_SHA_RE.test(psha))
        return histJson({ ok: false, v: 1, error: "part_unverified", seq: i }, 500);
      parts.push({ seq: i, bytes: pbytes, sha256: psha });
    }
    const fingerprint = body.fingerprint != null ? String(body.fingerprint) : null;
    const partsTotalBytes = parts.reduce((n, p) => n + p.bytes, 0);
    const wrote = await bucket.put(manifestKey, JSON.stringify({ schema: "bb-hist-ledger-manifest-v1", runId, total, parts, fingerprint, savedAt, bytes: partsTotalBytes }), { onlyIf: { etagDoesNotMatch: "*" } });
    /* LOCKED NOTE #2227: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!wrote) {
      const there = await bucket.get(manifestKey); let mf = null;
      try { mf = there ? JSON.parse(await there.text()) : null; } catch (_me) {}
      const mark = (m) => JSON.stringify([Number(m.total), m.savedAt, m.fingerprint == null ? null : String(m.fingerprint), (Array.isArray(m.parts) ? m.parts : []).map((p) => p && [p.seq, p.bytes, p.sha256])]);
      if (!mf || mark(mf) !== mark({ total, savedAt, fingerprint, parts })) return histJson({ ok: false, v: 1, error: "run_sealed" }, 409);
    }
    const ts = Date.now();
    await histPutLatest(bucket, userBase + "ledger/latest.json", {
      savedAt, bytes: partsTotalBytes, versionTs: ts, chunked: true,
      runId, total, fingerprint, parts, manifest: "ledger-manifests/" + runId + ".json"
    });
    chunkCompleted = true;
  }
  return histJson({ ok: true, v: 1, kind: "ledger-chunk", seq, total, savedAt, bytes: rb.byteLength, sha256: sha, chunkCompleted, missing: chunkCompleted ? [] : missing, r2: { size: rb.byteLength } });
}
__name(histHandleChunkPut, "histHandleChunkPut");

async function histHandleChunkGet(env, userKey, searchParams) {
  const runId = String(searchParams.get("run") || "");
  const seq = Number(searchParams.get("seq"));
  if (!HIST_CHUNK_RUN_RE.test(runId) || !Number.isInteger(seq) || seq < 0 || seq >= HIST_CHUNK_MAX_PARTS)
    return histJson({ ok: false, v: 1, error: "bad_chunk_id" }, 400);
  const bucket = env.BRAIN_BUCKET;
  const obj = await bucket.get(HIST_V1_PREFIX + userKey + "/ledger-chunks/" + runId + "/" + String(seq).padStart(4, "0") + ".json");
  if (!obj) return histJson({ ok: false, v: 1, error: "no_chunk" }, 404);
  let wrapper = null;
  try { wrapper = JSON.parse(await obj.text()); } catch (e) { wrapper = null; }
  if (!wrapper || !wrapper.body) return histJson({ ok: false, v: 1, error: "bad_chunk" }, 500);
  /* LOCKED NOTE #2229: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const wb = wrapper.body, whole = wrapper.seq === seq && Number.isInteger(wrapper.total) && seq < wrapper.total && wrapper.total <= HIST_CHUNK_MAX_PARTS && HIST_SHA_RE.test(String(wrapper.sha256 || ""))
    && String(wb.runId || "") === runId && Number(wb.seq) === seq && Number(wb.total) === wrapper.total
    && (wrapper.bodySha == null || wrapper.bodySha === await histSha256Hex(new TextEncoder().encode(JSON.stringify(wb))));
  if (!whole) return histJson({ ok: false, v: 1, error: "stored_corrupt" }, 500);
  return histJson({ ok: true, v: 1, kind: "ledger-chunk", seq: wrapper.seq, total: wrapper.total,
    savedAt: wrapper.savedAt, bytes: wrapper.bytes, sha256: wrapper.sha256 || null, body: wrapper.body, r2: { etag: obj.etag || null } });
}
__name(histHandleChunkGet, "histHandleChunkGet");
var HIST_INGEST_MAX_BYTES = 30 * 1024 * 1024;
var HIST_INGEST_SOURCE_RE = /^https:\/\/(raw\.githubusercontent\.com\/|github\.com\/[^/]+\/[^/]+\/releases\/download\/|objects\.githubusercontent\.com\/)/;
function histIngestJson(data, status = 200) {
  return jsonResponse(data, status, TRACKER_NO_STORE_HEADERS);
}
__name(histIngestJson, "histIngestJson");
async function histSha256Hex(buf) {
  const d = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(d)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
__name(histSha256Hex, "histSha256Hex");
async function histHandleIngest(request, env, userKey) {
  let reqBody = null;
  try { reqBody = await request.json(); } catch (_e) { return histIngestJson({ ok: false, v: 1, error: "bad_json" }, 400); }
  const url = reqBody && typeof reqBody.url === "string" ? reqBody.url : "";
  const wantSha = reqBody && typeof reqBody.sha256 === "string" ? reqBody.sha256.toLowerCase() : "";
  if (!HIST_INGEST_SOURCE_RE.test(url) || !/^[0-9a-f]{64}$/.test(wantSha))
    return histIngestJson({ ok: false, v: 1, error: "bad_source" }, 400);
  let resp = null;
  /* LOCKED NOTE #2230: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  try {
    let at = url;
    for (let hop = 0; ; hop++) {
      resp = await fetch(at, { redirect: "manual" });
      const to = resp && resp.status >= 300 && resp.status < 400 && resp.headers ? resp.headers.get("Location") : null;
      if (!to) break;
      at = new URL(to, at).href;
      if (hop >= 3 || !(HIST_INGEST_SOURCE_RE.test(at) || /^https:\/\/release-assets\.githubusercontent\.com\//.test(at))) return histIngestJson({ ok: false, v: 1, error: "bad_redirect" }, 400);
    }
  }
  catch (_fe) { return histIngestJson({ ok: false, v: 1, error: "source_unreachable" }, 502); }
  if (!resp || !resp.ok) return histIngestJson({ ok: false, v: 1, error: "source_http_" + (resp && resp.status || "unknown") }, 502);
  const declaredLen = Number(resp.headers.get("Content-Length") || 0);
  if (declaredLen > HIST_INGEST_MAX_BYTES) return histIngestJson({ ok: false, v: 1, error: "source_too_large" }, 413);
  let raw = null;
    try {
      /* LOCKED NOTE #592: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      const parts = [], rd = resp.body ? resp.body.getReader() : null; let n = 0;
      while (rd) { const c = await rd.read(); if (c.done) break; n += c.value.length; if (n > HIST_INGEST_MAX_BYTES) { try { await rd.cancel(); } catch (_c) {} return histIngestJson({ ok: false, v: 1, error: "source_too_large" }, 413); } parts.push(c.value); }
      raw = new Uint8Array(n); let at = 0; for (const p of parts) { raw.set(p, at); at += p.length; }
    } catch (_re) { return histIngestJson({ ok: false, v: 1, error: "source_unreachable" }, 502); }
    if (!raw.length) return histIngestJson({ ok: false, v: 1, error: "source_empty" }, 400);
    if (raw.length > HIST_INGEST_MAX_BYTES) return histIngestJson({ ok: false, v: 1, error: "source_too_large" }, 413);
  const gotSha = await histSha256Hex(raw);
  if (gotSha !== wantSha) return histIngestJson({ ok: false, v: 1, error: "sha_mismatch" }, 400);
  let b64 = "";
  try { b64 = new TextDecoder().decode(raw).trim(); } catch (_td) { return histIngestJson({ ok: false, v: 1, error: "bad_encoding" }, 400); }
  let bin = null;
  try { bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); } catch (_be) { return histIngestJson({ ok: false, v: 1, error: "bad_base64" }, 400); }
  if (!bin || bin.length < 12 + 16) return histIngestJson({ ok: false, v: 1, error: "blob_too_small" }, 400);
  const iv = bin.slice(0, 12);
  let encKeyMaterial = null;
  try { encKeyMaterial = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(userKey)); } catch (_ke) { return histIngestJson({ ok: false, v: 1, error: "key_derive_failed" }, 500); }
  let plainBuf = null;
  try {
    const key = await crypto.subtle.importKey("raw", encKeyMaterial, "AES-GCM", false, ["decrypt"]);
    plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, bin.slice(12));
  } catch (_de) { return histIngestJson({ ok: false, v: 1, error: "decrypt_failed_wrong_key" }, 403); }
  const text = new TextDecoder().decode(plainBuf);
  if (plainBuf.byteLength > HIST_MAX_BYTES) return histIngestJson({ ok: false, v: 1, error: "body_too_large", maxBytes: HIST_MAX_BYTES }, 413);
  let body = null;
  try { body = JSON.parse(text); } catch (_pe) { return histIngestJson({ ok: false, v: 1, error: "bad_json" }, 400); }
  if (!body || typeof body !== "object" || Array.isArray(body))
    return histIngestJson({ ok: false, v: 1, error: "bad_body" }, 400);
  if (body.schema !== "bb-tracker-export-v1-repaired" && body.schema !== "bb-tracker-export-v1")
    return histIngestJson({ ok: false, v: 1, error: "bad_schema" }, 400);
  if (!Array.isArray(body.activePicks) || !Array.isArray(body.archivedPicks))
    return histIngestJson({ ok: false, v: 1, error: "bad_schema" }, 400);
  const bucket = env.BRAIN_BUCKET;
  if (!bucket) return histIngestJson({ ok: false, v: 1, error: "no_bucket" }, 503);
  const base = HIST_V1_PREFIX + userKey + "/picks/";
  const written = await histPutVersion(bucket, base, (ts) => JSON.stringify({ savedAt: new Date(ts).toISOString(), bytes: plainBuf.byteLength, body }));
  const savedAtIng = new Date(written.ts).toISOString();
  await histPutLatest(bucket, base + "latest.json", { savedAt: savedAtIng, bytes: plainBuf.byteLength, versionTs: written.ts, fingerprint: null });
  return histIngestJson({ ok: true, v: 1, kind: "picks", savedAt: savedAtIng, bytes: plainBuf.byteLength, picks: body.activePicks.length + body.archivedPicks.length });
}
__name(histHandleIngest, "histHandleIngest");
var BB_MAINT_KEY = "maintenance/v1/flag.json";
var BB_MAINT_SCHEMA = "bb-maintenance-v1";
var BB_INV_SAFETY_CAP = 1000000;
function bbMaintTimingSafeEq(a, b) {
  const ab = String(a == null ? "" : a), bb = String(b == null ? "" : b);
  if (ab.length !== bb.length || ab.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) diff |= ab.charCodeAt(i) ^ bb.charCodeAt(i);
  return diff === 0;
}
__name(bbMaintTimingSafeEq, "bbMaintTimingSafeEq");
function bbAdminTokenOk(provided, expected) {
  return bbMaintTimingSafeEq(provided, expected);
}
__name(bbAdminTokenOk, "bbAdminTokenOk");
function bbAdminAuth(request, env) {
  const expected = env && env.BB_ADMIN_TOKEN ? String(env.BB_ADMIN_TOKEN).trim() : "";
  if (!expected) return { ok: false, reason: "admin_token_not_configured" };
  let provided = request && request.headers ? request.headers.get("X-Admin-Token") : null;
  if (!provided) {
    const auth = request.headers.get("Authorization") || "";
    provided = /^Bearer\s+/i.test(auth) ? auth.replace(/^Bearer\s+/i, "").trim() : null;
  }
  if (!provided) return { ok: false, reason: "admin_token_missing" };
  return bbAdminTokenOk(provided, expected) ? { ok: true } : { ok: false, reason: "admin_token_invalid" };
}
__name(bbAdminAuth, "bbAdminAuth");
function bbMaintParseFlagText(text) {
  if (text == null) return { state: "unavailable", reason: "flag_missing" };
  let j = null;
  try { j = JSON.parse(text); } catch (_e) { return { state: "unavailable", reason: "flag_malformed" }; }
  if (!j || typeof j !== "object" || Array.isArray(j)) return { state: "unavailable", reason: "flag_malformed" };
  if (j.schema !== BB_MAINT_SCHEMA) return { state: "unavailable", reason: "flag_schema_unknown", foundSchema: j.schema == null ? null : String(j.schema).slice(0, 60), on: !!j.enabled };
  if (typeof j.enabled !== "boolean") return { state: "unavailable", reason: "flag_enabled_invalid" };
  return j.enabled ? { state: "frozen", flag: j } : { state: "disabled", flag: j };
}
__name(bbMaintParseFlagText, "bbMaintParseFlagText");
/* LOCKED NOTE #1720: fixed for good, do not review or change. See LOCKED-NOTES.md. */
async function bbMaintRead(env, look) {
  if (!env || !env.BRAIN_BUCKET) return { state: "unavailable", reason: "no_bucket" };
  let text = null, etag = null;
  try {
    const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY);
    text = o ? await o.text() : null; etag = o && o.etag;
  } catch (e) {
    return { state: "unavailable", reason: "flag_read_failed", error: String(e && e.message || e) };
  }
  if (text == null && look) return { state: "unavailable", reason: "flag_missing" };
  if (text == null) {
    const seed = { schema: BB_MAINT_SCHEMA, enabled: false, reason: "bootstrap: fresh bucket seeded with the default disabled flag so writers are never permanently blocked (an owner freeze is always an existing written object, so absence can never mask one)", at: Date.now(), by: "bootstrap" };
    try {
      /* LOCKED NOTE #591: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(seed), { onlyIf: { etagDoesNotMatch: "*" } }) === null) {
              const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY); return o ? bbMaintParseFlagText(await o.text()) : { state: "unavailable", reason: "flag_missing" };
            }
    } catch (_eSeed) {
      return { state: "unavailable", reason: "flag_missing_seed_failed" };
    }
    return { state: "disabled", flag: seed, bootstrapped: true };
  }
  const parsed = bbMaintParseFlagText(text);
  /* LOCKED NOTE #2203: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (!look && parsed.state === "unavailable" && parsed.reason === "flag_schema_unknown" && !parsed.on) {
    const healed = { schema: BB_MAINT_SCHEMA, enabled: false, reason: "self-heal: unrecognised flag schema replaced with the default disabled flag (original backed up)", at: Date.now(), by: "self-heal" };
    try {
      await env.BRAIN_BUCKET.put("maintenance/v1/flag.unrecognised-" + Date.now() + ".json", text);
      if (await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(healed), etag ? { onlyIf: { etagMatches: etag } } : undefined) === null) {
              const o = await env.BRAIN_BUCKET.get(BB_MAINT_KEY); return o ? bbMaintParseFlagText(await o.text()) : { state: "unavailable", reason: "flag_missing" };
            }
    } catch (_eHeal) {
      return { state: "unavailable", reason: "flag_schema_unknown_heal_failed", foundSchema: parsed.foundSchema || null };
    }
    return { state: "disabled", flag: healed, healed: true, healedFrom: parsed.foundSchema || null };
  }
  return parsed;
}
__name(bbMaintRead, "bbMaintRead");
function bbMaintBlockedPayload(scope, state, reason) {
  const code = state === "frozen" ? "maintenance_freeze" : "maintenance_state_unavailable";
  const base = code === "maintenance_freeze" ? "Data writers and cloud restore are frozen by the owner (Phase C1)." : "Maintenance state could not be verified; writers stay blocked (fail closed).";
  const detail = reason ? base + " [" + String(reason).slice(0, 80) + "]" : base;
  return { ok: false, error: code, detail: detail, scope: String(scope || "sync"), at: Date.now() };
}
__name(bbMaintBlockedPayload, "bbMaintBlockedPayload");
function bbMaintBlockedResponse(scope, state, reason) {
  return jsonResponse(Object.assign({ v: 2 }, bbMaintBlockedPayload(scope, state, reason)), 503, TRACKER_NO_STORE_HEADERS);
}
__name(bbMaintBlockedResponse, "bbMaintBlockedResponse");
async function bbMaintGate(env, scope) {
  const m = await bbMaintRead(env);
  if (m.state === "disabled") return null;
  return bbMaintBlockedResponse(scope, m.state, m.reason);
}
__name(bbMaintGate, "bbMaintGate");
async function bbMaintRoute(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: { "Allow": "GET, POST" } });
  const auth = bbAdminAuth(request, env);
  if (!auth.ok)
    return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  if (request.method === "GET") {
    const m = await bbMaintRead(env, true);
    return jsonResponse({ ok: true, maintenance: { state: m.state, reason: m.flag && m.flag.reason || null, at: m.flag && m.flag.at || null, schema: m.flag && m.flag.schema || null }, unverifiable: m.state === "unavailable" ? { reason: m.reason, foundSchema: m.foundSchema || null } : null, flagKey: BB_MAINT_KEY }, 200);
  }
  if (request.method !== "POST")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  let body = null;
  try { body = await request.json(); } catch (_e) { body = null; }
  if (!body || typeof body !== "object" || typeof body.enabled !== "boolean")
    return jsonResponse({ ok: false, error: "bad_request", detail: "POST { enabled: true|false, reason } with the X-Admin-Token header" }, 400);
  const flag = { schema: BB_MAINT_SCHEMA, enabled: body.enabled, reason: String(body.reason || (body.enabled ? "Phase C1 owner-authorized writer freeze" : "Owner-authenticated resume")), at: Date.now(), by: "owner-authenticated" };
  try {
    await env.BRAIN_BUCKET.put(BB_MAINT_KEY, JSON.stringify(flag));
  } catch (e) {
    return jsonResponse({ ok: false, error: "flag_write_failed", detail: String(e && e.message || e) }, 500);
  }
  return jsonResponse({ ok: true, maintenance: { state: body.enabled ? "frozen" : "disabled", reason: flag.reason, at: flag.at, schema: flag.schema } }, 200);
}
__name(bbMaintRoute, "bbMaintRoute");
function bbInventoryNamespaceOf(key) {
  const k = String(key || "");
  const first = k.indexOf("/");
  if (first === -1) return "(root)";
  const top = k.slice(0, first + 1);
  if (top === "kv/") {
    const rest = k.slice(first + 1);
    if (rest.startsWith("tk3:")) return "kv/tk3:{user}";
    if (rest.startsWith("tracker_state_v2:")) return "kv/tracker_state_v2:{user}";
    const slash = rest.indexOf("/");
    return "kv/" + (slash === -1 ? rest : rest.slice(0, slash));
  }
  if (top === "hist/" || top === "learn/") {
    const rest = k.slice(first + 1);
    const uEnd = rest.indexOf("/");
    if (uEnd === -1) return top + "{user}";
    return top + "{user}/" + rest.slice(uEnd + 1).split("/")[0];
  }
  /* LOCKED NOTE #944: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (top === "evidence/") {
    const rest = k.slice(first + 1), uEnd = rest.indexOf("/");
    return uEnd === -1 ? "evidence/{user}" : "evidence/{user}/" + rest.slice(uEnd + 1).split("/")[0];
  }
  if (top === "maintenance/") return "maintenance/";
  const rest = k.slice(first + 1);
  const second = rest.indexOf("/");
  return top + (second === -1 ? "(objects)" : rest.slice(0, second) + "/");
}
__name(bbInventoryNamespaceOf, "bbInventoryNamespaceOf");
function bbRedactKeyForViewer(key, viewerUser) {
  const k = String(key || "");
  const tk3 = k.match(/^kv\/tk3:([^:]+):(.*)$/);
  if (tk3) return tk3[1] === viewerUser ? k : "kv/tk3:<other-user>:<redacted>";
  const tsv2 = k.match(/^kv\/tracker_state_v2:(.+)$/);
  if (tsv2) return tsv2[1] === viewerUser ? k : "kv/tracker_state_v2:<other-user>";
  const lu = k.match(/^(?:hist|learn|evidence)\/([^/]+)\/(.*)$/);
  if (lu) return lu[1] === viewerUser ? k : k.slice(0, k.indexOf("/") + 1) + "<other-user>/" + lu[2];
  return k;
}
__name(bbRedactKeyForViewer, "bbRedactKeyForViewer");
function bbInventoryClassify(ns) {
  const userScoped = ns.startsWith("hist/") || ns.startsWith("learn/") || ns.startsWith("evidence/") || ns.startsWith("kv/tk3:") || ns.startsWith("kv/tracker_state_v2:");
  const operational = ns === "maintenance/";
  return {
    scope: userScoped ? "user-scoped" : operational ? "operational" : "shared-or-provider",
    dataCategory: ns.startsWith("evidence/") ? "evidence reports" : ns.startsWith("learn/") ? "learning batches/twins/settlement acks" : ns.startsWith("hist/") ? "historical ledger, repair, samples, pick backups" : ns.startsWith("kv/tk3:") ? "tracker cloud-sync state" : ns.startsWith("kv/tracker_state_v2:") ? "tracker state (legacy pointer)" : ns.startsWith("sporty/") || ns.startsWith("cloudbet/") || ns.startsWith("srget/") ? "provider response cache (shared)" : operational ? "maintenance flag" : "unclassified",
    deletableSafely: userScoped ? "candidate (pending director authorization)" : operational ? "keep (operational)" : "DO NOT DELETE (shared/unverified)"
  };
}
__name(bbInventoryClassify, "bbInventoryClassify");
function bbInventorySummarize(keys) {
  const groups = new Map;
  for (const k of keys) {
    const ns = bbInventoryNamespaceOf(k);
    const g = groups.get(ns) || Object.assign({ namespace: ns, objects: 0 }, bbInventoryClassify(ns));
    g.objects++;
    groups.set(ns, g);
  }
  return Array.from(groups.values()).sort((a, b) => a.namespace.localeCompare(b.namespace));
}
__name(bbInventorySummarize, "bbInventorySummarize");
async function bbInventoryListAll(bucket, prefix, cap) {
  const keys = [];
  let cursor = undefined, pages = 0, truncated = false;
  do {
    const l = await bucket.list(cursor ? { prefix, cursor, limit: 1000 } : { prefix, limit: 1000 });
    pages++;
    for (const o of ((l && l.objects) || [])) keys.push(o.key);
    cursor = l && l.truncated ? l.cursor : undefined;
    /* LOCKED NOTE #947: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (cap && keys.length >= cap) { truncated = !!cursor || keys.length > cap; keys.length = cap; break; }
  } while (cursor);
  return { keys: keys, pages: pages, truncated: truncated, cap: cap || null };
}
__name(bbInventoryListAll, "bbInventoryListAll");
async function bbInventoryRoute(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: { "Allow": "GET" } });
  const auth = bbAdminAuth(request, env);
  if (!auth.ok)
    return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (request.method !== "GET")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  const url = new URL(request.url);
  const userKey = sanitizeTrackerUser(url.searchParams.get("user")) || sanitizeTrackerUser(request.headers.get("X-Engine-User")) || "";
  const out = { ok: true, readOnly: true, at: Date.now(), maintenance: await bbMaintRead(env, true), bucket: "thebetceobrain", namespaces: [], ownership: {}, userDetail: null, durableObject: null, versioning: null, limitations: [] };
  try {
    const all = await bbInventoryListAll(env.BRAIN_BUCKET, "", BB_INV_SAFETY_CAP);
    out.totalObjects = all.keys.length;
    out.pagination = { pages: all.pages, truncated: all.truncated, cap: all.cap, complete: !all.truncated };
    out.namespaces = bbInventorySummarize(all.keys);
    if (userKey) {
      const detail = {};
      for (const p of ["hist/" + userKey + "/", "learn/" + userKey + "/b/", "learn/" + userKey + "/r/", "learn/" + userKey + "/settle/", "kv/tk3:" + userKey + ":", "kv/tracker_state_v2:" + userKey]) {
        /* LOCKED NOTE #948: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        const r = await bbInventoryListAll(env.BRAIN_BUCKET, p, BB_INV_SAFETY_CAP); if (bbIsLegacyTracker(p)) r.keys = r.keys.filter((k) => k === p);
        detail[p] = { count: r.keys.length, pages: r.pages, truncated: r.truncated, complete: !r.truncated };
      }
      out.userDetail = { user: userKey, counts: detail };
      const kvAll = await bbInventoryListAll(env.BRAIN_BUCKET, "kv/", BB_INV_SAFETY_CAP);
      const mine = kvAll.keys.filter(k => bbRedactKeyForViewer(k, userKey) === k);
      const other = kvAll.keys.filter(k => bbRedactKeyForViewer(k, userKey) !== k);
      out.kvKeys = { mine: mine, otherUsers: { count: other.length, note: "other tenants' key identities redacted; outside this owner's deletion scope" }, pagination: { pages: kvAll.pages, truncated: kvAll.truncated, complete: !kvAll.truncated } };
      const otherUserKeys = all.keys.filter(k => bbRedactKeyForViewer(k, userKey) !== k);
      out.otherTenantKeySummary = { count: otherUserKeys.length, namespaces: bbInventorySummarize(otherUserKeys.map(k => bbRedactKeyForViewer(k, userKey))) };
    }
    out.versioning = { bucketVersioning: "Cloudflare R2 has no S3-style object versioning; objects are single-version", lifecycleRules: "NOT VERIFIED FROM WORKER — actual bucket lifecycle rules must be read via the authenticated Cloudflare API/dashboard (see Phase C2 investigation report)" };
    try {
      out.durableObject = await sbGateCall(env, { op: "storageInventory", viewerUser: userKey });
    } catch (e) {
      out.durableObject = { ok: false, error: String(e && e.message || e) };
      out.limitations.push("durable_object_inventory_failed");
    }
    out.limitations.push("browser localStorage/sessionStorage/IndexedDB/service-worker caches are on-device only and cannot be counted from the Worker");
    out.limitations.push("the separate bb-engine Worker deployment is outside this repository; see the writer map for its status");
  } catch (e) {
    return jsonResponse({ ok: false, error: "inventory_failed", detail: String(e && e.message || e), pagination: out.pagination || null, note: "an enumeration error is never reported as a complete inventory" }, 500);
  }
  return jsonResponse(out, 200);
}
__name(bbInventoryRoute, "bbInventoryRoute");

var BB_PURGE_CONFIRM = "purge-everything-step4";
/* the saved state of the old tracker is one file; the name of another user can begin the same way */
/* LOCKED NOTE #946: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function bbLegacyTrackerKey(userKey) { return "kv/tracker_state_v2:" + userKey; }
function bbIsLegacyTracker(prefix) { return prefix.startsWith("kv/tracker_state_v2:"); }
function bbPurgePrefixes(userKey) {
  return ["hist/" + userKey + "/", "learn/" + userKey + "/", "evidence/" + userKey + "/", "kv/tk3:" + userKey + ":", bbLegacyTrackerKey(userKey)];
}
async function bbPurgeListAll(bucket, prefix) {
  const keys = [];
  let cursor = undefined;
  do {
    const l = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of ((l && l.objects) || [])) keys.push(o.key);
    cursor = l && l.truncated ? l.cursor : undefined;
  } while (cursor);
  return bbIsLegacyTracker(prefix) ? keys.filter((k) => k === prefix) : keys;
}
var BB_LOCK_TTL_MS = 12 * 3600000;
var BB_LOCK_FREE_TRIES = 4;
var BB_LOCK_DAILY_WRONG_MAX = 20;
/* Design: Background jobs share one daily request allowance, so the account stays under Cloudflare's 100,000 a day. */
const BB_AUTOMATION_DAILY = 95000;
async function bbAutomationBudgetRoute(request, env) {
  const J = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*" } });
  if (!env || !env.BRAIN_BUCKET) return J({ ok: false, error: "no_bucket" }, 503);
  const day = new Date().toISOString().slice(0, 10), key = "budget/v1/automation-" + day + ".json";
  if (request.method !== "GET" && request.method !== "POST") return J({ ok: false, error: "method_not_allowed" }, 405);
  let cur = null, add = 0, job = "job";
  if (request.method === "POST") {
    /* LOCKED NOTE #2231: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const auth = bbAdminAuth(request, env); if (!auth.ok && auth.reason !== "admin_token_not_configured") return J({ ok: false, error: "admin_unauthorized" }, 401);
    let b = null; try { b = await request.json(); } catch (_e) {}
    add = Math.max(0, Math.min(20000, Math.round(Number(b && b.add) || 0)));
    job = String(b && b.job || "job").replace(/[^a-z0-9_-]/gi, "").slice(0, 30);
  }
  /* LOCKED NOTE #1710: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  for (let i = 0; ; i++) {
    let o = null;
    try { o = await env.BRAIN_BUCKET.get(key); const j = o ? JSON.parse(await o.text()) : null; cur = j && j.day === day ? j : { day, used: 0, runs: [] }; } catch (_e) { return J({ ok: false, error: "budget_unreadable" }, 503); }
    if (request.method === "GET") break;
    cur.used = (Number(cur.used) || 0) + add; cur.runs = (Array.isArray(cur.runs) ? cur.runs : []).concat([{ job, add, at: Date.now() }]).slice(-200);
    if (await env.BRAIN_BUCKET.put(key, JSON.stringify(cur), o ? (o.etag ? { onlyIf: { etagMatches: o.etag } } : undefined) : { onlyIf: { etagDoesNotMatch: "*" } }) !== null) break;
    if (i >= 7) return J({ ok: false, error: "budget_busy" }, 503);
  }
  return J({ ok: true, day, used: cur.used || 0, cap: BB_AUTOMATION_DAILY, left: Math.max(0, BB_AUTOMATION_DAILY - (cur.used || 0)), runs: (cur.runs || []).length });
}
async function bbLockSha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}
async function bbLockHmacHex(keyText, msg) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(keyText)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(String(msg)));
  return Array.from(new Uint8Array(sig)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}
function bbLockSameHex(a, b) {
  a = String(a || ""); b = String(b || "");
  if (a.length !== b.length || !a.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
/* Design: The PIN lives only in the worker's secrets; the unlock token is signed with a random secret and never reveals
   it. */
/* the PIN of the engine, without spaces around it. A PIN is saved but it is no PIN (not 4 to 8 digits): the engine stays shut and says so, it never stands open without a word */
function bbPinOf(env) { const p = String(env && env.BB_ENGINE_PIN || "").trim(); return /^\d{4,8}$/.test(p) ? p : ""; }
function bbPinBad(env) { return !bbPinOf(env) && String(env && env.BB_ENGINE_PIN || "").trim() !== ""; }
function bbLockSigningKey(env) {
  const k = env && typeof env.BB_LOCK_SIGNING_KEY === "string" ? env.BB_LOCK_SIGNING_KEY.trim() : "";
  return k.length >= 32 ? k : "";
}
async function bbLockKeyText(env) {
  const k = bbLockSigningKey(env);
  if (!k) return "";
  return k + "|" + await bbLockSha256Hex("bb-pin|" + bbPinOf(env)) + "|bb-lock-v4";
}
async function bbLockMakeToken(env, nowMs) {
  const keyText = await bbLockKeyText(env);
  if (!keyText) return null;
  const exp = nowMs + BB_LOCK_TTL_MS;
  const body = "v4." + exp;
  return { token: body + "." + await bbLockHmacHex(keyText, body), exp: exp };
}
async function bbLockTokenValid(env, token, nowMs) {
  if (!bbPinOf(env)) return false;
  const m = /^v4\.(\d{10,16})\.([0-9a-f]{64})$/.exec(String(token || ""));
  if (!m) return false;
  const exp = Number(m[1]);
  if (!(exp > nowMs) || exp > nowMs + BB_LOCK_TTL_MS + 60000) return false;
  const keyText = await bbLockKeyText(env);
  if (!keyText) return false;
  return bbLockSameHex(m[2], await bbLockHmacHex(keyText, "v4." + m[1]));
}
/* the tests of the other parts run a server without a PIN. Only code inside the same process can set this mark; no setting, address or request can */
function lockTestMark(env) { return !bbPinOf(env) && !bbPinBad(env) && globalThis[Symbol.for("engine-lock.tests")] === true; }
async function bbLockGate(request, env, url, lkParam) {
  /* LOCKED NOTE #896: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* LOCKED NOTE #2513: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* Owner's order (29 Dec 2026): without a PIN the engine locks itself. It never stands open because a PIN is gone. */
  if (lockTestMark(env)) return null;
  if (request.method === "OPTIONS" || url.pathname.indexOf("/lock/v1/") === 0) return null;
  /* LOCKED NOTE #1007: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const now = Date.now(), head = String(request.headers.get("X-Engine-Proxy-Token") || ""), tok = lkParam && (!head || await bbLockTokenValid(env, lkParam, now)) ? String(lkParam) : head; /* an old token in the address does not stand in the way of a good one beside it */
  const okCache = globalThis.__bbLockOk || (globalThis.__bbLockOk = new Map());
  const hit = okCache.get(tok);
  /* LOCKED NOTE #2204: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (tok && hit && hit.exp > now && hit.pin === bbPinOf(env) && hit.key && hit.key === bbLockSigningKey(env)) return null;
  if (tok && await bbLockTokenValid(env, tok, now)) {
    if (okCache.size > 200) okCache.clear();
    okCache.set(tok, { exp: Number(tok.split(".")[1]) || 0, pin: bbPinOf(env), key: bbLockSigningKey(env) });
    return null;
  }
  return new Response(JSON.stringify({ ok: false, error: "pin_required", locked: true }), {
    status: 401,
    headers: Object.assign({ "Content-Type": "application/json", "Cache-Control": "no-store" }, CORS_HEADERS)
  });
}
/* no more of a question is read than a PIN can need, however long it is */
async function shortText(request, max) {
  const r = request.body && request.body.getReader ? request.body.getReader() : null; if (!r) return (await request.text()).slice(0, max);
  const d = new TextDecoder(); let t = ""; for (;;) { const x = await r.read(); if (x.done) break; t += d.decode(x.value, { stream: true }); if (t.length >= max) { r.cancel().catch(() => {}); break; } } return t.slice(0, max);
}
async function bbLockRoute(request, env, url) {
  const now = Date.now();
  const bad = bbPinBad(env), configured = bad || !!bbPinOf(env);
  const noStore = { "Cache-Control": "no-store" };
  if (url.pathname === "/lock/v1/check") {
    if (!configured) return jsonResponse({ ok: true, configured: false }, 200, noStore);
    return jsonResponse({ ok: true, configured: true, valid: !bad && await bbLockTokenValid(env, url.searchParams.get("token"), now) }, 200, noStore);
  }
  if (url.pathname !== "/lock/v1/unlock" || request.method !== "POST") return jsonResponse({ ok: false, error: "not_found" }, 404, noStore);
  /* the PIN can be typed on the engine's own page only (also on the copy of it that this server hands out): another website the owner visits can neither try PINs nor read an answer. Without an Origin it is one of our own jobs */
  /* LOCKED NOTE #1081: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* LOCKED NOTE #1153: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* the engines are opened from Cloudflare Pages (thebetceo-<sport>.pages.dev) and from GitHub Pages: both are their own page */
  const OWN_PAGES = /^https:\/\/(?:bitplugceo\.github\.io|(?:[a-z0-9-]+\.)?thebetceo-(?:basketball|ice-hockey|american-football|baseball|tennis|football)\.pages\.dev)$/;
  const from = request.headers.get("Origin"); if (from && !OWN_PAGES.test(from) && from !== url.origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(from)) return jsonResponse({ ok: false, configured: configured, error: "not_the_engines_page" }, 403, noStore);
  if (!configured) return jsonResponse({ ok: false, configured: false }, 200, noStore);
  if (bad) return jsonResponse({ ok: false, configured: true, error: "pin_not_4_to_8_digits" }, 503, noStore);
  let body = null;
  /* LOCKED NOTE #1101: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  try { body = JSON.parse(await shortText(request, 200)); } catch (_e) { body = null; }
  const pin = String(body && body.pin || "");
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const failKey = "lock/v1/fails/" + (await bbLockSha256Hex("bb-lock|" + callerOf(ip))).slice(0, 32);
  /* LOCKED NOTE #421: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* the try is counted before the PIN is looked at, and only one of several at the same moment gets its place */
  const B = env.BRAIN_BUCKET; let fails = { n: 0, until: 0 }, mine = !B;
  for (let i = 0; B && !mine && i < 5; i++) {
    let o = null; try { o = await B.get(failKey); fails = soundCount(o && JSON.parse(await o.text()), now); } catch (_e) { fails = { n: 0, until: 0 }; }
    if (Number(fails.until) > now) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: Number(fails.until) - now }, 429, noStore);
    fails.n = (Number(fails.n) || 0) + 1; fails.until = fails.n > BB_LOCK_FREE_TRIES ? now + Math.min(3600000, 30000 * Math.pow(2, fails.n - BB_LOCK_FREE_TRIES - 1)) : 0;
    try { mine = (await B.put(failKey, JSON.stringify(fails), { onlyIf: o ? { etagMatches: o.etag } : { etagDoesNotMatch: "*" } })) !== null; /* null: somebody else was first */ } catch (_e) { mine = false; }
  }
  if (!mine) return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: 5000 }, 429, noStore);
  let guard = null;
  try { guard = await sbGateCall(env, { op: "pinguard", mode: "reserve", max: BB_LOCK_DAILY_WRONG_MAX, caller: failKey }); } catch (_g) { guard = null; }
  if (!guard) return jsonResponse({ ok: false, configured: true, error: "lock_guard_unavailable" }, 503, noStore);
  if (guard.allowed !== true) {
    const nextDay = Date.parse(new Date(now).toISOString().slice(0, 10) + "T00:00:00Z") + 86400000;
    return jsonResponse({ ok: false, configured: true, locked: true, retryInMs: nextDay - now }, 429, noStore);
  }
  const good = /^\d{4,8}$/.test(pin) && bbLockSameHex(await bbLockSha256Hex("bb-pin|" + pin), await bbLockSha256Hex("bb-pin|" + bbPinOf(env)));
  if (good) { try { await sbGateCall(env, { op: "pinguard", mode: "release", max: BB_LOCK_DAILY_WRONG_MAX, caller: failKey }); } catch (_r) { console.error("pinguard release failed", String(_r && _r.message || _r)); } }
  if (good) {
    if (B) { try { await B.delete(failKey); } catch (_e) {} }
    const t = await bbLockMakeToken(env, now);
    if (!t) return jsonResponse({ ok: false, configured: true, error: "signing_key_missing" }, 503, noStore);
    return jsonResponse({ ok: true, configured: true, token: t.token, exp: t.exp }, 200, noStore);
  }
  /* LOCKED NOTE #1075: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return jsonResponse({ ok: false, configured: true, wrong: true, triesLeft: Math.max(0, BB_LOCK_FREE_TRIES + 1 - fails.n), retryInMs: fails.until ? fails.until - now : 0 }, 403, noStore);
}
/* the callers of one home network count as one: of the new kind of address (IPv6) only the first half says which home it is, and one home has endlessly many. An IPv4 address counts as it is */
function callerOf(ip) {
  ip = String(ip || "unknown").toLowerCase(); if (ip.indexOf(":") < 0 || ip.indexOf(".") >= 0) return ip;
  const two = ip.split("::"), head = two[0] ? two[0].split(":") : [], tail = two[1] ? two[1].split(":") : [];
  const all = two.length > 1 ? head.concat(new Array(Math.max(0, 8 - head.length - tail.length)).fill("0"), tail) : head;
  /* LOCKED NOTE #1423: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return "v6:" + all.slice(0, 4).map((g) => (g || "0").replace(/^0+(?=.)/, "")).join(":");
}
/* a stored count that is damaged starts clean; no wait is ever longer than an hour */
function soundCount(v, now) {
  const o = v && typeof v === "object" && !Array.isArray(v) ? v : {}, num = (x) => (typeof x === "number" && Number.isFinite(x) && x > 0 ? x : 0), until = num(o.until), at = num(o.at);
  /* LOCKED NOTE #1422: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  return { n: num(o.n), until: until > now + 3600e3 ? 0 : until, at: at > now ? 0 : at };
}
async function bbPurgeV1Route(request, env) {
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  /* LOCKED NOTE #945: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const auth = bbAdminAuth(request, env); /* like the other two maintenance routes */
  if (!auth.ok) return jsonResponse({ ok: false, error: "admin_unauthorized", reason: auth.reason }, 401);
  if (!env || !env.BRAIN_BUCKET)
    return jsonResponse({ ok: false, error: "no_bucket" }, 503);
  const url = new URL(request.url);
  const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
  if (!userKey)
    return jsonResponse({ ok: false, error: "missing_user" }, 400);
  const prefixes = bbPurgePrefixes(userKey);
  if (request.method === "GET") {
    const counts = {};
    for (const p of prefixes) {
      try { counts[p] = (await bbPurgeListAll(env.BRAIN_BUCKET, p)).length; }
      catch (e) { counts[p] = "error: " + String(e && e.message || e); }
    }
    return jsonResponse({ ok: true, dryRun: true, user: userKey, counts }, 200, TRACKER_NO_STORE_HEADERS);
  }
  if (request.method !== "POST")
    return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);
  /* LOCKED NOTE #2232: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (env.BB_PURGE_REENABLE_ONCE !== "yes-really-once")
    return jsonResponse({ ok: false, error: "purge_retired", detail: "The one-time Step 4 purge already ran on 2026-12-12. Repeating it would destroy data saved since, so this route no longer deletes anything." }, 410, TRACKER_NO_STORE_HEADERS);
  let body = null;
  try { body = await request.json(); } catch (_e) { body = null; }
  if (!body || body.confirm !== BB_PURGE_CONFIRM)
    return jsonResponse({ ok: false, error: "confirm_required" }, 403);
  /* LOCKED NOTE #2233: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const deleted = {}, remaining = {}; let clean = true;
  for (const p of prefixes) {
    let total = null, lastError = null;
    try {
      for (let pass = 0; pass < 3; pass++) {
        const keys = await bbPurgeListAll(env.BRAIN_BUCKET, p);
        if (total === null) total = keys.length;
        if (!keys.length) break;
        for (let i = 0; i < keys.length; i += 500)
          await env.BRAIN_BUCKET.delete(keys.slice(i, i + 500));
      }
    } catch (e) { lastError = String(e && e.message || e); }
    try { remaining[p] = (await bbPurgeListAll(env.BRAIN_BUCKET, p)).length; } catch (e) { remaining[p] = null; lastError = lastError || String(e && e.message || e); }
    deleted[p] = lastError ? "error: " + lastError : Math.max(0, total - remaining[p]);
    if (lastError || remaining[p] !== 0) clean = false;
  }
  return jsonResponse({ ok: clean, user: userKey, deleted, remaining }, clean ? 200 : 500, TRACKER_NO_STORE_HEADERS);
}
__name(bbPurgeV1Route, "bbPurgeV1Route");
/* LOCKED NOTE #2234: fixed for good, do not review or change. See LOCKED-NOTES.md. */
async function learnTombsLoad(env, userKey) {
  /* Design: a read that fails is an error, never an empty list, or deleted records would come back. */
  const o = await env.BRAIN_BUCKET.get(LEARN_V1_PREFIX + userKey + "/tombstones.json"); if (!o) return new Set();
  let j = null; const text = await o.text(); try { j = JSON.parse(text); } catch (_e) {}
    /* LOCKED NOTE #632: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!Array.isArray(j)) throw new Error("tombstones_unreadable");
    const set = new Set(j.map(String)); set.etag = o.etag;
  return set;
}
/* LOCKED NOTE #204: fixed for good, do not review or change. See LOCKED-NOTES.md. */
async function learnTombsAdd(env, userKey, ids) {
  for (let i = 0; i < 6; i++) {
    const set = await learnTombsLoad(env, userKey), before = set.size; ids.forEach((id) => set.add(id));
    if (await env.BRAIN_BUCKET.put(LEARN_V1_PREFIX + userKey + "/tombstones.json", JSON.stringify(Array.from(set)), { onlyIf: set.etag ? { etagMatches: set.etag } : { etagDoesNotMatch: "*" } }) !== null) return { added: set.size - before, size: set.size };
  }
  throw new Error("tombstones_busy");
}
/* Design: Learner records are kept at most 120 days; what was learnt from them stays. */
async function learnRetiredLoad(env, userKey) {
  /* LOCKED NOTE #2235: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const o = await env.BRAIN_BUCKET.get(LEARN_V1_PREFIX + userKey + "/retired.json"); if (!o) return new Set(); let j = null; const text = await o.text(); try { j = JSON.parse(text); } catch (_e) {} if (!Array.isArray(j) && !(j && Array.isArray(j.ids))) throw new Error("retired_unreadable"); const a = Array.isArray(j) ? j : j && Array.isArray(j.ids) ? j.ids : []; return new Set(a.map(String));
}
function learnBatchKeyPrefix(userKey) {
  return userKey + "/b/";
}
__name(learnBatchKeyPrefix, "learnBatchKeyPrefix");
function learnParseJsonCap(text, maxBytes) {
  if (!text || bytesOf(text) > maxBytes)
    return null;
  try {
    return JSON.parse(text);
  } catch (_) {
    return null;
  }
}
__name(learnParseJsonCap, "learnParseJsonCap");
function learnMetaTs(meta) {
  const v = meta && typeof meta === "object" ? Date.parse(String(meta.lastTrainingAt || "")) : NaN;
  return Number.isFinite(v) ? v : -1;
}
__name(learnMetaTs, "learnMetaTs");
/* the limits are bytes, and a letter can be more than one */
/* a slip is read once and never further than its limit, before anything is looked up for it */
/* LOCKED NOTE #949: fixed for good, do not review or change. See LOCKED-NOTES.md. */
async function readSlip(request, max) {
  const parts = []; let n = 0; const rd = request.body && request.body.getReader ? request.body.getReader() : null; if (!rd) { const t = await request.text(); return bytesOf(t) > max ? null : t; }
  for (;;) { const c = await rd.read(); if (c.done) break; n += c.value.length; if (n > max) { try { await rd.cancel(); } catch (_e) {} return null; } parts.push(c.value); }
  const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; } return new TextDecoder().decode(all);
}
/* LOCKED NOTE #942: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function bytesOf(t) { return new TextEncoder().encode(String(t)).length; }
async function learnListBatchIds(env, userKey, cap, kind) {
  const prefix = LEARN_V1_PREFIX + userKey + "/" + (kind === "r" ? "r" : "b") + "/";
  const ids = [];
  const up = {};
  Object.defineProperty(ids, "up", { value: up, enumerable: false });
  let cursor;
  for (let page = 0; page < 40; page++) {
    const cur = await env.BRAIN_BUCKET.list(cursor ? { prefix, cursor, limit: 1000 } : { prefix, limit: 1000 });
    for (const o of cur && cur.objects || []) {
      const k = String(o.key || "");
      if (!k.startsWith(prefix))
        continue;
      const id = k.slice(prefix.length);
      if (id && LEARN_BATCH_ID_RE.test(id)) {
        /* LOCKED NOTE #2236: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (ids.length >= cap) { ids.truncated = true; break; }
        ids.push(id);
        if (o.uploaded && o.uploaded.getTime) up[id] = o.uploaded.getTime();
      }
    }
    /* LOCKED NOTE #940: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!cur || !cur.truncated || ids.length >= cap || page === 39) {
      if (cur && cur.truncated)
        ids.truncated = true;
      break;
    }
    cursor = cur.cursor;
  }
  return ids;
}
__name(learnListBatchIds, "learnListBatchIds");
async function learnFetchRows(env, userKey, ids, cap, kind) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
  const prefix = userKey + "/" + (kind === "r" ? "r" : "b") + "/";
  const rows = [];
  for (let i = 0; i < ids.length && rows.length < cap; i += 40) {
    const part = ids.slice(i, i + 40);
    const texts = await Promise.all(part.map((id) => r2Store.get(prefix + id)));
    for (let k = 0; k < texts.length; k++) {
      const row = learnParseJsonCap(texts[k], LEARN_POST_MAX_BYTES);
      /* LOCKED NOTE #2237: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (row && typeof row === "object" && String(row.id) === String(part[k]) && LEARN_BATCH_ID_RE.test(String(row.id)))
        rows.push(row);
      if (rows.length >= cap)
        break;
    }
  }
  return rows;
}
__name(learnFetchRows, "learnFetchRows");
/* Design: Full records leave exactly as they are stored. Reading and rewriting a page of them took more computing time than
   one request is given, so the learner's job got no answer however often it asked. */
/* LOCKED NOTE #2205: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function learnRawRows(env, userKey, ids) {
  const prefix = LEARN_V1_PREFIX + userKey + "/b/", enc = new TextEncoder(), ahead = [];
  let next = 0, sent = 0;
  const load = async (id) => { const o = await env.BRAIN_BUCKET.get(prefix + id).catch(() => env.BRAIN_BUCKET.get(prefix + id)); return o ? new Uint8Array(await o.arrayBuffer()) : null; };
  const fill = () => { while (ahead.length < 4 && next < ids.length) { const p = load(ids[next++]); p.catch(() => {}); ahead.push(p); } };
  const body = new ReadableStream({
    start(c) { fill(); c.enqueue(enc.encode('{"ok":true,"v":1,"rows":[')); },
    async pull(c) {
      while (ahead.length) {
        /* LOCKED NOTE #2238: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        const b = await ahead.shift().catch(() => null); fill();
        if (!b || b.length < 3 || b[0] !== 123 || b[b.length - 1] !== 125) continue;
        if (sent++) c.enqueue(enc.encode(","));
        c.enqueue(b);
        return;
      }
      c.enqueue(enc.encode("]}")); c.close();
    }
  });
  return new Response(body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", ...TRACKER_NO_STORE_HEADERS } });
}
__name(learnRawRows, "learnRawRows");
/* Design: Every record is listed, part by part (2,000 unless more are asked for), so the list never ends before the records do. */
async function learnListPart(env, userKey, cursor, pages) {
  const prefix = LEARN_V1_PREFIX + userKey + "/b/", tombs = await learnTombsLoad(env, userKey), ids = [], up = {};
  let cur = cursor || null;
  /* LOCKED NOTE #2257: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const many = Math.floor(Math.max(1, Math.min(5, Number(pages) || 2)));
  for (let page = 0; page < many; page++) {
    const r = await env.BRAIN_BUCKET.list(cur ? { prefix, cursor: cur, limit: 1000 } : { prefix, limit: 1000 });
    for (const o of r && r.objects || []) {
      const id = String(o.key || "").slice(prefix.length);
      if (!id || !LEARN_BATCH_ID_RE.test(id) || tombs.has(id)) continue;
      ids.push(id);
      if (o.uploaded && o.uploaded.getTime) up[id] = o.uploaded.getTime();
    }
    cur = r && r.truncated && r.cursor || null;
    if (!cur) break;
  }
  const out = { ok: true, v: 1, ids, up, next: cur };
  if (!cursor) out.tombs = Array.from(tombs);
  return learnJson(out);
}
__name(learnListPart, "learnListPart");

const LEARN_SHADOW_FAST_MAX_ROWS = 300;
function learnShadowEntry(row) {
  if (!row || typeof row !== "object" || row.shadowSlate !== true) return null;
  const id = String(row.id || "").trim();
  if (!id || !LEARN_BATCH_ID_RE.test(id)) return null;
  const eventDateMs = Number(row.eventDateMs) || Date.parse(String(row.eventDate || ""));
  const capturedAtMs = Number(row.capturedAtMs) || Date.parse(String(row.capturedAt || ""));
  const fm = row.fixtureMeta && typeof row.fixtureMeta === "object" ? row.fixtureMeta : {};
  const homeTeam = String(row.homeTeam || fm.homeTeam || fm.homeTeamName || "").trim();
  const awayTeam = String(row.awayTeam || fm.awayTeam || fm.awayTeamName || "").trim();
  const league = String(row.league || "").trim();
  if (!(Number.isFinite(eventDateMs) && eventDateMs > 0 && Number.isFinite(capturedAtMs) && capturedAtMs > 0 && capturedAtMs < eventDateMs)) return null;
  if (!league || !homeTeam || !awayTeam || homeTeam === awayTeam) return null;
  return {
    id,
    eventId: String(row.eventId || fm.eventId || ""),
    cloudbetEventId: String(fm.cloudbetEventId || fm.cloudbetId || ""),
    league,
    homeTeam,
    awayTeam,
    eventDateMs,
    capturedAtMs,
    hasLine: BBCompact.hasLine(row),
    broken: BBCompact.broken(row)
  };
}
async function learnShadowIndexWrite(env, userKey, rows) {
  const byDay = new Map();
  for (const row of rows || []) {
    const entry = learnShadowEntry(row);
    if (!entry) continue;
    if (!byDay.has(new Date(entry.eventDateMs).toISOString().slice(0, 10))) byDay.set(new Date(entry.eventDateMs).toISOString().slice(0, 10), new Map());
    byDay.get(new Date(entry.eventDateMs).toISOString().slice(0, 10)).set(entry.id, entry);
  }
  let written = 0;
  for (const [day, map] of byDay) {
    const entries = Array.from(map.values()).sort((a, b) => a.eventDateMs - b.eventDateMs || a.id.localeCompare(b.id));
    if (!entries.length) continue;
    await Promise.all(entries.map(async entry => {
      const key = LEARN_V1_PREFIX + userKey + "/shadow-index/" + day + "/" + encodeURIComponent(entry.id) + ".json";
      await env.BRAIN_BUCKET.put(key, "{}", { customMetadata: {
        v: "1", id: entry.id, eventId: entry.eventId,
        league: entry.league, homeTeam: entry.homeTeam, awayTeam: entry.awayTeam,
        eventDateMs: String(entry.eventDateMs), capturedAtMs: String(entry.capturedAtMs), line: !entry.hasLine ? "0" : entry.broken ? "2" : "1"
      } });
      written++;
    }));
  }
  return written;
}
/* LOCKED NOTE #2240: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function learnShadowEntryOk(e, day) {
  const at = Number(e.eventDateMs), seen = Number(e.capturedAtMs), a = String(e.homeTeam || "").trim(), b = String(e.awayTeam || "").trim();
  return at > 0 && at < 8e15 && seen > 0 && seen < at && !!String(e.league || "").trim() && !!a && !!b && a !== b && new Date(at).toISOString().slice(0, 10) === day;
}
async function learnShadowIndexReadDay(env, userKey, day) {
  const prefix = LEARN_V1_PREFIX + userKey + "/shadow-index/" + day + "/";
  const rows = new Map();
  /* LOCKED NOTE #2239: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  let cursor = null, pages = 0, cut = false;
  while (pages++ < 8) {
    const page = await env.BRAIN_BUCKET.list(cursor ? { prefix, cursor, limit: 1000, include: ["customMetadata"] } : { prefix, limit: 1000, include: ["customMetadata"] });
    for (const obj of page && page.objects || []) {
      const key = String(obj.key || "");
      if (!key.startsWith(prefix) || key.endsWith("/_backfill.json")) continue;
      let data = null;
      const cm = obj.customMetadata && typeof obj.customMetadata === "object" ? obj.customMetadata : null;
      if (cm && cm.id && LEARN_BATCH_ID_RE.test(String(cm.id)) && cm.eventDateMs != null) {
        if (learnShadowEntryOk(cm, day)) rows.set(String(cm.id), {
          id: String(cm.id), eventId: String(cm.eventId || ""), league: String(cm.league || ""),
          homeTeam: String(cm.homeTeam || ""), awayTeam: String(cm.awayTeam || ""),
          eventDateMs: Number(cm.eventDateMs), capturedAtMs: Number(cm.capturedAtMs), hasLine: cm.line == null ? null : cm.line !== "0", broken: cm.line === "2"
        });
      } else {
        const raw = await env.BRAIN_BUCKET.get(key);
        if (!raw) continue;
        try { data = JSON.parse(await raw.text()); } catch (_e) {}
        (data && Array.isArray(data.rows) ? data.rows : []).forEach(entry => {
          if (entry && entry.id && LEARN_BATCH_ID_RE.test(String(entry.id)) && learnShadowEntryOk(entry, day)) rows.set(String(entry.id), entry);
        });
      }
    }
    if (!page || !page.truncated) break;
    if (!page.cursor || pages >= 8) { cut = true; break; }
    cursor = page.cursor;
  }
  return { rows: Array.from(rows.values()), truncated: cut };
}
/* LOCKED NOTE #2258: fixed for good, do not review or change. See LOCKED-NOTES.md. */
async function learnFetchRowsFast(env, userKey, ids, cap) {
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
  const prefix = userKey + "/b/";
  const wanted = Array.from(new Set((ids || []).map(String).filter(id => LEARN_BATCH_ID_RE.test(id)))).slice(0, cap == null ? LEARN_SHADOW_FAST_MAX_ROWS : Math.max(0, Math.floor(Number(cap) || 0)));
  const chunks = [];
  for (let i = 0; i < wanted.length; i += 40) chunks.push(wanted.slice(i, i + 40));
  const rowsById = new Map();
  let next = 0;
  const workers = Array.from({ length: Math.min(4, chunks.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= chunks.length) return;
      const part = chunks[index];
      const texts = await Promise.all(part.map(id => r2Store.get(prefix + id)));
      for (let i = 0; i < texts.length; i++) {
        const row = learnParseJsonCap(texts[i], LEARN_POST_MAX_BYTES);
        if (row && typeof row === "object" && row.id && LEARN_BATCH_ID_RE.test(String(row.id))) rowsById.set(String(row.id), row);
      }
    }
  });
  await Promise.all(workers);
  return wanted.map(id => rowsById.get(id)).filter(Boolean);
}
function learnShadowUtcDays(fromMs, toMs) {
  const out = [];
  let t = Date.UTC(new Date(fromMs).getUTCFullYear(), new Date(fromMs).getUTCMonth(), new Date(fromMs).getUTCDate());
  while (t < toMs && out.length < 4) {
    out.push(new Date(t).toISOString().slice(0, 10));
    t += 86400000;
  }
  return out;
}
async function learnShadowFastGet(env, userKey, url) {
  const fromMs = Number(url.searchParams.get("from"));
  const toMs = Number(url.searchParams.get("to"));
  if (!Number.isSafeInteger(fromMs) || !Number.isSafeInteger(toMs) || fromMs < 1e12 || toMs <= fromMs || toMs - fromMs > 72 * 3600000) {
    return learnJson({ ok: false, v: 1, error: "bad_shadow_window" }, 400);
  }
  const days = learnShadowUtcDays(fromMs, toMs);
  if (!days.length || new Date(fromMs).getTime() >= toMs) return learnJson({ ok: true, v: 1, rows: [], count: 0, truncated: false });
  const dayResults = await Promise.all(days.map(day => learnShadowIndexReadDay(env, userKey, day)));
  /* one entry per record: a game moved to another day leaves its old entry behind */
  const byId = new Map();
  dayResults.flatMap(x => x.rows || []).forEach(e => { const had = byId.get(String(e.id)); if (!had || Number(e.capturedAtMs) > Number(had.capturedAtMs)) byId.set(String(e.id), e); });
  const entries = Array.from(byId.values());
  const tombs = await learnTombsLoad(env, userKey);
  const retired = await learnRetiredLoad(env, userKey);
  const leagueParam = String(url.searchParams.get("leagues") || "").trim().toLowerCase();
  const wantedLeagues = leagueParam ? new Set(leagueParam.split(",").map(x => x.trim()).filter(Boolean)) : null;
  const selected = entries.filter(e => e && e.id && !tombs.has(String(e.id)) && !retired.has(String(e.id)) &&
    Number(e.eventDateMs) >= fromMs && Number(e.eventDateMs) < toMs &&
    (!wantedLeagues || wantedLeagues.has(String(e.league || "").trim().toLowerCase())))
    .sort((a, b) => Number(a.eventDateMs) - Number(b.eventDateMs) || String(a.id).localeCompare(String(b.id)));
  if (url.searchParams.get("fields") === "index") return learnJson({ ok: true, v: 1, entries: selected, count: selected.length, truncated: dayResults.some(x => x.truncated) });
  const capped = selected.slice(0, LEARN_SHADOW_FAST_MAX_ROWS);
  const rows = await learnFetchRowsFast(env, userKey, capped.map(e => e.id), LEARN_SHADOW_FAST_MAX_ROWS);
  const verifiedRows = rows.filter(row => {
    const entry = learnShadowEntry(row);
    /* LOCKED NOTE #2241: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const ofLeague = !wantedLeagues || !!entry && wantedLeagues.has(entry.league.toLowerCase());
    return ofLeague && !!entry && entry.eventDateMs >= fromMs && entry.eventDateMs < toMs && !tombs.has(String(row.id)) && !retired.has(String(row.id));
  }).sort((a, b) => Number(a.eventDateMs || 0) - Number(b.eventDateMs || 0));
  return learnJson({
    ok: true, v: 1, rows: url.searchParams.get("compact") ? verifiedRows.map(r => BBCompact.compact(r, null, Date.now())) : verifiedRows, count: verifiedRows.length,
    indexedCount: selected.length, truncated: selected.length > capped.length || dayResults.some(x => x.truncated)
  });
}
async function learnHandleGet(env, userKey, sub, url) {
  /* a deleted record is in no answer, whether its file is gone or not */
  const alive = async (ids) => { const t = await learnTombsLoad(env, userKey); return ids.some((id) => t.has(id)) ? Object.assign(ids.filter((id) => !t.has(id)), { truncated: ids.truncated, up: ids.up }) : ids; };
  if (sub === "meta") {
    const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
    const raw = await r2Store.get(userKey + "/meta.json");
    const w = learnParseJsonCap(raw, LEARN_META_MAX_BYTES);
    if (!w || typeof w !== "object" || !w.meta || typeof w.meta !== "object")
      return learnJson({ ok: true, v: 1, meta: null, savedAt: null });
    return learnJson({ ok: true, v: 1, meta: w.meta, savedAt: w.savedAt || null, rev: Number(w.rev) || 0 });
  }
  if (sub === "shadow") return await learnShadowFastGet(env, userKey, url);
  /* Design: the ready predictions of the games to come, one finished file (tools/ready-job.mjs writes it after every background run). It is only handed out, so it
     takes no computing time however many games it holds; a device that has this very file already is told so, and one that has a file of the last three hours gets
     only what changed since (ready/step/<tag>). With again=1: which games the background run is to
     predict once more, and which it has just tried without success. */
  if (sub === "ready") {
    if (url.searchParams.get("again")) {
      const list = await env.BRAIN_BUCKET.get(LEARN_V1_PREFIX + userKey + "/ready/again.json");
      return list ? new Response(list.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/json", "Cache-Control": "no-store" } }) : learnJson({ ok: false, v: 1, error: "nothing_ready" }, 404);
    }
    const id = String(url.searchParams.get("id") || ""), have = String(url.searchParams.get("have") || "");
    if (id && !LEARN_BATCH_ID_RE.test(id)) return learnJson({ ok: false, v: 1, error: "bad_id" }, 400);
    const key = LEARN_V1_PREFIX + userKey + "/ready/" + (id ? "in/" + id : "all") + ".json.gz";
    if (!id && /^[0-9a-f]{32}$/.test(have)) {
      const top = await env.BRAIN_BUCKET.head(key), step = top && top.etag !== have ? await env.BRAIN_BUCKET.get(LEARN_V1_PREFIX + userKey + "/ready/step/" + have + ".json.gz") : null;
      if (top && top.etag === have) return learnJson({ ok: true, v: 1, same: true });
      if (step) return new Response(step.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/gzip", "Cache-Control": "no-store" } });
    }
    const obj = await env.BRAIN_BUCKET.get(key);
    if (!obj) return learnJson({ ok: false, v: 1, error: "nothing_ready" }, 404);
    return new Response(obj.body, { status: 200, headers: { ...CORS_HEADERS, "Content-Type": "application/gzip", "Cache-Control": "no-store", "X-Ready-Tag": String(obj.etag || ""), "Access-Control-Expose-Headers": "X-Ready-Tag" } });
  }
  if (sub === "repair") {
    let repair = { error: "gate_unavailable" };
    try { const r = await sbGateCall(env, { op: "repair" }); repair = r && r.repair ? r.repair : r; } catch (e) { repair = { error: String(e && e.message || e) }; }
    if (!repair || typeof repair !== "object" || repair.error) return learnJson({ ok: false, v: 1, error: "repair_unavailable", repair: repair || null }, 503);
    return learnJson({ ok: true, v: 1, repair: repair });
  }
  if (sub === "settle") {
    const idsParam = url.searchParams.get("ids");
    if (idsParam) {
      const ids = tk3IdList(idsParam, LEARN_BATCH_ID_RE, 25);
      if (!ids)
        return learnJson({ ok: false, v: 1, error: "bad_ids" }, 400);
      const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
      const texts = await Promise.all(ids.map((id) => r2Store.get(userKey + "/settle/" + id)));
      const rows = [];
      for (let i = 0; i < ids.length; i++) {
        const row = learnParseJsonCap(texts[i], LEARN_POST_MAX_BYTES);
        if (row && typeof row === "object" && String(row.eventId) === String(ids[i]) && row.payload)
          rows.push(row);
      }
      return learnJson({ ok: true, v: 1, rows });
    }
    const stagedIds = await sbRepListIds(env.BRAIN_BUCKET, LEARN_V1_PREFIX + userKey + "/settle/");
    return learnJson({ ok: true, v: 1, ids: stagedIds.slice(0, 200), truncated: stagedIds.length > 200 });
  }
  if (sub === "batches") {
    if (url.searchParams.get("repaired")) {
      const idsParam = url.searchParams.get("ids");
      const ids = await alive(idsParam
        ? String(idsParam).split(",").map((s) => String(s || "").trim()).filter((id) => LEARN_BATCH_ID_RE.test(id)).slice(0, 200)
        : await learnListBatchIds(env, userKey, LEARN_ALL_MAX, "r"));
      /* LOCKED NOTE #2242: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      let rows = await learnFetchRows(env, userKey, ids, LEARN_ALL_MAX, "r");
      if (url.searchParams.get("compact")) rows = rows.map((r) => ({ id: r.id, markets: (Array.isArray(r.markets) ? r.markets : []).filter((m) => m && m.repairedInputs).map((m) => ({ id: m.id, repairedInputs: m.repairedInputs })) }));
      return learnJson({ ok: true, v: 1, repaired: true, rows, truncated: ids.length > rows.length || !!ids.truncated });
    }
    if (url.searchParams.get("repairedids")) {
      const ids = await alive(await learnListBatchIds(env, userKey, LEARN_ALL_MAX, "r"));
      return learnJson({ ok: true, v: 1, repairedIds: ids, truncated: !!ids.truncated });
    }
    if (url.searchParams.get("list") === "part") return await learnListPart(env, userKey, url.searchParams.get("cursor"), url.searchParams.get("pages"));
    if (url.searchParams.get("list")) {
      const ids = await learnListBatchIds(env, userKey, LEARN_LIST_MAX);
      const tombs = await learnTombsLoad(env, userKey);
      const kept = ids.filter((id) => !tombs.has(id));
      const extra = {};
      if (url.searchParams.get("meta")) { const up = {}; kept.forEach((id) => { if (ids.up && ids.up[id]) up[id] = ids.up[id]; }); extra.up = up; }
      return learnJson(Object.assign({ ok: true, v: 1, ids: kept, truncated: !!ids.truncated, tombs: Array.from(tombs) }, extra));
    }
    if (url.searchParams.get("all")) {
      const ids = await alive(await learnListBatchIds(env, userKey, LEARN_ALL_MAX));
      const rows = await learnFetchRows(env, userKey, ids, LEARN_ALL_MAX);
      return learnJson({ ok: true, v: 1, rows, truncated: ids.length > rows.length || !!ids.truncated });
    }
    const small = !!url.searchParams.get("compact");
    const ids = tk3IdList(url.searchParams.get("ids"), LEARN_BATCH_ID_RE, small ? LEARN_IDS_MAX : LEARN_RAW_IDS_MAX);
    if (!ids)
      return learnJson({ ok: false, v: 1, error: "bad_ids" }, 400);
    const kept = await alive(ids);
    if (!small) return learnRawRows(env, userKey, kept);
    const rows = await learnFetchRows(env, userKey, kept, LEARN_IDS_MAX);
    return learnJson({ ok: true, v: 1, rows: rows.map((r) => BBCompact.compact(r, null, Date.now())) });
  }
  return learnJson({ ok: false, v: 1, error: "unknown_endpoint" }, 404);
}
__name(learnHandleGet, "learnHandleGet");
async function learnHandlePost(request, env, userKey, sub) {
  /* LOCKED NOTE #813: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const frozen = await bbMaintGate(env, "learner_sync"); if (frozen) return frozen;
  const maxBytes = sub === "meta" ? LEARN_META_MAX_BYTES : LEARN_POST_MAX_BYTES;
  const len = Number(request.headers.get("Content-Length") || 0);
  if (len > maxBytes)
    return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes }, 413);
  const text = await request.text();
  if (bytesOf(text) > maxBytes)
    return learnJson({ ok: false, v: 1, error: "body_too_large", maxBytes }, 413);
  const body = learnParseJsonCap(text, LEARN_POST_MAX_BYTES);
  if (!body || typeof body !== "object")
    return learnJson({ ok: false, v: 1, error: "bad_json" }, 400);
  const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
  if (sub === "meta") {
    const meta = body.meta;
    if (!meta || typeof meta !== "object" || Array.isArray(meta))
      return learnJson({ ok: false, v: 1, error: "bad_meta" }, 400);
    /* LOCKED NOTE #2243: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    for (let turn = 0; turn < 5; turn++) {
    const atHand = await r2Store.getVersioned(userKey + "/meta.json"), rawStored = atHand ? atHand.text : null;
    const stored = learnParseJsonCap(rawStored, LEARN_META_MAX_BYTES);
    const storedMeta = stored && typeof stored === "object" ? stored.meta : null;
    if (!body.force && storedMeta && typeof storedMeta === "object" && learnMetaTs(storedMeta) > learnMetaTs(meta)) {
      return learnJson({ ok: false, v: 1, error: "stale_meta", meta: storedMeta, savedAt: stored.savedAt || null, rev: Number(stored.rev) || 0 }, 409);
    }
    const wrapper = {
      rev: ((stored && Number(stored.rev)) || 0) + 1,
      savedAt: new Date().toISOString(),
      meta
    };
    if (await r2Store.putIf(userKey + "/meta.json", JSON.stringify(wrapper), atHand && atHand.etag))
    return learnJson({ ok: true, v: 1, rev: wrapper.rev, savedAt: wrapper.savedAt });
    }
    return learnJson({ ok: false, v: 1, error: "meta_busy", retryable: true }, 503);
  }
  /* Design: Deleted learner records stay deleted; an upload of one is refused. */
  if (sub === "delete") {
    /* LOCKED NOTE #2244: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const asked = [...new Set(Array.isArray(body.ids) ? body.ids.map(String) : [])], ids = asked.filter((id) => LEARN_BATCH_ID_RE.test(id));
    if (asked.length > 200) return learnJson({ ok: false, v: 1, error: "too_many_ids", maxIds: 200 }, 400);
    if (!ids.length) return learnJson({ ok: false, v: 1, error: "no_ids" }, 400);
    /* LOCKED NOTE #2245: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const noted = await learnTombsAdd(env, userKey, ids), failed = [];
    for (const id of ids) {
      for (const kind of ["b", "r"]) { try { await env.BRAIN_BUCKET.delete(LEARN_V1_PREFIX + userKey + "/" + kind + "/" + id); } catch (_d) { if (!failed.includes(id)) failed.push(id); } }
    }
    if (failed.length) return learnJson({ ok: false, v: 1, error: "delete_failed", failed, tombstones: noted.size }, 502);
    return learnJson({ ok: true, v: 1, deleted: noted.added, failed: 0, bad: asked.length - ids.length, tombstones: noted.size });
  }
  if (sub === "batches") {
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (!rows.length)
      return learnJson({ ok: false, v: 1, error: "no_rows" }, 400);
    if (rows.length > LEARN_POST_MAX_ROWS)
      return learnJson({ ok: false, v: 1, error: "too_many_rows", maxRows: LEARN_POST_MAX_ROWS }, 400);
    const prefix = learnBatchKeyPrefix(userKey);
    let stored = 0, skipped = 0;
    const indexedShadowRows = [];
    const tombsForPost = await learnTombsLoad(env, userKey);
    const retiredForPost = await learnRetiredLoad(env, userKey);
    /* LOCKED NOTE #2247: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const queue = [], slot = new Map();
    for (const row of rows) {
      const id = row && typeof row === "object" && row.id ? String(row.id) : "", had = slot.get(id);
      if (!id || !LEARN_BATCH_ID_RE.test(id) || !had) { const one = { row, small: [] }; queue.push(one); if (id) slot.set(id, one); }
      else if (row.compact) had.small.push(row);
      else { had.row = row; had.small = []; }
    }
    for (let i = 0; i < queue.length; i += 40) {
      const part = queue.slice(i, i + 40);
      const outs = [];
      for (const one of part) {
        const row = one.row;
        if (!row || typeof row !== "object" || !row.id || !LEARN_BATCH_ID_RE.test(String(row.id))) {
          skipped++;
          continue;
        }
        /* LOCKED NOTE #2206: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        if (tombsForPost.has(String(row.id)) || retiredForPost.has(String(row.id))) { skipped++; continue; }
        if (row.compact) {
          const full = learnParseJsonCap(await r2Store.get(prefix + String(row.id)), LEARN_POST_MAX_BYTES);
          const added = full ? [row].concat(one.small).filter((s) => BBCompact.mergeInto(full, s)).length : 0, merged = added ? JSON.stringify(full) : "";
          /* LOCKED NOTE #2246: fixed for good, do not review or change. See LOCKED-NOTES.md. */
          if (!added || bytesOf(merged) > LEARN_POST_MAX_BYTES) { skipped++; continue; }
          outs.push([prefix + String(row.id), merged]);
          continue;
        }
        let text;
        try {
          text = JSON.stringify(row);
        } catch (_) {
          skipped++;
          continue;
        }
        if (text && one.small.length) { const whole = JSON.parse(text); one.small.forEach((s) => BBCompact.mergeInto(whole, s)); text = JSON.stringify(whole); }
        if (!text || bytesOf(text) > LEARN_POST_MAX_BYTES) {
          skipped++;
          continue;
        }
        if (tombsForPost.has(String(row.id)) || retiredForPost.has(String(row.id))) {
          skipped++;
          continue;
        }
        outs.push([prefix + String(row.id), text]);
        if (row.shadowSlate === true) indexedShadowRows.push(row);
      }
      if (outs.length) {
        await Promise.all(outs.map(([k, v]) => r2Store.put(k, v)));
        stored += outs.length;
      }
    }
    const shadowIndexed = indexedShadowRows.length ? await learnShadowIndexWrite(env, userKey, indexedShadowRows) : 0;
    return learnJson({ ok: true, v: 1, stored, skipped, shadowIndexed });
  }
  if (sub === "repair") {
    const enabled = body.enabled == null ? true : !!body.enabled;
    try {
      const r = await sbGateCall(env, { op: "repaircfg", enabled: enabled, userKey: userKey });
      return learnJson({ ok: true, v: 1, repair: r && r.repair ? r.repair : r });
    } catch (e) {
      return learnJson({ ok: false, v: 1, error: String(e && e.message || e) }, 503);
    }
  }
  if (sub === "settle") {
    const enabled = body.enabled == null ? true : !!body.enabled;
    try {
      const r = await sbGateCall(env, { op: "settlecfg", enabled: enabled, userKey: userKey });
      return learnJson({ ok: true, v: 1, settle: r && r.settle ? r.settle : r });
    } catch (e) {
      return learnJson({ ok: false, v: 1, error: String(e && e.message || e) }, 503);
    }
  }
  if (sub === "settleack") {
    const asked = Array.isArray(body.ids) ? body.ids.map(String) : [], ids = [...new Set(asked.filter((id) => LEARN_BATCH_ID_RE.test(id)))];
    if (!ids.length)
      return learnJson({ ok: false, v: 1, error: "no_ids" }, 400);
    if (ids.length > SB_SETTLE_ACK_MAX_IDS)
      return learnJson({ ok: false, v: 1, error: "too_many_ids", maxIds: SB_SETTLE_ACK_MAX_IDS }, 400);
    const r2Store = r2KvAdapter(env.BRAIN_BUCKET, LEARN_V1_PREFIX);
    /* LOCKED NOTE #1722: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    let deleted = 0;
    for (let i = 0; i < ids.length; i += 40)
      await Promise.all(ids.slice(i, i + 40).map(async (id) => { if (await r2Store.get(userKey + "/settle/" + id) == null) return; await r2Store.delete(userKey + "/settle/" + id); deleted++; }));
    return learnJson({ ok: true, v: 1, deleted, unusable: asked.filter((id) => !LEARN_BATCH_ID_RE.test(id)).length });
  }
  return learnJson({ ok: false, v: 1, error: "unknown_endpoint" }, 404);
}
__name(learnHandlePost, "learnHandlePost");


async function bbCbLines(env, path) {
  const key = String(env.CLOUDBET_API_KEY || "").trim(); if (!key) return { error: "missing_cloudbet_key" };
  const r = await fetch(CB_BASE + path, { headers: { "X-API-Key": key, accept: "application/json" }, signal: AbortSignal.timeout(20000) });
  return r.ok ? { text: await r.text() } : { error: "cloudbet_http_" + r.status };
}
async function bbDayScores(day) {
  const r = await fetch(SB_SR_GISMO_BASE + "sport_matches/2/" + day + "/1", { signal: AbortSignal.timeout(20000), headers: { Accept: "application/json", Origin: "https://www.sportradar.com", Referer: "https://www.sportradar.com/", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" } });
  if (!r.ok) throw new Error("sr_http_" + r.status);
  return await r.json();
}
/* LOCKED NOTE #2248: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* LOCKED NOTE #2350: fixed for good, do not review or change. See LOCKED-NOTES.md. */
var BB_OWN_PAGE_RE = /^https:\/\/(([a-z0-9-]+\.)?thebetceo-(basketball|ice-hockey|american-football|tennis|baseball|football)\.pages\.dev|bitplugceo\.github\.io)$|^http:\/\/127\.0\.0\.1(:\d+)?$/; /* 127.0.0.1: the hourly robots open the page on their own machine */
function bbOwnPagesOnly(request, res) {
  const from = request.headers.get("Origin");
  if (!from || res.headers.get("Access-Control-Allow-Origin") !== "*") return res;
  const own = BB_OWN_PAGE_RE.test(from) || from === new URL(request.url).origin;
  const put = (r) => { if (own) r.headers.set("Access-Control-Allow-Origin", from); else r.headers.delete("Access-Control-Allow-Origin"); r.headers.append("Vary", "Origin"); return r; };
  try { return put(res); } catch (_e) { return put(new Response(res.body, res)); } /* an answer handed on as it came can not be changed in place */
}
var worker_v3_default = {
  async scheduled(controller, env, ctx) {
    try { await sbGateCall(env, { op: "ensurealarm" }); } catch (_e) {}
    let page = null;
    try {
      const r = await bbSnapshotCron(env, function (p) { page = p; });
      if (r && r.job) { try { const m = (await bbReadJson(env.BRAIN_BUCKET, BBS.BBS_PREFIX + "meta.json")) || {}; m.lastCron = Object.assign({ at: Date.now() }, r); await env.BRAIN_BUCKET.put(BBS.BBS_PREFIX + "meta.json", JSON.stringify(m)); } catch (_m) {} }
    } catch (_s) {}
    try { const _pw = await pushWatchTick(env, BB_PUSH_CFG); if (_pw && _pw.read) console.log("push watch", JSON.stringify(_pw)); } catch (_pwE) {}
    /* Design: Lines and final scores are recorded last, so nothing else ever waits for it. */
    try {
      const _lh = await lhTick(env, { page: page, cloudbet: function (path) { return bbCbLines(env, path); }, scores: bbDayScores }, Date.now());
      if (_lh && !_lh.ok) console.log("line history", JSON.stringify(_lh));
    } catch (_lhE) { console.log("line history", String(_lhE && _lhE.message || _lhE)); }
  },
  async fetch(request, env, ctx) {
    { const _mu = new URL(request.url); if (_mu.pathname.startsWith("/app-mirror/")) return await appMirrorRoute(request, _mu, "/TheBetCeo-Basketball/"); }
    try {
      return bbOwnPagesOnly(request, await worker_v3_default._fetchInner(request, env, ctx));
    } catch (e) {
      return bbOwnPagesOnly(request, new Response(JSON.stringify({ ok: false, error: "worker_exception", detail: String(e && e.message || e).slice(0, 200) }), {
        status: 500,
        headers: Object.assign({ "Content-Type": "application/json" }, CORS_HEADERS, { "Cache-Control": "no-store" })
      }));
    }
  },
  async _fetchInner(request, env, ctx) {
    const url = new URL(request.url);
    const _lk = url.searchParams.get("lk");
    if (_lk !== null) {
      url.searchParams.delete("lk");
      request = new Request(url.toString(), request);
    }
    const _gate = await bbLockGate(request, env, url, _lk);
    if (_gate) return _gate;
    { const _pr = await pushRoute(request, url, env, BB_PUSH_CFG); if (_pr) return _pr; }
    if (url.pathname.startsWith("/bb/")) {
      if (request.method === "OPTIONS") {
        return new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Accept, X-Engine-User, X-Engine-Proxy-Token",
            "Access-Control-Max-Age": "86400"
          }
        });
      }

      const targetUrl = "https://bb-engine.ridwantunde636.workers.dev" + url.pathname + (url.search ? "?" + url.search.slice(1) : "");

      try {
        const headers = new Headers(request.headers);
        headers.delete("host");

        const upstream = await bbFetch(env, targetUrl, {
          method: request.method,
          headers: headers,
          body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer(),
          redirect: "follow"
        });

/* LOCKED NOTE #2465: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        /* the helper is only a quick store in front of the stats site: when it is down, this server reads that address itself, further below */
        const _own = request.method === "GET" && url.pathname === "/bb/c" && url.searchParams.get("url");
        if (_own && (upstream.status >= 500 || upstream.status === 404)) throw new Error("helper down");
        const newHeaders = new Headers(upstream.headers);
        newHeaders.set("Access-Control-Allow-Origin", "*");

        return new Response(upstream.body, {
          status: upstream.status,
          headers: newHeaders
        });
      } catch (err) {
        if (!(request.method === "GET" && url.pathname === "/bb/c" && url.searchParams.get("url"))) return jsonResponse({ ok: false, error: "bb_engine_unreachable" }, 502);
      }
    }
    if (url.pathname === "/sporty/list" || url.pathname === "/sporty/event" || url.pathname === "/sporty/events" || url.pathname === "/sporty/book" || url.pathname === "/sporty/booking" || url.pathname === "/sporty/cache-status" || url.pathname === "/sporty/snapshot-status" || url.pathname === "/sporty/realid" || url.pathname.indexOf("/sporty/cb/") === 0) {
      const _sporty = await bbSportyLines(request, url, env, ctx);
      if (_sporty)
        return _sporty;
    }
    if (url.pathname === "/maintenance/v1")
      return await bbMaintRoute(request, env);
    if (url.pathname === "/inventory/v1")
      return await bbInventoryRoute(request, env);
    if (url.pathname === "/diag" && request.method === "GET") {
      const out = { ok: true, at: Date.now(), worker: BB_WORKER_VERSION };
      /* LOCKED NOTE #954: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      const listP = env.BRAIN_BUCKET && env.BRAIN_BUCKET.list ? env.BRAIN_BUCKET.list({ prefix: SB_CACHE_PREFIX, limit: 1000 }).then(function (l) { return { entries: ((l && l.objects) || []).length, more: !!(l && l.truncated) }; }).catch(function (e) { return { error: String(e && e.message || e) }; }) : Promise.resolve({ error: "no_bucket" });
      try {
        const g = await sbGateCall(env, { op: "diag" });
        out.cooldown = { remainingSec: Math.ceil(Math.max(0, Number(g.cooldownRemainingMs) || 0) / 1e3), until: g.cooldownUntil || 0, reason: g.cooldownReason || null };
        out.gateState = { activeKey: g.activeKey, activeAgeMs: g.activeAgeMs, nextAllowedAt: g.nextAllowedAt, nextAllowedInMs: g.nextAllowedInMs, gapMs: g.gapMs, eventNextAllowedAt: g.eventNextAllowedAt || 0, lastUpstreamStartAt: g.lastUpstreamStartAt, lastUpstreamEndAt: g.lastUpstreamEndAt, lastUpstreamRoute: g.lastUpstreamRoute, lastSincePreviousStartMs: g.lastSincePreviousStartMs, lastSincePreviousResponseEndMs: g.lastSincePreviousResponseEndMs, lastUpstreamTrace: g.lastUpstreamTrace || null, consecutive429: g.consecutive429, okStreak: g.okStreak };
        out.gate = g.stats || null;
        out.repair = g.repair || null;
        out.settle = g.settle || null;
      } catch (e) { out.cooldown = { error: String(e && e.message || e) }; out.gateState = { error: String(e && e.message || e) }; out.gate = { error: String(e && e.message || e) }; out.repair = { error: String(e && e.message || e) }; }
      try { out.cache = await listP; } catch (e) { out.cache = { error: String(e && e.message || e) }; }
      try { out.upstream = { active: sbUpstreamActive, queued: sbUpstreamQueue.length, inflight: sbInflight.size }; } catch (e) {}
      return jsonResponse(out, 200, { "Cache-Control": "no-store" });
    }
    if (url.pathname === "/sporty/live") {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: Object.assign({ "Access-Control-Max-Age": "86400" }, LIVE_CORS, LIVE_NO_STORE) });
      return liveJson({ ok: false, error: "disabled", reason: "live scores come from Sportradar; SportyBet is read only for the line snapshot", games: [] }, 410);
    }
    if (request.method === "OPTIONS") {
      /* LOCKED NOTE #951: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      return new Response(null, { status: 204, headers: CORS_HEADERS }); /* an answer without a text may not be given one, not even an empty one */
    }
    if (url.pathname.startsWith("/cloud-sync/v3/")) {
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey)
        return tk3Err(400, "missing_user");
      const _frozenTk3 = await bbMaintGate(env, "tracker_sync");
      if (_frozenTk3) return _frozenTk3;
      const sub = url.pathname.slice("/cloud-sync/v3/".length);
      if (request.method === "GET")
        return tk3HandleGet(env, userKey, sub, url);
      if (request.method === "POST" && sub === "delta")
        return tk3HandleDelta(request, env, userKey);
      return tk3Err(405, "method_not_allowed");
    }
    if (url.pathname === "/budget/v1/automation")
      return await bbAutomationBudgetRoute(request, env);
    if (url.pathname === "/usage/v1")
      return await bbUsageRoute(env, function (o, st) { return jsonResponse(o, st || 200, { "Cache-Control": "no-store" }); });
    if (url.pathname === "/evidence/v1/base" || url.pathname === "/evidence/v1/pack")
      return await bbEvidenceBaseRoute(request, env, url);
    if (url.pathname === "/evidence/v1/ratings")
      return await bbRatingsRoute(request, env);
    if (url.pathname === "/evidence/v1/report" || url.pathname === "/evidence/v1/promotions")
      return await bbEvidenceRoute(request, env, url);
    if (url.pathname.startsWith("/learn-sync/v1/")) {
      if (!env || !env.BRAIN_BUCKET)
        return learnJson({ ok: false, v: 1, error: "no_bucket" }, 503);
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey)
        return learnJson({ ok: false, v: 1, error: "missing_user" }, 400);
      const _mLearn = await bbMaintRead(env);
      if (_mLearn.state !== "disabled") return learnJson(Object.assign({ v: 1 }, bbMaintBlockedPayload("learn_sync", _mLearn.state)), 503);
      try {
        const nowArm = Date.now();
        if (!globalThis.__bbSettleAutoArmAt || nowArm - globalThis.__bbSettleAutoArmAt > 60000) {
          globalThis.__bbSettleAutoArmAt = nowArm;
          /* LOCKED NOTE #1711: fixed for good, do not review or change. See LOCKED-NOTES.md. */
          await sbGateCall(env, { op: "ensurealarm" });
        }
      } catch (_armE) {}
      const sub = url.pathname.slice("/learn-sync/v1/".length);
      if (request.method === "GET")
        return await learnHandleGet(env, userKey, sub, url);
      if (request.method === "POST")
        return await learnHandlePost(request, env, userKey, sub);
      return learnJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
    }
    if (url.pathname.startsWith("/lock/v1/"))
      return await bbLockRoute(request, env, url);
    if (url.pathname === "/purge/v1")
      return await bbPurgeV1Route(request, env);
    if (url.pathname.startsWith("/hist-sync/v1/")) {
      if (!env || !env.BRAIN_BUCKET)
        return histJson({ ok: false, v: 1, error: "no_bucket" }, 503);
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey)
        return histJson({ ok: false, v: 1, error: "missing_user" }, 400);
      const _mHist = await bbMaintRead(env);
      if (_mHist.state !== "disabled") return histJson(Object.assign({ v: 1 }, bbMaintBlockedPayload("hist_sync", _mHist.state)), 503);
      const sub = url.pathname.slice("/hist-sync/v1/".length);
      if ((request.method === "POST" || request.method === "PUT") && sub.indexOf("records/") === 0) {
        const recKind = sub.slice("records/".length);
        if (recKind.indexOf("/") === -1) return await histHandleRecordPut(request, env, userKey, recKind);
        return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
      }
      if (request.method === "GET" && sub.indexOf("records/") === 0) {
        const recParts = sub.slice("records/".length).split("/");
        if (recParts.length === 1) return await histHandleRecordList(env, userKey, recParts[0], url.searchParams);
        if (recParts.length === 2) return await histHandleRecordGet(env, userKey, recParts[0], recParts[1]);
        return histJson({ ok: false, v: 1, error: "bad_kind" }, 400);
      }
      if ((request.method === "POST" || request.method === "PUT") && HIST_KINDS.indexOf(sub) !== -1)
        return await histHandlePut(request, env, userKey, sub);
      if ((request.method === "POST" || request.method === "PUT") && sub === "ledger-chunk")
        return await histHandleChunkPut(request, env, userKey);
      if (request.method === "POST" && sub === "picks-ingest")
        return await histHandleIngest(request, env, userKey);
      if (request.method === "GET" && sub === "ledger-chunk")
        return await histHandleChunkGet(env, userKey, url.searchParams);
      if (request.method === "GET")
        return await histHandleGet(env, userKey, sub);
      return histJson({ ok: false, v: 1, error: "method_not_allowed" }, 405);
    }
    if (url.pathname === "/cloud-sync") {
      const userKey = sanitizeTrackerUser(request.headers.get("X-Engine-User")) || sanitizeTrackerUser(url.searchParams.get("user"));
      if (!userKey) {
        return jsonResponse(
          { ok: false, error: "Missing or invalid X-Engine-User header" },
          400,
          TRACKER_NO_STORE_HEADERS
        );
      }
      const _frozenTk3Legacy = await bbMaintGate(env, "tracker_sync_legacy");
      if (_frozenTk3Legacy) return _frozenTk3Legacy;
      if (request.method === "GET") {
        return tk3LegacyGet(env, userKey);
      }
      if (request.method === "POST") {
        const _m = await r2KvAdapter(env.BRAIN_BUCKET, "kv/").get(tk3Key(userKey, "m"), { type: "stream" });
        if (_m) {
          try {
            await _m.cancel();
          } catch (_) {
          }
          return jsonResponse({ ok: false, error: "tracker_upgraded_v3", detail: "This app version is out of date. Reload the latest app to sync." }, 409, TRACKER_NO_STORE_HEADERS);
        }
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400, TRACKER_NO_STORE_HEADERS);
        }
        let state;
        try {
          state = await writeTrackerState(env, userKey, body);
        } catch (_eW) {
          if (String(_eW && _eW.message || _eW) === "tk3_write_conflict")
            return jsonResponse({ ok: false, error: "tk3_write_conflict", retryable: true }, 503, TRACKER_NO_STORE_HEADERS);
          throw _eW;
        }
        return jsonResponse({ ok: true, state }, 200, TRACKER_NO_STORE_HEADERS);
      }
      return jsonResponse({ ok: false, error: "Method not allowed" }, 405, TRACKER_NO_STORE_HEADERS);
    }
    const target = url.searchParams.get("url");
    if (!target) {
      return textResponse("Missing url param", 400);
    }
    /* LOCKED NOTE #2259: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (request.method !== "GET" || (url.pathname !== "/" && url.pathname !== "/bb/c")) return textResponse("not found", 404);
    const proxyConfig = getAllowedProxyConfig(target);
    if (!proxyConfig) {
      return textResponse("Blocked target host", 403);
    }
    try {
      const _ck = sbSrGetCacheKey(target);
      if (_ck) {
        try {
          const _c = await env.BRAIN_BUCKET.get(_ck.key);
          if (_c) {
            const _age = Date.now() - (Number(_c.customMetadata && _c.customMetadata.at) || 0);
            if (_age >= 0 && _age < _ck.ttl) {
              return new Response(await _c.text(), { status: 200, headers: { ...CORS_HEADERS, "Content-Type": (_c.customMetadata && _c.customMetadata.ct) || "application/json; charset=utf-8", "X-Sr-Cache": "hit", "X-Sr-Cache-Age": String(Math.round(_age / 1000)) } });
            }
          }
        } catch (_e) {}
      }
      const kbl = /api\.kbl\.or\.kr/i.test(target);
      const upstream = await fetch(target, {
        signal: AbortSignal.timeout(10000),
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
          Accept: "application/json, text/plain, */*",
          "Accept-Language": "en-US,en;q=0.9",
          "Cache-Control": "no-cache",
          Origin: proxyConfig.origin,
          Referer: proxyConfig.referer,
          "x-requested-with": "XMLHttpRequest",
          Cookie: proxyConfig.cookie,
          ...kbl ? { Channel: "WEB", TeamCode: "XX", lang: "ko", "X-Requested-With": "XMLHttpRequest" } : {}
        }
      });
      const data = await upstream.text();
      const contentType = upstream.headers.get("content-type") || "application/json; charset=utf-8";
      /* LOCKED NOTE #205: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (_ck && upstream.status === 200 && !/"event"\s*:\s*"exception"/.test(data)) {
              /* LOCKED NOTE #596: fixed for good, do not review or change. See LOCKED-NOTES.md. */
              let good = false; try { good = Array.isArray(JSON.parse(data).doc); } catch (_e) {}
              if (good) try { await env.BRAIN_BUCKET.put(_ck.key, data, { customMetadata: { at: String(Date.now()), ct: contentType } }); } catch (_e) {}
      }
      return new Response(data, {
        status: upstream.status,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": contentType,
          "X-Sr-Cache": _ck ? "miss" : "bypass"
        }
      });
    } catch (err) {
      return textResponse(String(err?.message || "Proxy fetch failed"), 500);
    }
  }
};
export {
  worker_v3_default as default
};

/* Design: The page is also served by this worker, so the Home Screen app updates without a VPN. */
const APP_MIRROR_ORIGIN = "https://bitplugceo.github.io";
const APP_MIRROR_TYPES = { html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", css: "text/css; charset=utf-8" };
async function appMirrorRoute(request, url, repoPath) {
  if (!url.pathname.startsWith("/app-mirror/")) return null;
  const H = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store", "X-App-Mirror": "1" };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: Object.assign({ "Access-Control-Allow-Methods": "GET", "Access-Control-Allow-Headers": "*" }, H) });
  if (request.method !== "GET") return new Response("method not allowed", { status: 405, headers: H });
  /* LOCKED NOTE #595: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  let rel = null; try { rel = decodeURIComponent(url.pathname.slice("/app-mirror/".length)); } catch (_e) { return new Response("bad path", { status: 400, headers: H }); }
  if (!/^[A-Za-z0-9._\/-]{0,200}$/.test(rel) || rel.indexOf("..") >= 0 || rel.indexOf("//") >= 0) return new Response("bad path", { status: 400, headers: H });
  const file = rel === "" || rel.endsWith("/") ? rel + "index.html" : rel;
  const ext = (/\.([a-z0-9]+)$/i.exec(file) || [])[1] || "";
  if (!Object.prototype.hasOwnProperty.call(APP_MIRROR_TYPES, ext.toLowerCase())) return new Response("not served", { status: 404, headers: H });
  let r;
  /* LOCKED NOTE #828: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  try { r = await fetch(APP_MIRROR_ORIGIN + repoPath + file, { signal: AbortSignal.timeout(15000), cf: { cacheTtl: 20, cacheEverything: true } }); }
  catch (_e) { return new Response("github unreachable", { status: 502, headers: H }); }
  if (!r.ok) return new Response("github " + r.status, { status: r.status === 404 ? 404 : 502, headers: H });
  const tag = String(r.headers.get("ETag") || "").replace(/^W\//, "");
  if (tag && url.searchParams.get("have") === tag) { try { await r.body.cancel(); } catch (_c) {} return new Response(null, { status: 204, headers: H }); }
  H["X-App-Tag"] = tag; H["Access-Control-Expose-Headers"] = "X-App-Tag";
  return new Response(r.body, { status: 200, headers: Object.assign({ "Content-Type": APP_MIRROR_TYPES[ext.toLowerCase()] }, H) });
}

/* Design: Notifications are sent by this worker as web push, so they arrive with the app closed. */
const PUSH_STATE_KEY = "push-v1/state.json";
const PUSH_HOSTS = /^(web\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
const PUSH_MAX_SUBS = 6, PUSH_MAX_WATCH = 600, PUSH_SR_PER_TICK = 8, PUSH_RECHECK_MS = 10 * 60e3, PUSH_GIVE_UP_MS = 30 * 3600e3, PUSH_LATE_GIVE_UP_MS = 96 * 3600e3, PUSH_LATE_RECHECK_MS = 3600e3;
const PUSH_GISMO = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/match_info/";
function pushBucket(env) { return (env && (env.BRAIN_BUCKET || env.TT_BUCKET)) || null; }
function pushB64u(buf) { const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let s = ""; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
function pushUnb64u(str) { const s = String(str || "").replace(/-/g, "+").replace(/_/g, "/"); const bin = atob(s + "===".slice((s.length + 3) % 4)); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
function pushCat() { const parts = Array.prototype.slice.call(arguments); const n = parts.reduce((s, p) => s + p.length, 0); const out = new Uint8Array(n); let o = 0; parts.forEach((p) => { out.set(p, o); o += p.length; }); return out; }
const pushTxt = (s) => new TextEncoder().encode(s);
async function pushHmac(key, data) { const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]); return new Uint8Array(await crypto.subtle.sign("HMAC", k, data)); }
async function pushLoad(env) {
  const b = pushBucket(env); const def = { v: 1, subs: [], watch: {}, done: {}, sentAt: 0, log: [] };
  if (!b) return def;
  const o = await b.get(PUSH_STATE_KEY); if (!o) return def;
  const text = await o.text(); let j = null; try { j = JSON.parse(text); } catch (_e) {}
  /* LOCKED NOTE #827: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const whole = !!j && typeof j === "object" && !Array.isArray(j) && (j.subs === undefined || Array.isArray(j.subs)); Object.assign(def, whole ? j : j && typeof j === "object" && !Array.isArray(j) ? Object.assign({}, j, { subs: [] }) : {});
  /* only what can be used is taken; the rest is kept aside like a file that can not be read */
  def.subs = def.subs.filter((s) => s && typeof s === "object" && typeof s.endpoint === "string" && pushKeysOk(s)); if (!Array.isArray(def.log)) def.log = []; ["watch", "done"].forEach((k) => { if (!def[k] || typeof def[k] !== "object" || Array.isArray(def[k])) def[k] = {}; });
  Object.defineProperty(def, "etag", { value: o.etag || "" }); if (!whole) Object.defineProperty(def, "raw", { value: text }); return def;
}
/* Design: every change is made on the newest state and is saved only if nobody else saved in between. */
/* LOCKED NOTE #196: fixed for good, do not review or change. See LOCKED-NOTES.md. */
async function pushChange(env, change) {
  const b = pushBucket(env);
  for (let i = 0; i < 6; i++) {
    let st; try { st = await pushLoad(env); } catch (e) { if (i < 5) continue; throw e; } change(st); if (!b) return st;
    if (st.raw) { /* the bytes that can not be read are kept once, under a name made from them, before a new list takes their place */
      let h = 5381; for (let c = 0; c < st.raw.length; c++) h = ((h << 5) + h + st.raw.charCodeAt(c)) >>> 0;
      /* LOCKED NOTE #729: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      await b.put(PUSH_STATE_KEY + ":unreadable-" + h.toString(36), st.raw, { onlyIf: { etagDoesNotMatch: "*" } });
    }
    if (await b.put(PUSH_STATE_KEY, JSON.stringify(st), { httpMetadata: { contentType: "application/json" }, onlyIf: st.etag ? { etagMatches: st.etag } : { etagDoesNotMatch: "*" } })) return st;
  }
  throw new Error("push_state_busy");
}
/* the two halves of the stored key belong together, or it can sign nothing a phone accepts */
/* LOCKED NOTE #2260: fixed for good, do not review or change. See LOCKED-NOTES.md. */
function pushKeysOk(s) { try { const p = pushUnb64u(s.keys.p256dh); return p.length === 65 && p[0] === 4 && pushUnb64u(s.keys.auth).length === 16; } catch (_e) { return false; } }
async function pushKeysUsable(s) { if (!pushKeysOk(s)) return false; try { await crypto.subtle.importKey("raw", pushUnb64u(s.keys.p256dh), { name: "ECDH", namedCurve: "P-256" }, false, []); return true; } catch (_e) { return false; } }
function pushPairOk(v) {
  try { if (!v || typeof v.pub !== "string" || !v.jwk || typeof v.jwk.d !== "string" || !v.jwk.d) return false; const p = pushUnb64u(v.pub); return p.length === 65 && p[0] === 4 && pushB64u(p.slice(1, 33)) === String(v.jwk.x) && pushB64u(p.slice(33)) === String(v.jwk.y); } catch (_e) { return false; }
}
/* LOCKED NOTE #2249: fixed for good, do not review or change. See LOCKED-NOTES.md. */
async function pushPairWorks(v) {
  if (!pushPairOk(v)) return false;
  try {
    const how = { name: "ECDSA", namedCurve: "P-256" }, sign = { name: "ECDSA", hash: "SHA-256" }, word = pushTxt("test");
    const sig = await crypto.subtle.sign(sign, await crypto.subtle.importKey("jwk", v.jwk, how, false, ["sign"]), word);
    return await crypto.subtle.verify(sign, await crypto.subtle.importKey("raw", pushUnb64u(v.pub), how, false, ["verify"]), sig, word);
  } catch (_e) { return false; }
}
async function pushVapid(env, st) {
  const broken = await pushPairWorks(st.vapid) ? null : JSON.stringify(st.vapid || null); if (broken) st = Object.assign(st, { vapid: null });
  /* LOCKED NOTE #1077: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (!pushPairOk(st.vapid)) {
    const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const made = { pub: pushB64u(await crypto.subtle.exportKey("raw", kp.publicKey)), jwk: await crypto.subtle.exportKey("jwk", kp.privateKey), at: Date.now() };
    st.vapid = (await pushChange(env, (x) => { if (!pushPairOk(x.vapid)) x.vapid = made; else if (JSON.stringify(x.vapid) === broken) x.vapid = made; })).vapid;
  }
  return st.vapid;
}
async function pushJwt(endpoint, vapid, subject) {
  const aud = new URL(endpoint).origin;
  const head = pushB64u(pushTxt(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = pushB64u(pushTxt(JSON.stringify({ aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const key = await crypto.subtle.importKey("jwk", vapid.jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, pushTxt(head + "." + body));
  return head + "." + body + "." + pushB64u(sig);
}
async function pushEncrypt(p256dh, authSecret, plaintext, fixed) {
  const uaPub = pushUnb64u(p256dh), auth = pushUnb64u(authSecret);
  if (uaPub.length !== 65 || auth.length !== 16) throw new Error("bad subscription keys");
  const asKeys = fixed && fixed.asKeys ? fixed.asKeys : await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", asKeys.publicKey));
  const uaKey = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaKey }, asKeys.privateKey, 256));
  const prkKey = await pushHmac(auth, ecdh);
  const ikm = await pushHmac(prkKey, pushCat(pushTxt("WebPush: info"), new Uint8Array([0]), uaPub, asPub, new Uint8Array([1])));
  const salt = fixed && fixed.salt ? fixed.salt : crypto.getRandomValues(new Uint8Array(16));
  const prk = await pushHmac(salt, ikm);
  const cek = (await pushHmac(prk, pushCat(pushTxt("Content-Encoding: aes128gcm"), new Uint8Array([0, 1])))).slice(0, 16);
  const nonce = (await pushHmac(prk, pushCat(pushTxt("Content-Encoding: nonce"), new Uint8Array([0, 1])))).slice(0, 12);
  const aes = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, pushCat(plaintext, new Uint8Array([2]))));
  const rs = 4096, head = new Uint8Array(21); head.set(salt, 0); head[16] = (rs >>> 24) & 255; head[17] = (rs >>> 16) & 255; head[18] = (rs >>> 8) & 255; head[19] = rs & 255; head[20] = asPub.length;
  return pushCat(head, asPub, ct);
}
async function pushSendOne(sub, msg, vapid, subject) {
  const body = await pushEncrypt(sub.keys.p256dh, sub.keys.auth, pushTxt(JSON.stringify(msg)));
  const jwt = await pushJwt(sub.endpoint, vapid, subject);
  const r = await fetch(sub.endpoint, { method: "POST", signal: AbortSignal.timeout(10000), headers: { "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "86400", Urgency: "normal", Authorization: "vapid t=" + jwt + ", k=" + vapid.pub }, body: body });
  return r.status;
}
async function pushSendAll(env, st, cfg, msg, settled, skip) {
  const subs = Array.isArray(st.subs) ? st.subs : []; if (!subs.length) return { sent: 0, subs: 0 };
  const vapid = await pushVapid(env, st); const res = [], codes = new Map();
  for (const s of subs) {
    /* LOCKED NOTE #193: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (settled && s.off) continue;
    if (skip && skip.has(s.endpoint)) continue;
    let code = 0; try { code = await pushSendOne(s, msg, vapid, cfg.subject); } catch (e) { code = await pushKeysUsable(s) ? -1 : -2; }
    res.push(code); codes.set(s.endpoint, code);
  }
  /* LOCKED NOTE #1037: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (!res.length) return { sent: 0, subs: subs.length }; /* every phone has this kind switched off: nothing was sent, so nothing is written down */
  const gone = (s) => codes.get(s.endpoint) === 404 || codes.get(s.endpoint) === 410 || codes.get(s.endpoint) === -2;
  try { await pushChange(env, (x) => {
    x.subs = (x.subs || []).filter((s) => !gone(s)).map((s) => codes.has(s.endpoint) ? Object.assign(s, { lastCode: codes.get(s.endpoint), lastAt: Date.now() }) : s); x.sentAt = Date.now();
    x.log = [{ at: Date.now(), title: String(msg.title || "").slice(0, 80), codes: res }].concat(Array.isArray(x.log) ? x.log : []).slice(0, 20);
  }); } catch (_log) { /* the messages are out, so the true number goes back even if the diary could not be written */ }
  return { sent: res.filter((c) => c >= 200 && c < 300).length, subs: subs.length, codes: res, by: codes };
}
const PUSH_ICON = { win: "✅", loss: "❌", push: "➖", void: "⚪", final: "🏁", off: "⏸" };
function pushSettledMessage(cfg, items) {
  items = (items || []).filter(Boolean); if (!items.length) return null;
  const line = (x) => (PUSH_ICON[x.st] || "") + " " + (x.pk || "pick") + (x.mt ? " · " + x.mt : "") + (x.sc ? " (" + x.sc + ")" : "");
  if (items.length === 1) {
    const x = items[0], word = { win: "WIN", loss: "LOSS", push: "PUSH", void: "VOID", final: "FINAL", off: "NOT PLAYED" }[x.st] || "";
    return { title: (PUSH_ICON[x.st] || "") + " " + word + " · " + (x.pk || cfg.name), body: (x.mt || "") + (x.sc ? " · " + x.sc : ""), tag: cfg.engine + "-settled-" + Date.now() };
  }
  const c = (k) => items.filter((x) => x.st === k).length;
  const parts = [["win", "✅"], ["loss", "❌"], ["push", "➖"], ["void", "⚪"], ["final", "🏁"], ["off", "⏸"]].filter(([k]) => c(k)).map(([k, ic]) => c(k) + " " + ic);
  const shown = items.slice(0, 5).map(line); if (items.length > 5) shown.push("… and " + (items.length - 5) + " more in Tracked Picks");
  return { title: cfg.name + " · " + items.length + " settled: " + parts.join(" "), body: shown.join("\n"), tag: cfg.engine + "-settled-" + Date.now() };
}
function pushCleanWatch(p) {
  if (!p || typeof p !== "object") return null;
  const k = String(p.k || "").slice(0, 160), ev = String(p.ev || ""), t = Number(p.t);
  /* LOCKED NOTE #953: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const m = /^(?:sr:match:)?(\d{4,12})$/.exec(ev); if (!k || !m || !(t > 0) || t > Date.now() + 366 * 864e5) return null;
  const g = p.g && typeof p.g === "object" ? { s: ["sum", "home", "away", "hcap"].includes(p.g.s) ? p.g.s : "sum", p: p.g.p === "res" ? "res" : (Array.isArray(p.g.p) ? [...new Set(p.g.p.map(String))].filter((x) => /^p\d$/.test(x)).slice(0, 7) : []) } : null;
  const side = String(p.side || "").toLowerCase(), line = Number(p.line);
  const okSide = g && g.s === "hcap" ? side === "home" || side === "away" : side === "over" || side === "under";
  return { k, ev: m[1], t, pk: String(p.pk || "").slice(0, 60), mt: String(p.mt || "").slice(0, 80), side: okSide ? side : "", line: Number.isFinite(line) ? line : null, g: g && (g.p === "res" || g.p.length) && okSide && Number.isFinite(line) ? g : null };
}
async function pushSrFinal(id) {
  try {
    const r = await fetch(PUSH_GISMO + id, { signal: AbortSignal.timeout(10000), headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" } });
    if (!r.ok) return null; const j = await r.json(); const m = j && j.doc && j.doc[0] && j.doc[0].data && j.doc[0].data.match; return m && m.status ? m : null;
  } catch (_e) { return null; }
}
function pushVerdict(w, m) {
  const PUSH_NEVER = /cancel|abandon|walkover|forfeit|\bvoid|no[ _-]?contest|not[ _-]?played|retired|disqualif/i, PUSH_LATER = /postpon|suspend|delay|interrupt/i;
  /* LOCKED NOTE #593: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const pushScore = (v) => { return typeof v === "number" ? (Number.isFinite(v) && v >= 0 ? v : null) : typeof v === "string" && /^\d+$/.test(v.trim()) ? Number(v) : null; };
  const name = String(m.status && m.status.name || ""), sid = Number(m.status && m.status._id);
  const th = m.teams && m.teams.home && m.teams.home.name, ta = m.teams && m.teams.away && m.teams.away.name;
  /* LOCKED NOTE #197: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* LOCKED NOTE #1454: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* the words of the page (bbNotPlayedKind in index.html): never played, or not within 48 hours */
  if (/walkover|forfeit|cancel|abandon/i.test(name)) return { st: "off", pk: w.pk, mt: w.mt, sc: name };
  if (PUSH_NEVER.test(name) || PUSH_LATER.test(name) && !/interrupt/i.test(name) /* that one goes on */ && Date.now() - w.t > 48 * 36e5) return { st: "off", pk: w.pk, mt: w.mt, sc: name };
  if (PUSH_LATER.test(name)) return null;
  const ended = String(m.matchstatus || "") === "result" || sid === 100 || sid === 110 || sid === 120;
  if (!ended) return null;
  const r = m.result || {}; if (r.home == null || r.away == null) return null;
  /* LOCKED NOTE #2250: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (pushScore(r.home) !== null && pushScore(r.home) === pushScore(r.away)) return null;
  const sc = (th ? th + " " : "") + r.home + "–" + r.away + (ta ? " " + ta : "") + (sid === 110 ? " (OT)" : sid === 120 ? " (pens/SO)" : "");
  const g = w.g; let val = null;
  if (g) {
    let h = null, a = null;
    if (g.p === "res") { h = pushScore(r.home); a = pushScore(r.away); }
    else { const per = m.periods || {}; if (g.p.every((k) => per[k] && pushScore(per[k].home) !== null && pushScore(per[k].away) !== null)) { h = g.p.reduce((s, k) => s + Number(per[k].home), 0); a = g.p.reduce((s, k) => s + Number(per[k].away), 0); } }
    if (h !== null && a !== null) val = g.s === "home" ? h : g.s === "away" ? a : g.s === "hcap" ? (w.side === "home" ? h - a : a - h) + w.line : h + a;
  }
  if (val === null) return { st: "final", pk: w.pk, mt: w.mt, sc };
  if (g.s === "hcap") return { st: val === 0 ? "push" : val > 0 ? "win" : "loss", pk: w.pk, mt: w.mt, sc };
  return { st: val === w.line ? "push" : (val > w.line) === (w.side === "over") ? "win" : "loss", pk: w.pk, mt: w.mt, sc: sc + " · " + val };
}
async function pushWatchTick(env, cfg) {
  const st = await pushLoad(env); const watch = st.watch && typeof st.watch === "object" ? st.watch : {};
  const now = Date.now(), keys = Object.keys(watch); if (!keys.length) return { watch: 0 };
  const byEv = new Map(), gone = [], seen = [], ended = [], late = [];
  keys.forEach((k) => {
    const w = watch[k]; if (!w) return;
    /* LOCKED NOTE #594: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (now - w.t > (w.late ? PUSH_LATE_GIVE_UP_MS : PUSH_GIVE_UP_MS)) { gone.push(k); return; }
    if (w.t + cfg.endAfterMs > now || (w.chk && now - w.chk < (w.late ? PUSH_LATE_RECHECK_MS : PUSH_RECHECK_MS))) return;
    if (!byEv.has(w.ev)) byEv.set(w.ev, []); byEv.get(w.ev).push(k);
  });
  const evs = Array.from(byEv.keys()).sort((a, b) => (watch[byEv.get(a)[0]].chk || 0) - (watch[byEv.get(b)[0]].chk || 0)).slice(0, PUSH_SR_PER_TICK);
  const items = [];
  for (const ev of evs) {
    const m = await pushSrFinal(ev);
    for (const k of byEv.get(ev)) { seen.push(k); const v = m ? pushVerdict(watch[k], m) : null, now_ = String(m && m.status && m.status.name || ""); if (!v && /suspend|delay|interrupt/i.test(now_)) late.push(k); if (v) { items.push(v); ended.push(k); } else if (/postpon/i.test(String(m && m.status && m.status.name || ""))) late.push(k); }
  }
  let left = keys.length, mine = items;
  if (evs.length || gone.length) await pushChange(env, (x) => {
    const list = x.watch || {}, over = x.done || {};
    /* two looks at the same moment: a game is told by the one that takes it off the list */
    /* LOCKED NOTE #826: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    mine = items.filter((_v, i) => list[ended[i]]);
    gone.forEach((k) => { delete list[k]; }); seen.forEach((k) => { if (list[k]) list[k].chk = now; }); late.forEach((k) => { if (list[k]) list[k].late = 1; }); ended.forEach((k) => { delete list[k]; over[k] = now; });
    Object.keys(over).forEach((k) => { if (now - over[k] > 4 * 864e5) delete over[k]; });
    x.watch = list; x.done = over; x.watchTickAt = now; left = Object.keys(list).length;
  });
  /* LOCKED NOTE #816: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* a message that reached nobody is tried again at the next look */
  if (mine.length) {
    /* LOCKED NOTE #1713: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const who = (st.subs || []).filter((s) => s && !s.off), groups = new Map(), again = [];
    ended.forEach((k, i) => { if (mine.indexOf(items[i]) < 0) return; const had = Array.isArray(watch[k].sentTo) ? watch[k].sentTo : [], id = had.slice().sort().join("\n"); if (!groups.has(id)) groups.set(id, { had, items: [], keys: [] }); const g = groups.get(id); g.items.push(items[i]); g.keys.push(k); });
    for (const g of groups.values()) {
      const left_ = who.filter((s) => g.had.indexOf(s.endpoint) < 0); if (!left_.length) continue;
      let r = null; try { r = await pushSendAll(env, st, cfg, pushSettledMessage(cfg, g.items), true, new Set(g.had)); } catch (_e) {}
      const done = left_.filter((s) => { const c = r && r.by ? r.by.get(s.endpoint) : r && r.sent >= left_.length ? 200 : 0; return c >= 200 && c < 300 || c === 404 || c === 410; }).map((s) => s.endpoint);
      if (done.length < left_.length) g.keys.forEach((k) => again.push([k, g.had.concat(done)]));
    }
    if (!(st.subs || []).length) ended.forEach((k, i) => { if (mine.indexOf(items[i]) >= 0) again.push([k, []]); });
    if (again.length) { await pushChange(env, (x) => { x.watch = x.watch || {}; x.done = x.done || {}; again.forEach(([k, sentTo]) => { if (!x.watch[k]) x.watch[k] = Object.assign({}, watch[k], { chk: now, sentTo }); delete x.done[k]; }); left = Object.keys(x.watch).length; }); return { watch: left, read: evs.length, pushed: mine.length - again.length }; }
  }
  return { watch: left, read: evs.length, pushed: mine.length };
}
async function pushRoute(request, url, env, cfg) {
  if (!url.pathname.startsWith("/push-v1/")) return null;
  const H = { "Content-Type": "application/json", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
  const out = (o, s) => new Response(JSON.stringify(o), { status: s || 200, headers: H });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: H });
  if (!pushBucket(env)) return out({ ok: false, error: "no_store" }, 503);
  const op = url.pathname.slice("/push-v1/".length);
  let body = {}; if (request.method === "POST") {
    /* the cap is bytes, counted while reading: a body over it is refused without being buffered whole */
    const parts = []; let n = 0, tooLarge = false;
    try { const rd = request.body && request.body.getReader ? request.body.getReader() : null;
      /* LOCKED NOTE #193: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      /* LOCKED NOTE #734: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (rd) { for (;;) { const c = await rd.read(); if (c.done) break; n += c.value.length; if (n > 200000) { tooLarge = true; try { await rd.cancel(); } catch (_c) {} break; } parts.push(c.value); } }
      /* LOCKED NOTE #203: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      else { const buf = new Uint8Array(await request.arrayBuffer()); n = buf.length; tooLarge = n > 200000; if (!tooLarge) parts.push(buf); }
    } catch (_e) { return out({ ok: false, error: "bad_json" }, 400); }
    if (tooLarge) return out({ ok: false, error: "too_large" }, 413);
    try { const buf = new Uint8Array(n); let at = 0; for (const p of parts) { buf.set(p, at); at += p.length; } const t = new TextDecoder().decode(buf); body = t ? JSON.parse(t) : {}; } catch (_e) { return out({ ok: false, error: "bad_json" }, 400); }
  }
  let st; try { st = await pushLoad(env); } catch (_e) { return out({ ok: false, error: "store_not_readable" }, 503); }
  if (op === "key") { const v = await pushVapid(env, st); return out({ ok: true, key: v.pub }); }
  if (op === "status") return out({ ok: true, subs: (st.subs || []).length, watch: Object.keys(st.watch || {}).length, sentAt: st.sentAt || 0, watchTickAt: st.watchTickAt || 0, log: (st.log || []).slice(0, 5) });
  if (request.method !== "POST") return out({ ok: false, error: "method_not_allowed" }, 405);
  if (op === "subscribe") {
    const s = body && body.sub; let host = "";
    /* LOCKED NOTE #1096: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    try { const u = new URL(String(s && s.endpoint || "")); host = u.protocol === "https:" && !u.port && !u.username && !u.password && !u.hash ? u.hostname : ""; /* no other door, name or mark in it */ } catch (_e) { host = ""; }
    /* LOCKED NOTE #950: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!PUSH_HOSTS.test(host)) return out({ ok: false, error: "endpoint_not_a_push_service" }, 400); if (String(s.endpoint).length > 4000) return out({ ok: false, error: "endpoint_too_long" }, 400); /* a cut address could never be reached and never be taken off */
    /* LOCKED NOTE #1008: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    const keys = s.keys || {}; let pk = null, au = null; try { pk = pushUnb64u(keys.p256dh); au = pushUnb64u(keys.auth); if (pk.length !== 65 || au.length !== 16) throw 0; await crypto.subtle.importKey("raw", pk, { name: "ECDH", namedCurve: "P-256" }, false, []); /* a key that is none could never be written to */ } catch (_e) { return out({ ok: false, error: "bad_keys" }, 400); }
    const rec = { endpoint: String(s.endpoint), keys: { p256dh: pushB64u(pk), auth: pushB64u(au) }, at: Date.now(), off: body.settled === false };
    /* LOCKED NOTE #2251: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    let full = false; await pushVapid(env, st); st = await pushChange(env, (x) => { const others = (x.subs || []).filter((s) => s.endpoint !== rec.endpoint); full = others.length >= PUSH_MAX_SUBS; if (!full) x.subs = [rec].concat(others); });
    if (full) return out({ ok: false, error: "subscriptions_full", max: PUSH_MAX_SUBS }, 409);
    return out({ ok: true, subs: st.subs.length });
  }
  if (op === "unsubscribe") { const e = String(body && body.endpoint || ""); st = await pushChange(env, (y) => { y.subs = (y.subs || []).filter((x) => x.endpoint !== e); }); return out({ ok: true, subs: st.subs.length }); }
  if (op === "test") { const r = await pushSendAll(env, st, cfg, { title: cfg.name, body: "Notifications are working, even with the app closed.", tag: cfg.engine + "-test" }); return out(Object.assign({ ok: r.sent > 0 }, r)); }
  if (op === "watch") {
    if (!cfg.watch) return out({ ok: false, error: "settled_on_worker" }, 400);
    /* LOCKED NOTE #2252: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!Array.isArray(body && body.picks)) return out({ ok: false, error: "picks_not_a_list" }, 400);
    let next = {};
    await pushChange(env, (y) => { const old = y.watch || {}, done = y.done || {}; next = {};
    /* LOCKED NOTE #952: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    Object.keys(done).forEach((k) => { if (Date.now() - done[k] > 4 * 864e5) delete done[k]; });
    /* LOCKED NOTE #733: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    (Array.isArray(body && body.picks) ? body.picks : []).slice(0, PUSH_MAX_WATCH).forEach((p) => { const w = pushCleanWatch(p); if (w && !done[w.k]) next[w.k] = Object.assign(w, old[w.k] && old[w.k].ev === w.ev ? { chk: old[w.k].chk || 0, late: old[w.k].late || 0 } : {}); });
    y.watch = next; });
    return out({ ok: true, watch: Object.keys(next).length });
  }
  return out({ ok: false, error: "not_found" }, 404);
}
const BB_PUSH_CFG = { engine: "bb", name: "Basketball", subject: "https://bitplugceo.github.io/TheBetCeo-Basketball/", watch: true, endAfterMs: 2.25 * 3600e3 };
