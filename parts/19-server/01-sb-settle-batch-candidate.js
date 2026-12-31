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
