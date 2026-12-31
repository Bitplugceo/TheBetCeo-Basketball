/* PART of index.html. */
function bbP3ResolveTeamId(root, side) {
root = root || {};
const sideData = root[side] || {};
const candidates = [];
try {
if (typeof selectedTeamIds !== "undefined" && selectedTeamIds) candidates.push(selectedTeamIds[side]);
} catch (_e) {}
candidates.push(sideData.teamId, sideData.selectedTeamId, sideData.team && sideData.team.id);
const valid = value => value != null && String(value).trim() && ![ "0", "null", "undefined", "nan" ].includes(String(value).trim().toLowerCase());
const rows = [];
const overall = sideData.overall || {};
[ overall.overallGameRows5, overall.overallGameRows, sideData.overallGameRows5, sideData.overallGameRows ].forEach(a => {
if (Array.isArray(a)) rows.push(...a);
});
const observed = new Set(rows.map(r => String(r && r.teamId || "").trim()).filter(Boolean));
if (observed.size) {
const matching = Array.from(new Set(candidates.filter(valid).map(v => String(v).trim()).filter(v => observed.has(v))));
return matching.length === 1 ? matching[0] : "";
}
for (const value of candidates) if (valid(value)) return String(value).trim();
return "";
}
function bbP3SameEventTime(a, b) {
const ams = bbParseEventTimeMs(a), bms = bbParseEventTimeMs(b);
return Number.isFinite(ams) && Number.isFinite(bms) && Math.abs(ams - bms) <= 1e3;
}
function bbP3RowsForSeries(ctx, marketKey) {
if (!ctx) return [];
const mk = String(marketKey || "ft").toLowerCase();
const rowsKey = mk === "h1" ? "h1GameRows5" : mk === "h2" ? "h2GameRows5" : /^q[1-4]$/.test(mk) ? mk + "GameRows5" : "overallGameRows5";
const direct = Array.isArray(ctx[rowsKey]) ? ctx[rowsKey] : [];
const activeLeague = ctx && (ctx.league || ctx.leagueKey) || (typeof AppState !== "undefined" ? AppState.context?.data?.league || AppState.context?.data?.leagueKey : "") || (typeof bbLast5LeagueKey === "function" ? bbLast5LeagueKey() : "");
const hasIdentity = rows => Array.isArray(rows) && rows.length > 0 && rows.every(r => r && String(r.eventId || r.id || "").trim() && r.date && !!String(r.competitionId || (typeof bbPaceAuditCompetitionIdentity === "function" ? bbPaceAuditCompetitionIdentity(r, activeLeague) : "") || "").trim() && String(r.teamId || "").trim() && String(r.opponentId || "").trim() && r.completed === true);
const inQ = "opp" + mk.toUpperCase(), told = r => mk === "h1" ? bbStrictFinite(r.h1) && bbStrictFinite(r.oh1) : mk === "h2" ? bbStrictFinite(r.h2) && bbStrictFinite(r.oh2) : /^q[1-4]$/.test(mk) ? bbStrictFinite(r[mk]) && bbStrictFinite(r[inQ]) : true;
const newestFive = rows => rows.filter(r => r && Number.isFinite(bbParseEventTimeMs(r.date)) && told(r)).sort((a, b) => bbParseEventTimeMs(b.date) - bbParseEventTimeMs(a.date)).slice(0, 20);
if (hasIdentity(direct)) return newestFive(direct);
const base = Array.isArray(ctx.overallGameRows5) ? ctx.overallGameRows5 : Array.isArray(ctx.overallGameRows) ? ctx.overallGameRows : [];
let selected = base;
if (mk === "h1") selected = base.filter(r => bbStrictFinite(r && r.h1) && bbStrictFinite(r && r.oh1)); else if (mk === "h2") selected = base.filter(r => bbStrictFinite(r && r.h2) && bbStrictFinite(r && r.oh2)); else if (/^q[1-4]$/.test(mk)) {
const q = mk, oq = "opp" + mk.toUpperCase();
selected = base.filter(r => bbStrictFinite(r && r[q]) && bbStrictFinite(r && r[oq]));
} else if (direct.length) selected = direct;
return newestFive(selected);
}
function bbP3SelectValidatedHistory(values, dates, tags, root, limit, marketKey = "ft", expectedTeamId = "", expectedCompetitionId = "") {
const rawCount = Array.isArray(values) ? values.length : 0;
const requestedLimit = Math.min(Math.max(1, Number(limit) || 5), 5);
const dropped = {};
const reject = (reason, n = 1) => {
dropped[reason] = (dropped[reason] || 0) + n;
};
const failed = (reason, detail = {}) => {
const out = [];
out.__bbP3Meta = {
status: "REJECTED",
reason: reason,
cutoffMs: NaN,
competitionId: String(expectedCompetitionId || ""),
requestedLimit: requestedLimit,
rawCount: rawCount,
fetchedCount: rawCount,
alignedRecordCount: 0,
validCandidateCount: 0,
uniqueValidatedCount: 0,
selectedCount: 0,
consumedCount: null,
consumptionStatus: "NOT_MEASURED_BY_HISTORY_SELECTOR",
identicalDuplicates: 0,
duplicateConflicts: 0,
dropped: Object.assign({}, dropped),
policy: "strict cutoff + exact competition + completed event + aligned identity/date + provider-qualified identity",
...detail
};
return out;
};
if (!Array.isArray(values) || !values.length || !Array.isArray(dates) || dates.length !== values.length || !Array.isArray(tags) || tags.length !== values.length) {
reject("missing_or_misaligned_parallel_arrays", rawCount || 1);
return failed("missing_or_misaligned_parallel_arrays", {
dateCount: Array.isArray(dates) ? dates.length : 0,
tagCount: Array.isArray(tags) ? tags.length : 0
});
}
const cutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, root) : NaN;
const competitionId = String(expectedCompetitionId || bbP3ResolveCompetitionId(root)).trim();
