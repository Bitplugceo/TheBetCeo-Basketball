/* PART of index.html. */
window.__BETCEO_ENGINE_BOOT_SEEN = true;
window.__BETCEO_SESSION_ID = function() {
try {
if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
return "sess_" + crypto.randomUUID();
}
} catch (_eUuid) {}
return "sess_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9);
}();
window.__BB_SOFT_FAIL_COUNT = 0;
function reportSoftFailure(scope, err) {
try {
window.__BB_SOFT_FAIL_COUNT = (window.__BB_SOFT_FAIL_COUNT || 0) + 1;
var msg = err && err.message ? err.message : String(err || "unknown");
console.warn("[BB SoftFailure]", scope || "unknown", msg, err);
var badge = document.getElementById("bbSoftFailBadge");
if (!badge && document.body) {
badge = document.createElement("div");
badge.id = "bbSoftFailBadge";
badge.title = "Engine soft failures (click to dismiss)";
badge.style.cssText = "position:fixed;bottom:8px;right:8px;z-index:99999;background:#7a1f1f;color:#fff;font:11px sans-serif;padding:4px 8px;border-radius:4px;cursor:pointer;opacity:.85;";
badge.addEventListener("click", function() {
badge.style.display = "none";
});
document.body.appendChild(badge);
}
if (badge) {
badge.textContent = String(window.__BB_SOFT_FAIL_COUNT) + (window.__BB_SOFT_FAIL_COUNT === 1 ? " engine warning" : " engine warnings");
badge.style.display = "block";
}
} catch (_rsf) {}
}
window.reportSoftFailure = reportSoftFailure;
var g_bbSideUnresolvedReported = new Set;
function bbClearSideUnresolved(pick) {
try {
if (pick && typeof pick === "object" && pick.settlementSideUnresolved) delete pick.settlementSideUnresolved;
} catch (_cu) {}
}
function markSettlementSideUnresolved(pick, market, reason, fixtureMeta) {
try {
const code = "SETTLEMENT_SIDE_UNRESOLVED_" + String(reason || "TEAM_A_IDENTITY");
try {
if (pick && typeof pick === "object") {
pick.settlementSideUnresolved = {
code: code,
market: String(market || ""),
at: (new Date).toISOString(),
attempts: (pick.settlementSideUnresolved && pick.settlementSideUnresolved.attempts || 0) + 1,
eventId: String(pick.eventId || ""),
provider: String(pick.provider || ""),
teamAName: String(pick.teamAName || pick.homeTeam || ""),
teamBName: String(pick.teamBName || pick.awayTeam || ""),
feedHomeTeam: String(fixtureMeta && fixtureMeta.home || ""),
feedAwayTeam: String(fixtureMeta && fixtureMeta.away || "")
};
}
} catch (_pd) {}
const idPart = String(pick && (pick.signature || pick.pickId || pick.eventId) || "");
if (!idPart) return;
const key = idPart + "|" + String(market || "") + "|" + code;
if (g_bbSideUnresolvedReported.has(key)) return;
g_bbSideUnresolvedReported.add(key);
if (g_bbSideUnresolvedReported.size > 200) g_bbSideUnresolvedReported.delete(g_bbSideUnresolvedReported.values().next().value);
if (typeof reportSoftFailure === "function") {
reportSoftFailure("settlement-side-unresolved", {
message: "eventId=" + String(pick && pick.eventId || "") + " market=" + String(market || "") + " reason=" + String(reason || "TEAM_A_IDENTITY") + " teamAName=" + String(pick && pick.teamAName || "") + " homeTeam=" + String(pick && pick.homeTeam || "") + " awayTeam=" + String(pick && pick.awayTeam || "")
});
}
} catch (_su) {}
}
function bbReportSideUnresolved(pick, market) {
markSettlementSideUnresolved(pick, market, "TEAM_A_IDENTITY");
}
function clampNumber(val, min, max) {
if (typeof val !== "number") return Number.NaN;
if (val == null || typeof val === "boolean" || Array.isArray(val)) return Number.NaN;
const n = Number(val);
let lo = Number(min);
let hi = Number(max);
if (!Number.isFinite(n) || !Number.isFinite(lo) || !Number.isFinite(hi)) return Number.NaN;
if (lo > hi) {
const tmp = lo;
lo = hi;
hi = tmp;
}
return Math.max(lo, Math.min(hi, n));
}
function bbInjMult(inj) {
/* Design: where the server knows who is missing (engineAbsences), only the measured worth counts and not the old share beside it. */
/* The old share was set by hand and never measured; it could take a tenth of a team's points for one player. So it takes nothing off any more: only the measured worth of the server counts. */
return 1;
}
const APP_BUILD_VERSION = "v27.4_operation_godfather_stage10_comma_series_parser_20261129";
window.__BB_INTEGRITY_BUILD__ = "v27.3_operation_godfather_stage3_regulation_store_20261129";
const STANDALONE_BUILD_MARKER = "bb_engine_standalone_build";
const WORKER_URL = bbWorkerBase() + "/";
window.__seriesDateCache = window.__seriesDateCache || {};
