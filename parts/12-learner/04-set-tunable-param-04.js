/* PART of index.html. */
const leagueKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(scopeLeague) : String(scopeLeague).trim().toLowerCase();
if (!g_tunableParamLeagueOverrides[leagueKey]) g_tunableParamLeagueOverrides[leagueKey] = {};
if (marketKey) {
const existing = g_tunableParamLeagueOverrides[leagueKey][key] || {};
if (!existing.marketOverrides) existing.marketOverrides = {};
existing.marketOverrides[marketKey] = {
value: clampedValue,
lastVerifiedAt: stamp
};
g_tunableParamLeagueOverrides[leagueKey][key] = existing;
} else {
g_tunableParamLeagueOverrides[leagueKey][key] = Object.assign({}, g_tunableParamLeagueOverrides[leagueKey][key], {
value: clampedValue,
lastVerifiedAt: stamp
});
}
if (saveTunableParamLeagueOverrides() === false) return false;
} else if (marketKey) {
if (!entry.marketOverrides) entry.marketOverrides = {};
entry.marketOverrides[marketKey] = {
value: clampedValue,
lastVerifiedAt: stamp
};
if (saveTunableParamRegistryOverrides() === false) return false;
} else {
entry.value = clampedValue;
entry.lastVerifiedAt = stamp;
if (saveTunableParamRegistryOverrides() === false) return false;
}
return true;
};
if (!put()) {
const was = JSON.parse(before);
Object.keys(g_tunableParamLeagueOverrides).forEach(k => { delete g_tunableParamLeagueOverrides[k]; });
Object.assign(g_tunableParamLeagueOverrides, was[0]);
entry.value = was[1];
entry.lastVerifiedAt = was[2];
if (was[3]) entry.marketOverrides = was[3]; else delete entry.marketOverrides;
return false;
}
engineDebug("setTunableParam persisted", {
key: key,
newValue: clampedValue,
scopeLeague: scopeLeague || "global",
verifiedAt: stamp
});
return true;
}
