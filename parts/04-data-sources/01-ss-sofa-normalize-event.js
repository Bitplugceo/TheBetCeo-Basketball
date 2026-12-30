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
function stashSeriesDates(side, marketKey, dates, metric) {
if (!Array.isArray(dates) || !dates.length) return;
const _k = typeof _seriesDateCacheKey === "function" ? _seriesDateCacheKey(side, marketKey, metric || "scored") : side + "_" + marketKey + "_" + (metric || "scored");
window.__seriesDateCache[_k] = dates;
}
function _seriesDateCacheKey(side, marketKey, metric) {
let league = "", team = "", eventId = "";
try {
const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
league = String(fm && fm.league || typeof AppState !== "undefined" && AppState.context && AppState.context.data && AppState.context.data.league || "");
eventId = String(fm && (fm.eventId || fm.id) || "");
team = String(side || "");
if (fm) team = String(side === "B" ? fm.teamBId || fm.awayId || "B" : fm.teamAId || fm.homeId || "A");
} catch (_e) {}
return [ league, team, eventId, marketKey, metric || "scored" ].join("|");
}
function getStashedSeriesDates(side, marketKey, metric) {
const _k = _seriesDateCacheKey(side, marketKey, metric);
return window.__seriesDateCache[_k] || null;
}
function ssSofaEventBody(input) {
let ev = input && typeof input === "object" ? input : null;
for (let i = 0; i < 5 && ev; i++) {
let next = null;
if (ev.event && typeof ev.event === "object") next = ev.event; else if (ev.data && ev.data.event && typeof ev.data.event === "object") next = ev.data.event; else if (ev.result && ev.result.event && typeof ev.result.event === "object") next = ev.result.event;
if (!next || next === ev) break;
ev = next;
}
return ev || {};
}
function ssSofaNormalizeTeam(input) {
if (!input || typeof input !== "object") return input || null;
return Object.assign({}, input, {
id: input.id ?? input.teamId ?? input.teamID ?? input.team_id ?? null,
name: input.name ?? input.teamName ?? input.team_name ?? input.full_name ?? input.shortName ?? input.short_name ?? "",
shortName: input.shortName ?? input.short_name ?? input.abbreviation ?? input.abbr ?? "",
slug: input.slug ?? input.teamSlug ?? input.team_slug ?? ""
});
}
function ssSofaNormalizeScore(input) {
if (input == null) return null;
if (typeof input !== "object") {
const n = Number(input);
return Number.isFinite(n) ? {
current: n,
display: n
} : null;
}
const out = Object.assign({}, input);
const aliases = {
current: [ "current", "score", "points", "total", "value" ],
display: [ "display", "displayScore", "display_score" ],
normaltime: [ "normaltime", "normalTime", "normal_time", "regulation", "regulation_score" ],
overtime: [ "overtime", "overTime", "over_time", "ot" ],
period1: [ "period1", "period_1", "period_1_score", "q1", "quarter1", "quarter_1", "firstHalfPeriod1" ],
period2: [ "period2", "period_2", "period_2_score", "q2", "quarter2", "quarter_2", "firstHalfPeriod2" ],
period3: [ "period3", "period_3", "period_3_score", "q3", "quarter3", "quarter_3" ],
period4: [ "period4", "period_4", "period_4_score", "q4", "quarter4", "quarter_4" ]
};
Object.keys(aliases).forEach(key => {
if (out[key] != null) return;
const found = aliases[key].find(name => input[name] != null);
if (found) out[key] = input[found];
});
return out;
}
function ssSofaNormalizeEvent(input) {
const raw = ssSofaEventBody(input);
if (!raw || typeof raw !== "object") return {};
const asObj = (v, k) => v && typeof v === "object" ? v : { [k]: String(v || "") };
const tournamentRaw = asObj(raw.tournament || raw.tournamentData || raw.tournament_data || {}, "name");
const uniqueRaw = tournamentRaw.uniqueTournament || tournamentRaw.unique_tournament || tournamentRaw.uniqueTournamentData || tournamentRaw.unique_tournament_data || raw.uniqueTournament || raw.unique_tournament || {};
const uniqueId = uniqueRaw.id ?? uniqueRaw.uniqueTournamentId ?? uniqueRaw.unique_tournament_id ?? tournamentRaw.uniqueTournamentId ?? tournamentRaw.unique_tournament_id ?? raw.unique_tournament_id ?? null;
const tournamentId = tournamentRaw.id ?? tournamentRaw.tournamentId ?? tournamentRaw.tournament_id ?? raw.tournament_id ?? null;
const uniqueName = uniqueRaw.name ?? uniqueRaw.uniqueTournamentName ?? uniqueRaw.unique_tournament_name ?? tournamentRaw.uniqueTournamentName ?? tournamentRaw.unique_tournament_name ?? "";
const tournamentName = tournamentRaw.name ?? tournamentRaw.tournamentName ?? tournamentRaw.tournament_name ?? "";
const uniqueSlug = uniqueRaw.slug ?? uniqueRaw.unique_tournament_slug ?? "";
const tournamentSlug = tournamentRaw.slug ?? tournamentRaw.tournament_slug ?? "";
const uniqueTournament = uniqueId != null ? Object.assign({}, uniqueRaw, {
id: uniqueId,
name: uniqueName || tournamentName,
slug: uniqueSlug
}) : Object.keys(uniqueRaw).length ? uniqueRaw : undefined;
const categoryRaw = tournamentRaw.category ?? raw.category ?? null;
const category = typeof categoryRaw === "string" ? {
name: categoryRaw
} : categoryRaw;
const sportRaw = raw.sport || raw.sports || category && category.sport || null;
const statusIn = raw.status || raw.eventStatus || raw.event_status || {};
const statusRaw = asObj(typeof statusIn === "string" && /^(ended|final|finished|complete|completed)$/i.test(statusIn.trim()) ? "finished" : statusIn, "type");
let statusType = statusRaw.type ?? statusRaw.status ?? raw.status_type ?? raw.statusType ?? "";
if (!statusType && (Number(statusRaw.code ?? raw.status_code) === 100 || /^(ended|final|finished|complete|completed)$/i.test(String(statusRaw.description || statusRaw.name || "")))) statusType = "finished";
const homeRaw = raw.homeTeam || raw.home_team || raw.home || raw.team_home || null;
const awayRaw = raw.awayTeam || raw.away_team || raw.away || raw.team_away || null;
const homeScoreRaw = raw.homeScore ?? raw.home_score ?? raw.homeResult ?? raw.home_result ?? null;
const awayScoreRaw = raw.awayScore ?? raw.away_score ?? raw.awayResult ?? raw.away_result ?? null;
let startTimestamp = raw.startTimestamp ?? raw.start_timestamp ?? raw.timestamp ?? raw.eventTimestamp ?? raw.event_timestamp ?? null;
if (startTimestamp == null) {
const timeText = raw.startTime ?? raw.start_time ?? raw.date ?? raw.startDate ?? raw.start_date ?? "";
const ms = Date.parse(String(timeText));
if (Number.isFinite(ms)) startTimestamp = Math.floor(ms / 1e3);
}
const normalized = Object.assign({}, raw, {
id: raw.id ?? raw.eventId ?? raw.event_id ?? raw.gameId ?? raw.game_id ?? null,
startTimestamp: Number(startTimestamp) > 1e11 ? Math.floor(Number(startTimestamp) / 1e3) : Number(startTimestamp) || 0,
status: Object.assign({}, statusRaw, {
type: String(statusType || "").trim()
}),
homeTeam: ssSofaNormalizeTeam(homeRaw),
awayTeam: ssSofaNormalizeTeam(awayRaw),
homeScore: ssSofaNormalizeScore(homeScoreRaw),
awayScore: ssSofaNormalizeScore(awayScoreRaw),
tournament: Object.assign({}, tournamentRaw, {
id: tournamentId,
name: tournamentName || uniqueName,
slug: tournamentSlug,
category: category,
uniqueTournament: uniqueTournament
}),
season: raw.season || raw.seasonInfo || raw.season_info || null
});
if (sportRaw && !normalized.sport) normalized.sport = sportRaw;
return normalized;
}
function ssSofaFirstId(values) {
for (const value of values || []) {
if (value == null || typeof value === "object") continue;
const text = String(value).trim();
if (text && ![ "null", "undefined", "nan" ].includes(text.toLowerCase())) return text;
}
return "";
}
function ssSofaCompetitionInfo(input) {
const ev = ssSofaNormalizeEvent(input);
const tournament = ev.tournament && typeof ev.tournament === "object" ? ev.tournament : {};
const competition = ev.competition && typeof ev.competition === "object" ? ev.competition : {};
const unique = tournament.uniqueTournament || tournament.unique_tournament || tournament.uniqueTournamentData || tournament.unique_tournament_data || ev.uniqueTournament || ev.unique_tournament || competition.uniqueTournament || competition.unique_tournament || {};
const uniqueId = ssSofaFirstId([ unique.id, unique.uniqueTournamentId, unique.unique_tournament_id, tournament.uniqueTournamentId, tournament.uniqueTournamentID, tournament.unique_tournament_id, ev.uniqueTournamentId, ev.uniqueTournamentID, ev.unique_tournament_id, competition.uniqueTournamentId, competition.unique_tournament_id, competition.uniqueTournament && competition.uniqueTournament.id, competition.unique_tournament && competition.unique_tournament.id ]);
const tournamentId = ssSofaFirstId([ tournament.id, tournament.tournamentId, tournament.tournamentID, tournament.tournament_id, ev.tournamentId, ev.tournamentID, ev.tournament_id, competition.tournamentId, competition.tournament_id, competition.id ]);
const id = uniqueId || tournamentId;
const name = String(unique.name || unique.uniqueTournamentName || unique.unique_tournament_name || tournament.uniqueTournamentName || tournament.unique_tournament_name || tournament.name || tournament.tournamentName || tournament.tournament_name || competition.name || competition.competitionName || competition.competition_name || ev.competitionName || ev.competition_name || "").trim();
const slug = String(unique.slug || unique.uniqueTournamentSlug || unique.unique_tournament_slug || tournament.slug || tournament.tournamentSlug || tournament.tournament_slug || "").trim();
return id ? {
id: id,
level: uniqueId ? "unique_tournament" : "tournament",
name: name,
slug: slug,
verifiedField: uniqueId ? "parent_unique_tournament_id" : "event_tournament_id"
} : {
id: "",
level: "missing",
name: name,
slug: slug,
verifiedField: "missing"
};
}
