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
const selectedTeamId = String(expectedTeamId || "").trim();
if (!Number.isFinite(cutoff)) {
reject("prediction_cutoff_unavailable", rawCount);
return failed("prediction_cutoff_unavailable");
}
if (!competitionId) {
reject("competition_identity_unavailable", rawCount);
return failed("competition_identity_unavailable", {
cutoffMs: cutoff
});
}
if (!selectedTeamId) {
reject("selected_team_identity_unavailable", rawCount);
return failed("selected_team_identity_unavailable", {
cutoffMs: cutoff,
competitionId: competitionId
});
}
const hasProviderOrCanonical = tags.every(t => String(t && t.provider || "").trim() || String(t && (t.canonicalEventKey || t.eventKey) || "").trim());
if (!hasProviderOrCanonical) {
reject("provider_or_canonical_identity_missing", rawCount);
return failed("provider_or_canonical_identity_missing", {
cutoffMs: cutoff,
competitionId: competitionId
});
}
const providerSet = new Set(tags.map(t => String(t && t.provider || "").trim().toLowerCase() || "canonical-event-key"));
if (providerSet.size > 1 && tags.some(t => !String(t && t.canonicalEventKey || t && t.eventKey || "").trim())) {
reject("mixed_providers_without_canonical_event_identity", rawCount);
return failed("mixed_providers_without_canonical_event_identity", {
cutoffMs: cutoff,
competitionId: competitionId
});
}
let currentEventId = "";
try {
const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
currentEventId = String(fm && (fm.eventId || fm.id) || "");
} catch (_e) {}
const byId = new Map, conflicts = new Set;
let alignedRecordCount = 0, validCandidateCount = 0, identicalDuplicates = 0;
const isPeriodMarket = /^(h1|h2|q[1-4])$/i.test(String(marketKey || "ft"));
for (let i = 0; i < values.length; i++) {
const v = values[i], d = dates[i], t = tags[i];
if (!bbStrictFinite(v) || Number(v) < 0 || Number(v) > 300 || Number(v) === 0 && !isPeriodMarket) {
reject("invalid_or_out_of_domain_statistic");
continue;
}
if (!t || t.completed !== true) {
reject("incomplete_or_unsettled_event");
continue;
}
const ms = bbParseEventTimeMs(d), tagMs = bbParseEventTimeMs(t.date);
if (!Number.isFinite(ms) || !Number.isFinite(tagMs)) {
reject("invalid_event_timestamp");
continue;
}
if (ms >= cutoff || tagMs >= cutoff) {
reject("event_at_or_after_prediction_cutoff");
continue;
}
if (!bbP3SameEventTime(d, t.date)) {
reject("score_date_tag_timestamp_mismatch");
continue;
}
alignedRecordCount++;
const id = String(t.eventId || "").trim(), provider = String(t.provider || "unknown").trim().toLowerCase(), canonical = String(t.canonicalEventKey || "").trim(), dedupeKey = canonical || (provider || "unknown") + "|" + id, comp = String(t.competitionId || t.paceCompetitionId || "").trim();
if (!id) {
reject("missing_event_identity");
continue;
}
if (id === currentEventId) {
reject("target_fixture_identity_excluded");
continue;
}
if (comp !== competitionId) {
reject("wrong_competition_identity");
continue;
}
const teamId = String(t.teamId || "").trim(), opponentId = String(t.opponentId || "").trim();
if (!teamId || !opponentId || teamId === opponentId) {
reject("invalid_team_or_opponent_identity");
continue;
}
if (teamId !== selectedTeamId) {
reject("wrong_selected_team_identity");
continue;
}
validCandidateCount++;
const sig = [ String(ms), comp, String(v), teamId, opponentId, canonical ? "canonical" : provider ].join("|");
if (!byId.has(dedupeKey)) byId.set(dedupeKey, {
id: id,
dedupeKey: dedupeKey,
signature: sig,
value: Number(v),
date: d,
ms: ms,
tag: t,
index: i
}); else if (byId.get(dedupeKey).signature !== sig) conflicts.add(dedupeKey); else identicalDuplicates++;
}
const conflictCount = conflicts.size;
if (conflictCount) reject("conflicting_duplicate_event_quarantined", conflictCount);
const uniqueValidatedCount = Array.from(byId.values()).filter(r => !conflicts.has(r.dedupeKey)).length;
const selected = Array.from(byId.values()).filter(r => !conflicts.has(r.dedupeKey)).sort((a, b) => b.ms - a.ms || a.index - b.index).slice(0, requestedLimit);
const out = selected.map(r => r.value);
out.__bbDates = selected.map(r => r.date);
out.__bbCompetitionTags = selected.map(r => r.tag);
out.__bbEventIds = selected.map(r => r.id);
out.__bbEventKeys = selected.map(r => r.dedupeKey);
out.__bbP3Eligible = true;
out.__bbP3Meta = {
status: "VALIDATED",
cutoffMs: cutoff,
competitionId: competitionId,
requestedLimit: requestedLimit,
rawCount: rawCount,
fetchedCount: rawCount,
alignedRecordCount: alignedRecordCount,
validCandidateCount: validCandidateCount,
uniqueValidatedCount: uniqueValidatedCount,
selectedCount: selected.length,
consumedCount: null,
consumptionStatus: "NOT_MEASURED_BY_HISTORY_SELECTOR",
identicalDuplicates: identicalDuplicates,
duplicateConflicts: Array.from(conflicts),
duplicateConflictCount: conflictCount,
dropped: Object.assign({}, dropped),
policy: "strict cutoff + exact competition + completed event + aligned identity/date + provider-qualified identity"
};
return out;
}
function bbP3HistoryProvenance(side, root, marketKey) {
try {
return isFetchedAuthoritative(side, root, marketKey) ? "VERIFIED_EVENT_LEDGER" : "USER_ASSERTED_UNVERIFIED";
} catch (_provError) {
return "USER_ASSERTED_UNVERIFIED";
}
}
