/* PART of index.html. */
loadTunableParamRegistryOverrides();
loadTunableParamLeagueOverrides();
const TUNER_REQUIRED_SAMPLE = 25;
const TUNER_PROPOSAL_VERSION = 2;
const TUNER_APPLY_HISTORY_KEY = "BB_TUNER_APPLY_HISTORY_V2";
function getTunerScopeKey(league) {
return typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "global") : String(league || "global").toLowerCase().trim();
}
function getTunerConfigSnapshot(league, marketKey) {
const keys = [ "teamWeightBase", "h2hFactor", "h2hMaxWeight", "h2hLookbackSeasons", "underEdgeFactor", "injuryOppBoostFactor", "edgeFTPointThreshold", "edgeH1PointThreshold", "edgeTeamPointThreshold", "gradeCutA", "gradeCutB", "edgeMult", "injuryMult", "h2hTierInsufficientPenalty", "h2hDivergenceThreshold", "h2hDivergenceSlope", "h2hInjuryRiskSlope", "h2hVolRiskSlope", "h2hBlowoutGapThreshold", "h2hBlowoutRisk" ];
const out = {};
keys.forEach(key => {
const value = typeof getTunableParam === "function" ? getTunableParam(key, league, marketKey) : null;
out[key] = Array.isArray(value) ? value.slice() : value;
});
return out;
}
function getConfigFingerprintSafe(league, marketKey = "ft") {
try {
return typeof getLiveConfigFingerprint === "function" ? getLiveConfigFingerprint(league, marketKey) : djb2Hash(JSON.stringify(getTunerConfigSnapshot(league, marketKey)));
} catch (_e) {
return "unknown";
}
}
function getStoredTunerProposalRaw(league) {
try {
const key = "BB_TUNER_PROPOSAL_" + getTunerScopeKey(league);
const raw = localStorage.getItem(key);
if (!raw) return null;
const parsed = JSON.parse(raw);
return parsed && typeof parsed === "object" ? parsed : null;
} catch (e) {
engineDebug("getStoredTunerProposalRaw failed", {
league: league,
error: e?.message || String(e)
});
return null;
}
}
function markTunerProposalFreshness(proposal, storageKeyOverride = null) {
if (!proposal || typeof proposal !== "object") return null;
if (proposal.applied) {
proposal.proposalStatus = "APPLIED";
return proposal;
}
const league = proposal.league || null;
const currentSample = proposal.marketKey && proposal.marketKey !== "multi" ? getTotalSettledCountForLeagueMarket(league, proposal.marketKey) : getTotalSettledCountForLeague(league);
const currentFingerprint = getConfigFingerprintSafe(league, String(proposal.marketKey || "multi").toLowerCase() === "multi" ? "ft" : proposal.marketKey);
/* a proposal lives until as many new results are in as it takes to make a new one; the autopilot looks after every 20 */
const staleBySample = bbStrictFinite(proposal.sampleCount) && currentSample - Number(proposal.sampleCount) >= (Number(proposal.requiredSample) || TUNER_REQUIRED_SAMPLE);
const staleByConfig = proposal.baseConfigVersion && currentFingerprint && String(proposal.baseConfigVersion) !== String(currentFingerprint);
if (staleBySample || staleByConfig) {
proposal.proposalStatus = "STALE";
proposal.staleReason = staleBySample ? "New settled samples arrived after this proposal was created." : "The active base configuration changed after this proposal was created.";
try {
localStorage.setItem(storageKeyOverride || "BB_TUNER_PROPOSAL_" + getTunerScopeKey(league), JSON.stringify(proposal));
} catch (e) {
engineDebug("markTunerProposalFreshness failed to persist STALE state", {
league: league,
error: e?.message || String(e)
});
}
return proposal;
}
proposal.proposalStatus = "PROPOSAL_READY";
return proposal;
}
function getTunerProposalStatus(league) {
const parsed = markTunerProposalFreshness(getStoredTunerProposalRaw(league));
if (!parsed) return null;
return parsed.proposalStatus || (parsed.applied ? "APPLIED" : "PROPOSAL_READY");
}
function recordTunerAppliedHistory(record) {
try {
const key = TUNER_APPLY_HISTORY_KEY;
const raw = localStorage.getItem(key);
let history = raw ? JSON.parse(raw) : [];
if (!Array.isArray(history)) history = [];
history.push(record);
if (history.length > 200) history = history.slice(-200);
localStorage.setItem(key, JSON.stringify(history));
return true;
} catch (e) {
engineDebug("recordTunerAppliedHistory failed", {
error: e?.message || String(e)
});
return false;
}
}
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
