/* PART of index.html. */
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
