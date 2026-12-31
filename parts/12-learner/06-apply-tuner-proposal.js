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
