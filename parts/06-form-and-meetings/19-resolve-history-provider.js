/* PART of index.html. */
function bbResolveHistoryProvider(league) {
const k = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
if (typeof bbIsRetiredNoHistoryLeague === "function" && bbIsRetiredNoHistoryLeague(k)) return { leagueKey: k, provider: "none", reason: "no_authorized_history_provider" };
if (!k) return {
leagueKey: "",
provider: "none",
reason: "missing_league"
};
if (Array.isArray(US_ESPN_LEAGUES) && US_ESPN_LEAGUES.indexOf(k) >= 0) {
const slug = typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(k) : null;
if (slug) return {
leagueKey: k,
provider: "espn",
strict: true,
slug: slug
};
return {
leagueKey: k,
provider: "none",
reason: "espn_slug_unavailable"
};
}
if (k === "euroleague" || k === "eurocup") return {
leagueKey: k,
provider: "incrowd",
strict: true
};
if (k === "korea_kbl") return {
leagueKey: k,
provider: "kbl",
strict: true
};
if (typeof SR_LEAGUES === "object" && SR_LEAGUES && Object.prototype.hasOwnProperty.call(SR_LEAGUES, k)) return {
leagueKey: k,
provider: "sportradar",
strict: true
};
return {
leagueKey: k,
provider: "none",
reason: "no_authorized_history_provider"
};
}
function isEspnAutoFetchLeague(league) {
return bbResolveHistoryProvider(league).provider === "espn";
}
function getIncrowdEuroCompetition(league) {
const k = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
if (k === "eurocup") {
return {
competition: "U",
label: "EuroCup",
source: "eurocup",
leagueKey: "eurocup"
};
}
if (k !== "euroleague") return null;
return {
competition: "E",
label: "EuroLeague",
source: "euroleague",
leagueKey: "euroleague"
};
}
