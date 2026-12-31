/* PART of index.html. */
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
