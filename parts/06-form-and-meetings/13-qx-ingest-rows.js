/* PART of index.html. */
function bbQxIngestRows(rows, leagueKey, source, opts) {
var ledger = {
examined: 0,
accepted: 0,
rejected: {},
examples: []
};
var reject = function(reason, g, error) {
ledger.rejected[reason] = (ledger.rejected[reason] || 0) + 1;
if (ledger.examples.length < 80) ledger.examples.push({
id: g && g.id != null ? String(g.id) : null,
reason: reason,
detail: error ? String(error && error.message || error).slice(0, 180) : undefined
});
};
try {
if (!Array.isArray(rows) || !rows.length) {
return 0;
}
opts = opts || {};
var st = bbQxStoreLoad(), added = 0, lk = String(leagueKey || "");
rows.forEach(function(g) {
ledger.examined++;
try {
if (!g || g.id == null || String(g.id).trim() === "") {
reject("missing_game_id", g);
return;
}
if (g.isEnded === 0 || g.isEnded === false || g.isStarted && g.isEnded === 0) {
reject("unfinished_or_live", g);
return;
}
if (opts.requireStatus && !(g.isEnded === true || g.isEnded === 1)) {
reject("status_unknown", g);
return;
}
var H = g.home || g.homeTeam, A = g.away || g.awayTeam;
if (!H || !A) {
reject("missing_team_side", g);
return;
}
/* Design: the feed of the two European cups hands its games in under its own short name (el_E, el_U); the format is known by the league's name. */
var formatKey = { el_E: "euroleague", el_U: "eurocup" }[lk] || leagueKey, regulationPeriods = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(formatKey) : null;
if (regulationPeriods !== 2 && regulationPeriods !== 4) {
reject("unknown_regulation_period_format", g);
return;
}
var hAllP = bbQxPeriods(H), aAllP = bbQxPeriods(A);
var hf = Number(H.score), af = Number(A.score);
if (!bbStrictFinite(H.score) || !bbStrictFinite(A.score) || !Number.isInteger(hf) || !Number.isInteger(af) || hf <= 0 || af <= 0) {
reject("missing_or_invalid_final_score", g);
return;
}
var expectedPeriods = regulationPeriods === 2 ? 2 : 4;
var hq = regulationPeriods === 2 ? hAllP && hAllP.length >= 2 ? hAllP.slice(0, 2) : null : bbQxQ4(H);
var aq = regulationPeriods === 2 ? aAllP && aAllP.length >= 2 ? aAllP.slice(0, 2) : null : bbQxQ4(A);
var periodsValid = false, hs = hf, as = af;
if (hq && aq && hAllP && aAllP && hAllP.length === aAllP.length && hAllP.length >= expectedPeriods && hq.length === expectedPeriods && aq.length === expectedPeriods && hq.every(function(v) {
return Number.isInteger(v) && v >= 0;
}) && aq.every(function(v) {
return Number.isInteger(v) && v >= 0;
})) {
var hReg = hq.reduce(function(x, y) {
return x + y;
}, 0), aReg = aq.reduce(function(x, y) {
return x + y;
}, 0);
var hAll = hAllP.reduce(function(x, y) {
return x + y;
}, 0), aAll = aAllP.reduce(function(x, y) {
return x + y;
}, 0);
var gapH = hf - hReg, gapA = af - aReg;
var extraH = hAllP.slice(expectedPeriods), extraA = aAllP.slice(expectedPeriods);
var hasExtraPeriods = hAllP.length > expectedPeriods || aAllP.length > expectedPeriods;
var extraReconciles = hasExtraPeriods && hAllP.length > expectedPeriods && aAllP.length > expectedPeriods && hAllP.length === aAllP.length && extraH.length > 0 && extraA.length === extraH.length && Math.abs(extraH.reduce(function(x, y) {
return x + y;
}, 0) - gapH) < .5 && Math.abs(extraA.reduce(function(x, y) {
return x + y;
}, 0) - gapA) < .5 && (gapH > 0 || gapA > 0);
var statusObj = g.status && typeof g.status === "object" ? g.status : null;
var statusText = [ typeof g.status === "string" ? g.status : "", statusObj && statusObj.type, statusObj && statusObj.name, statusObj && statusObj.description, g.statusType, g.gameStatus ].filter(Boolean).join(" ");
var explicitOT = g.overtime === true || g.isOvertime === true || g.afterExtraTime === true || /afterExtraTime|after extra time|overtime|\bAOT\b/i.test(statusText);
var noScoreGap = gapH === 0 && gapA === 0;
var scoreGapVerified = hasExtraPeriods ? extraReconciles : noScoreGap || explicitOT && (gapH > 0 || gapA > 0);
var allRowsReconcile = hasExtraPeriods ? hAll === hf && aAll === af : hf >= hReg && af >= aReg;
periodsValid = hReg > 0 && aReg > 0 && allRowsReconcile && hf >= hReg && af >= aReg && scoreGapVerified;
if (periodsValid) {
hs = hReg;
as = aReg;
}
}
if (!periodsValid) {
reject("unverified_regulation_periods", g);
return;
}
var ms = Date.parse(g.date || g.startDate || g.gameDate || "");
if (!bbStrictFinite(ms) || ms > Date.now() + 864e5) {
reject("missing_or_future_game_date", g);
return;
}
var t = Math.floor(ms / 1e3);
var hc = H.code != null ? H.code : H.id != null ? H.id : H.team && H.team.id, ac = A.code != null ? A.code : A.id != null ? A.id : A.team && A.team.id;
if (hc == null || ac == null || String(hc).trim() === "" || String(ac).trim() === "") {
reject("missing_stable_team_id", g);
return;
}
if (String(hc).trim() === String(ac).trim()) {
reject("same_team_both_sides", g);
return;
}
var provider = String(source || "unknown").toLowerCase().replace(/-season$/, "");
var normalizedIngestLeague = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(lk) : String(lk).toLowerCase().trim();
if (provider === "espn" && (!g.competitionId || !String(g.competitionId).trim() || g.seasonId == null || !String(g.seasonId).trim())) {
reject("missing_verified_competition_identity", g);
return;
}
if (provider === "sportradar") {
var srSpecForIngest = typeof SR_LEAGUES === "object" && SR_LEAGUES ? SR_LEAGUES[normalizedIngestLeague] : null;
var srUtidForIngest = g.utid == null ? "" : String(g.utid).trim();
if (!srSpecForIngest || !srUtidForIngest || !(srSpecForIngest.ut || []).some(function(u) {
return String(u) === srUtidForIngest;
})) {
reject("missing_or_unregistered_sportradar_competition_id", g);
return;
}
}
if (provider === "kbl" && (normalizedIngestLeague !== "korea_kbl" || typeof kblIsDomesticRegular !== "function" || !kblIsDomesticRegular(g))) {
reject("outside_verified_kbl_domestic_regular_scope", g);
return;
}
var competition = provider === "kbl" ? normalizedIngestLeague : String(g.utid != null ? g.utid : opts.ut || lk || "unknown");
var eventCompetitionId = "";
try {
eventCompetitionId = typeof bbH2HEventCompetitionId === "function" ? bbH2HEventCompetitionId(g) : "";
} catch (_eventCompetitionError) {}
if (!eventCompetitionId && g.competitionId != null) eventCompetitionId = String(g.competitionId).trim();
var kblFeedScope = provider === "kbl" && typeof kblIsDomesticRegular === "function" && kblIsDomesticRegular(g);
var euroFeedScope = null;
if (provider === "euroleague") {
var euroCode = String(opts.se || "").trim().toUpperCase().match(/^([EU])\d{4}$/);
var euroCompetitionCode = euroCode ? euroCode[1] : String(competition).match(/^el_([EU])$/i)?.[1]?.toUpperCase();
if (!euroleagueGameIsPlayed(g)) {
reject("unfinished_or_unverified_euro_event", g);
return;
}
if (euroCompetitionCode && euroCode) {
var euroProbe = {
id: String(g.id || g.identifier || ""),
__bbSourceProvider: "incrowd-euro:" + euroCompetitionCode,
__bbFeedCompetitionCode: euroCompetitionCode,
__bbSeasonCode: String(opts.se).toUpperCase()
};
var euroLeagueName = euroCompetitionCode === "U" ? "eurocup" : "euroleague";
var verifiedEuroScope = typeof bbH2HVerifyIncrowdEuroFeedScope === "function" ? bbH2HVerifyIncrowdEuroFeedScope(euroProbe, euroLeagueName) : {
verified: false
};
if (verifiedEuroScope && verifiedEuroScope.verified === true) euroFeedScope = verifiedEuroScope;
}
}
var namespace = provider === "sportradar" ? "sportradar" : provider + "|" + competition;
var hKey = namespace + "::" + String(hc), aKey = namespace + "::" + String(ac);
var _qxProviderKey = String(provider || "unknown").trim().toLowerCase();
var _qxCompetitionKey = String(eventCompetitionId || competition || "unknown").trim();
var _qxSeasonKey = String(g.seasonId != null ? g.seasonId : (opts.se != null ? opts.se : bbQxSeasonOf(ms, g.league || g.leagueKey || lk)) || "unknown").trim();
var key = [ "qx", _qxProviderKey, _qxCompetitionKey, _qxSeasonKey, String(opts.keyPrefix || lk), String(g.id) ].join(":");
if (!st.games[key]) added++;
st.games[key] = {
cs: provider !== "espn",
competitionId: eventCompetitionId || null,
t: t,
sty: function() {
var _s = g.seasonType != null ? g.seasonType : g.season && g.season.type != null ? g.season.type : null;
if (_s == null) return null;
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
