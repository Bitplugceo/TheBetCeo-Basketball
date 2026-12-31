/* PART of index.html. */
function createTunerProposalRecord({league: league = null, marketKey: marketKey = "multi", promotions: promotions = [], sampleCount: sampleCount = 0, requiredSample: requiredSample = TUNER_REQUIRED_SAMPLE, reason: reason = "", provenance: provenance = "config-evaluation", currentConfig: currentConfig = null, proposedConfig: proposedConfig = null}) {
const scope = getTunerScopeKey(league);
const createdAt = (new Date).toISOString();
const candidateConfigHash = djb2Hash(JSON.stringify(proposedConfig || promotions || {}));
const proposalId = "TUNER-" + scope + "-" + String(marketKey || "multi").toLowerCase() + "-" + candidateConfigHash + "-" + Date.now().toString(36);
return {
proposalVersion: TUNER_PROPOSAL_VERSION,
proposalId: proposalId,
scope: scope,
league: league || null,
marketKey: marketKey || "multi",
sampleCount: Number(sampleCount) || 0,
requiredSample: Number(requiredSample) || TUNER_REQUIRED_SAMPLE,
currentConfig: currentConfig || getTunerConfigSnapshot(league, marketKey),
proposedConfig: proposedConfig || {},
candidateConfigHash: candidateConfigHash,
baseConfigVersion: getConfigFingerprintSafe(league, String(marketKey || "multi").toLowerCase() === "multi" ? "ft" : marketKey),
promotions: Array.isArray(promotions) ? promotions : [],
reason: reason || "Configuration evaluation produced a candidate.",
provenance: provenance,
createdAt: createdAt,
ts: createdAt,
applied: false,
proposalStatus: "PROPOSAL_READY"
};
}
function persistTunerProposalRecord(proposal) {
if (!proposal || !proposal.proposalId) return false;
try {
localStorage.setItem("BB_TUNER_PROPOSAL_" + getTunerScopeKey(proposal.league), JSON.stringify(proposal));
return true;
} catch (e) {
engineDebug("persistTunerProposalRecord failed", {
league: proposal.league,
marketKey: proposal.marketKey,
proposalId: proposal.proposalId,
error: e?.message || String(e)
});
return false;
}
}
function validateTunableParamValue(key, value) {
const entry = TUNABLE_PARAM_REGISTRY[key];
if (!entry) return {
ok: false,
reason: "Unknown tunable parameter: " + key
};
if (entry.type === "scalar") {
if (!bbStrictFinite(value)) return {
ok: false,
reason: key + " must be a present finite numeric value"
};
const n = Number(value);
if (!Number.isFinite(n)) return {
ok: false,
reason: key + " must be numeric"
};
if (Number.isFinite(entry.min) && n < entry.min) {
return {
ok: false,
reason: key + " below minimum " + entry.min
};
}
if (Number.isFinite(entry.max) && n > entry.max) {
return {
ok: false,
reason: key + " above maximum " + entry.max
};
}
return {
ok: true,
value: n
};
}
return {
ok: true,
value: value
};
}
/* Design: the time an own value of a league was confirmed, or empty when the value comes from the page. */
function bbLeagueOverrideStamp(key, league, market) {
const own = (g_tunableParamLeagueOverrides[league] || {})[key], mk = String(market || "multi").toLowerCase();
const item = mk !== "multi" ? own && own.marketOverrides && own.marketOverrides[mk] : own;
return item && Object.prototype.hasOwnProperty.call(item, "value") && item.lastVerifiedAt || null;
}
