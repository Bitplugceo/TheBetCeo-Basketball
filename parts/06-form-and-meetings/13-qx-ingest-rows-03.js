/* PART of index.html. */
var _n = typeof bbCoerceSeasonType === "function" ? bbCoerceSeasonType(_s) : Number(_s);
return _n != null && Number.isFinite(Number(_n)) ? Number(_n) : null;
}(),
ut: String(g.utid != null ? g.utid : opts.ut || competition),
utn: String(provider === "euroleague" ? formatKey : g.league || g.leagueKey || opts.leagueName || normalizedIngestLeague || lk || "unknown"),
rp: regulationPeriods === 2 ? 2 : 4,
se: String(g.seasonId != null ? g.seasonId : opts.se != null ? opts.se : bbQxSeasonOf(ms, g.league || g.leagueKey || lk)),
fr: false,
h: String(hc),
a: String(ac),
hKey: hKey,
aKey: aKey,
ns: namespace,
hr: hs,
ar: as,
hp: hq,
ap: aq,
rv: true,
pv: {
ft: true,
regulation: true,
h1: true,
h2: true,
quarters: expectedPeriods === 4
},
ot: (hf > hs || af > as) && (explicitOT || extraReconciles),
src: provider,
fh: hs,
fa: as,
sc: kblFeedScope ? String(g.seasonCategory || "").toUpperCase() : "",
feedScopeVerified: !!(kblFeedScope || euroFeedScope && euroFeedScope.verified === true),
feedScopeProvider: kblFeedScope ? "kbl-official-domestic-regular" : euroFeedScope && euroFeedScope.verified === true ? "incrowd-euro:" + euroFeedScope.competitionCode : "",
feedCompetitionCode: euroFeedScope && euroFeedScope.verified === true ? euroFeedScope.competitionCode : "",
feedSeasonCode: euroFeedScope && euroFeedScope.verified === true ? euroFeedScope.seasonCode : "",
feedScopeKey: kblFeedScope ? "kbl:domestic-regular" : euroFeedScope && euroFeedScope.verified === true ? euroFeedScope.key : ""
};
st.teams[hKey] = String(H.name || H.shortName || H.team && H.team.displayName || st.teams[hKey] || "");
st.teams[aKey] = String(A.name || A.shortName || A.team && A.team.displayName || st.teams[aKey] || "");
var activeLeagueNow = String((document.getElementById("leagueSelect") || {}).value || "");
var activeLeagueNorm = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(activeLeagueNow) : activeLeagueNow.toLowerCase();
var ingestLeagueNorm = provider === "euroleague" ? euroCompetitionCode === "U" ? "eurocup" : "euroleague" : typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(lk) : lk.toLowerCase();
if (!activeLeagueNorm || activeLeagueNorm === ingestLeagueNorm) {
window.__bbQxActiveNamespace = namespace;
window.__bbQxActiveLeagueKey = ingestLeagueNorm;
}
ledger.accepted++;
} catch (_g) {
reject("row_exception", g, _g);
}
});
var persisted = bbQxStoreSave(st);
if (!persisted) engineDebug("Quarter history: not saved", { league: lk });
if (!ledger.accepted) engineDebug("Quarter history: no game accepted", { league: lk, source: source, rejected: ledger.rejected, examples: ledger.examples.slice(0, 3) });
return added;
} catch (_e) {
engineDebug("Quarter history: saving failed", String(_e && _e.message || _e));
return 0;
}
}
function bbQxIngestEspnGame(o) {
try {
if (!o || !o.id || !o.home || !o.away) return 0;
var mk = function(c) {
return {
code: c.team && c.team.id != null ? c.team.id : c.id,
name: c.team && (c.team.displayName || c.team.name) || "",
score: c.score,
quarters: null,
linescores: c.linescores
};
};
return bbQxIngestRows([ {
id: o.id,
date: o.date,
seasonType: o.seasonType,
seasonId: o.seasonId,
competitionId: o.competitionId,
isEnded: o.completed === true ? true : null,
home: mk(o.home),
away: mk(o.away)
} ], o.league, "espn", {
requireStatus: true
});
} catch (_e) {
return 0;
}
}
