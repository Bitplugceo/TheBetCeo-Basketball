/* PART of index.html. */
function bbPaceAuditAcceptStoredPolicy(stored, expected) {
const refused = {
ok: false,
reason: "The saved pace limits are not the ones of this competition and season."
};
if (!stored || stored.tier !== "self_derived_structural" || stored.selfDerived !== true || stored.validated !== false) return refused;
const fresh = bbPaceAuditResolveConsistencyPolicy(expected || {});
if (!fresh.ok) return fresh;
const same = Number(stored.maxRelativeDisagreement) === fresh.maxRelativeDisagreement && Number(stored.minimumPacePer48) === fresh.minimumPacePer48 && Number(stored.maximumPacePer48) === fresh.maximumPacePer48 && String(stored.competitionId || "") === fresh.competitionId && String(stored.seasonId || "") === String(fresh.seasonId || "") && String(stored.periodKey || "") === String(fresh.periodKey || "") && String(stored.formula || "") === fresh.formula && Number(stored.coefficient) === fresh.coefficient;
return same ? fresh : refused;
}
function bbPaceAuditCompetitionIdentity(rowOrRoot, league) {
const row = rowOrRoot || {};
const audit = row.paceAudit && typeof row.paceAudit === "object" ? row.paceAudit : {};
const explicit = String(row.competitionId || row.competitionID || row.competition_id || row.paceCompetitionId || audit.competitionId || audit.paceCompetitionId || "").trim();
if (explicit) return explicit;
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || row.league || row.competition || "") : String(league || row.league || row.competition || "").toLowerCase().trim();
const kblCategory = String(row.seasonCategory || row.sc || audit.seasonCategory || audit.sc || "").toUpperCase();
const kblSource = String(row.feedScopeProvider || audit.feedScopeProvider || "");
const kblKey = String(row.feedScopeKey || audit.feedScopeKey || "");
const kblEventId = String(row.eventId || row.id || row.identifier || audit.eventId || "").trim();
const actualKblId = String(row.competitionId || row.competitionID || row.competition_id || audit.competitionId || "").trim();
if (lk === "korea_kbl" && !actualKblId && kblEventId && (row.feedScopeVerified === true || audit.feedScopeVerified === true) && kblSource === "kbl-official-domestic-regular" && kblKey === "kbl:domestic-regular" && [ "R", "P", "PO", "PS" ].includes(kblCategory) && String(row.provider || audit.provider || "").toLowerCase() === "kbl") return "kbl:domestic-regular";
if (typeof bbH2HVerifyIncrowdEuroFeedScope === "function") {
const scope = bbH2HVerifyIncrowdEuroFeedScope(row, lk || league || row.league || row.competition || "");
if (scope && scope.verified === true && scope.key) return "feed:" + String(scope.key);
}
if (lk !== "euroleague" && lk !== "eurocup") return "";
const source = String(row.feedScopeProvider || row.__bbSourceProvider || audit.feedScopeProvider || "");
const key = String(row.feedScopeKey || audit.feedScopeKey || "");
const code = String(row.feedCompetitionCode || row.__bbFeedCompetitionCode || audit.feedCompetitionCode || "").toUpperCase();
const season = String(row.feedSeasonCode || row.__bbSeasonCode || audit.feedSeasonCode || "").toUpperCase();
const expectedCode = typeof getIncrowdEuroCompetition === "function" ? String((getIncrowdEuroCompetition(lk) || {}).competition || "").toUpperCase() : "";
if (expectedCode && code === expectedCode && (row.feedScopeVerified === true || audit.feedScopeVerified === true) && key === "incrowd-euro:" + code && source === "incrowd-euro:" + code && new RegExp("^" + code + "\\d{4}$").test(season)) return "feed:" + key;
return "";
}
function bbPaceAuditCanonicalEventKey(row) {
row = row || {};
const audit = row.paceAudit || row;
const eventId = String(row.eventId || audit.eventId || "");
return eventId ? String(audit.provider || row.provider || "unknown") + "::" + eventId : "";
}
