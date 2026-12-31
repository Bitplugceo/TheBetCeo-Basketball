/* PART of index.html. */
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
