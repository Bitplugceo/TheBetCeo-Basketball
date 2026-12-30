/* PART of index.html. */
function applyTunerProposal(league, proposalOverride = null, proposalStorageKey = null) {
var _frzG18 = window.BB_ENGINE_OVERHAUL_FREEZE;
if (!((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})())) {
if (_frzG18 && _frzG18.blocked) _frzG18.blocked("TUNER", "applyTunerProposal " + league);
if (typeof engineDebug === "function") {
engineDebug("Overhaul freeze: applyTunerProposal blocked for " + league);
}
return {
ok: false,
reason: "Overhaul freeze active: tuner proposal application is blocked"
};
}
const scopeKey = getTunerScopeKey(league);
const rawProposal = proposalOverride || getStoredTunerProposalRaw(league);
if (!rawProposal) return {
ok: false,
reason: "No proposal stored"
};
if (rawProposal.applied) {
return {
ok: true,
alreadyApplied: true,
proposalId: rawProposal.proposalId || null
};
}
const proposal = markTunerProposalFreshness(rawProposal, proposalStorageKey);
if (!proposal) return {
ok: false,
reason: "Invalid proposal"
};
if (proposal.proposalStatus === "STALE") {
engineDebug("Tuner proposal apply blocked: proposal is STALE", {
league: scopeKey,
marketKey: proposal.marketKey,
proposalId: proposal.proposalId,
sampleCount: proposal.sampleCount,
requiredSample: proposal.requiredSample,
reason: proposal.staleReason
});
return {
ok: false,
reason: proposal.staleReason || "Proposal is stale"
};
}
if (!Array.isArray(proposal.promotions) || !proposal.promotions.length) {
return {
ok: false,
reason: "Proposal contains no promotions"
};
}
const forMarket = String(proposal.marketKey || "multi").trim().toLowerCase();
if (forMarket !== "multi" && ![ "ft", "team_a", "team_b", "h1", "h2", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q1_team_a", "q1_team_b", "q2", "q3", "q4" ].includes(forMarket)) return { ok: false, reason: "Unknown market: " + forMarket };
const scopeLeague = proposal.league || null;
const validated = [];
for (const p of proposal.promotions) {
const key = String(p?.key || "");
const validation = validateTunableParamValue(key, p?.val);
if (!validation.ok) {
engineDebug("Tuner proposal validation failed", {
league: scopeKey,
proposalId: proposal.proposalId,
key: key,
value: p?.val,
reason: validation.reason
});
return {
ok: false,
reason: validation.reason
};
}
const entry = TUNABLE_PARAM_REGISTRY[key];
if (scopeLeague && entry.scope !== "global") {
return {
ok: false,
reason: key + " cannot be applied as a league override"
};
}
validated.push({
key: key,
value: validation.value,
oldValue: getTunableParam(key, scopeLeague, proposal.marketKey || "ft"),
oldVerifiedAt: bbLeagueOverrideStamp(key, scopeLeague, proposal.marketKey)
});
}
const registrySnapshot = {};
Object.keys(TUNABLE_PARAM_REGISTRY).forEach(key => {
const e = TUNABLE_PARAM_REGISTRY[key];
registrySnapshot[key] = {
value: Array.isArray(e.value) ? e.value.slice() : e.value,
lastVerifiedAt: e.lastVerifiedAt || null,
marketOverrides: e.marketOverrides ? JSON.stringify(e.marketOverrides) : null
};
});
const leagueSnapshot = JSON.parse(JSON.stringify(g_tunableParamLeagueOverrides || {}));
const _histKey = TUNER_APPLY_HISTORY_KEY;
const _metaSnapshot = {
hist: null,
histHad: false
};
try {
_metaSnapshot.hist = localStorage.getItem(_histKey);
_metaSnapshot.histHad = _metaSnapshot.hist != null;
} catch (_msE) {}
const appliedAt = (new Date).toISOString();
const appliedRecord = {
proposalId: proposal.proposalId || null,
proposalVersion: proposal.proposalVersion || TUNER_PROPOSAL_VERSION,
scope: scopeLeague ? "league" : "global",
league: scopeLeague,
marketKey: proposal.marketKey || "multi",
sampleCount: Number(proposal.sampleCount) || 0,
requiredSample: Number(proposal.requiredSample) || TUNER_REQUIRED_SAMPLE,
appliedAt: appliedAt,
parameters: validated.map(p => ({
key: p.key,
previousValue: Array.isArray(p.oldValue) ? p.oldValue.slice() : p.oldValue,
newValue: Array.isArray(p.value) ? p.value.slice() : p.value
})),
reason: proposal.reason || "",
provenance: proposal.provenance || "",
candidateConfigHash: proposal.candidateConfigHash || null,
baseConfigVersion: proposal.baseConfigVersion || null
};
const rollback = () => {
Object.keys(TUNABLE_PARAM_REGISTRY).forEach(key => {
const snap = registrySnapshot[key];
TUNABLE_PARAM_REGISTRY[key].value = Array.isArray(snap.value) ? snap.value.slice() : snap.value;
TUNABLE_PARAM_REGISTRY[key].lastVerifiedAt = snap.lastVerifiedAt;
if (snap.marketOverrides) TUNABLE_PARAM_REGISTRY[key].marketOverrides = JSON.parse(snap.marketOverrides); else delete TUNABLE_PARAM_REGISTRY[key].marketOverrides;
});
g_tunableParamLeagueOverrides = JSON.parse(JSON.stringify(leagueSnapshot));
let _rbOk = true;
try {
if (!saveTunableParamRegistryOverrides() || !saveTunableParamLeagueOverrides()) _rbOk = false;
} catch (_e) {
_rbOk = false;
}
try {
if (_metaSnapshot.histHad) localStorage.setItem(_histKey, _metaSnapshot.hist); else localStorage.removeItem(_histKey);
} catch (_mrE) {
_rbOk = false;
engineDebug("Tuner rollback metadata restore failed", {
error: _mrE?.message || String(_mrE)
});
}
return _rbOk;
};
try {
validated.forEach(p => {
if (scopeLeague) {
if (!g_tunableParamLeagueOverrides[scopeLeague]) {
g_tunableParamLeagueOverrides[scopeLeague] = {};
}
const _propMk = String(proposal.marketKey || "multi").toLowerCase();
if (_propMk && _propMk !== "multi") {
const _entry = g_tunableParamLeagueOverrides[scopeLeague][p.key] || {};
g_tunableParamLeagueOverrides[scopeLeague][p.key] = Object.assign({}, _entry, {
marketOverrides: Object.assign({}, _entry.marketOverrides, {
[_propMk]: {
value: Array.isArray(p.value) ? p.value.slice() : p.value,
lastVerifiedAt: appliedAt
}
})
});
} else {
g_tunableParamLeagueOverrides[scopeLeague][p.key] = {
...g_tunableParamLeagueOverrides[scopeLeague][p.key] || {},
value: Array.isArray(p.value) ? p.value.slice() : p.value,
lastVerifiedAt: appliedAt
};
}
} else {
const _propMkG = String(proposal.marketKey || "multi").toLowerCase();
if (_propMkG && _propMkG !== "multi") {
TUNABLE_PARAM_REGISTRY[p.key].marketOverrides = Object.assign({}, TUNABLE_PARAM_REGISTRY[p.key].marketOverrides, {
[_propMkG]: {
value: Array.isArray(p.value) ? p.value.slice() : p.value,
lastVerifiedAt: appliedAt
}
});
} else {
TUNABLE_PARAM_REGISTRY[p.key].value = Array.isArray(p.value) ? p.value.slice() : p.value;
TUNABLE_PARAM_REGISTRY[p.key].lastVerifiedAt = appliedAt;
}
}
});
if (!saveTunableParamRegistryOverrides() || !saveTunableParamLeagueOverrides()) {
throw new Error("Failed to persist tunable parameter state");
}
for (const p of validated) {
const readback = getTunableParam(p.key, scopeLeague, proposal.marketKey || null);
const a = Array.isArray(p.value) ? JSON.stringify(p.value) : Number(p.value);
const b = Array.isArray(readback) ? JSON.stringify(readback) : Number(readback);
if (String(a) !== String(b)) {
throw new Error("Tunable parameter readback mismatch for " + p.key);
}
}
if (!recordTunerAppliedHistory(appliedRecord)) {
throw new Error("Failed to persist tuner application history");
}
proposal.applied = true;
proposal.appliedAt = appliedAt;
proposal.appliedRecord = appliedRecord;
proposal.proposalStatus = "APPLIED";
proposal.versionApplied = proposal.proposalVersion || TUNER_PROPOSAL_VERSION;
localStorage.setItem(proposalStorageKey || "BB_TUNER_PROPOSAL_" + scopeKey, JSON.stringify(proposal));
try {
const canaries = JSON.parse(localStorage.getItem("BB_TUNER_CANARIES") || "{}");
const openTrial = canaries[scopeKey] && !canaries[scopeKey].resolved && Array.isArray(canaries[scopeKey].promotions) ? canaries[scopeKey].promotions : [];
canaries[scopeKey] = {
league: scopeLeague,
marketKey: String(proposal.marketKey || "multi").toLowerCase(),
promotions: proposal.promotions.map(p => ({
...p,
oldVerifiedAt: (validated.find(v => v.key === p.key) || {}).oldVerifiedAt || null
})),
nAtApply: Number((_getCanaryHealth(scopeLeague) || {}).pickCount) || appliedRecord.sampleCount,
canaryWindow: 20,
appliedAt: appliedAt,
resolved: false,
proposalId: proposal.proposalId || null
};
canaries[scopeKey].promotions = openTrial.filter(o => !proposal.promotions.some(p => p.key === o.key)).concat(canaries[scopeKey].promotions.map(p => {
const first = openTrial.find(o => o.key === p.key);
return first ? { ...p, old: first.old, oldVerifiedAt: first.oldVerifiedAt } : p;
}));
localStorage.setItem("BB_TUNER_CANARIES", JSON.stringify(canaries));
} catch (e) {
engineDebug("Tuner canary registration failed after atomic apply", {
error: e?.message || String(e),
proposalId: proposal.proposalId
});
}
engineDebug("Tuner proposal applied by the learner", appliedRecord);
return {
ok: true,
appliedRecord: appliedRecord
};
} catch (e) {
const _rbComplete = rollback();
engineDebug("applyTunerProposal rolled back", {
league: scopeKey,
proposalId: proposal.proposalId,
rollbackComplete: _rbComplete,
error: e?.message || String(e),
stack: e?.stack || "no stack"
});
if (!_rbComplete) {
return {
ok: false,
reason: (e?.message || String(e)) + " (rollback incomplete — parameters and audit-trail metadata may be inconsistent)",
rollbackFailed: true
};
}
return {
ok: false,
reason: e?.message || String(e)
};
}
}
function getParam(key, league, market) {
return getTunableParam(key, league, market);
}
window.getParam = getParam;
function initLeagueOverridesFromDefaults() {
const seedIfAbsent = (leagueKey, paramKey, value) => {
if (!bbStrictFinite(value)) return;
if (!g_tunableParamLeagueOverrides[leagueKey]) g_tunableParamLeagueOverrides[leagueKey] = {};
if (!Object.prototype.hasOwnProperty.call(g_tunableParamLeagueOverrides[leagueKey], paramKey)) {
g_tunableParamLeagueOverrides[leagueKey][paramKey] = {
value: Number(value),
lastVerifiedAt: null
};
}
};
const edgeRegistryDefaults = {
ft: Number(TUNABLE_PARAM_REGISTRY.edgeFTPointThreshold?.value),
h1: Number(TUNABLE_PARAM_REGISTRY.edgeH1PointThreshold?.value),
team: Number(TUNABLE_PARAM_REGISTRY.edgeTeamPointThreshold?.value)
};
const defaultEdgeRow = LEAGUE_EDGE_POINT_THRESHOLDS.default || LEAGUE_EDGE_POINT_THRESHOLDS.unknown || {};
const edgeParamByField = {
ft: "edgeFTPointThreshold",
h1: "edgeH1PointThreshold",
team: "edgeTeamPointThreshold"
};
Object.entries(LEAGUE_EDGE_POINT_THRESHOLDS).forEach(([l, th]) => {
const lk = l.toLowerCase();
Object.entries(edgeParamByField).forEach(([field, paramKey]) => {
const value = bbStrictFinite(th?.[field]) ? Number(th[field]) : bbStrictFinite(defaultEdgeRow?.[field]) ? Number(defaultEdgeRow[field]) : edgeRegistryDefaults[field];
seedIfAbsent(lk, paramKey, value);
});
});
}
