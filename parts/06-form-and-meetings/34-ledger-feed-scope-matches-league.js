/* PART of index.html. */
function bbLedgerCompetitionMatchesLeague(competitionId, leagueKey) {
const cid = String(competitionId == null ? "" : competitionId).trim();
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey || "") : String(leagueKey || "").toLowerCase().trim();
if (!cid || !key) return false;
if (cid.indexOf("ncaa:") === 0) return key === "ncaa" && cid.indexOf("ncaa:basketball-men:") === 0 || key === "ncaaw" && cid.indexOf("ncaa:basketball-women:") === 0;
if (cid.indexOf("espn:") === 0) {
const rest = cid.slice(5);
if (rest === key) return true;
const leaguePart = rest.split(":competition:")[0];
const wantSlug = (typeof getEspnLeagueSlug === "function" ? getEspnLeagueSlug(key) : null) || key;
if (leaguePart === key || leaguePart === wantSlug) return true;
if (typeof bbEspnNormTag === "function") {
const n1 = bbEspnNormTag(leaguePart), n2 = bbEspnNormTag(key), n3 = bbEspnNormTag(wantSlug);
if (n1 && (n1 === n2 || n1 === n3)) return true;
}
if (typeof ESPN_LEAGUE_ALIASES === "object" && ESPN_LEAGUE_ALIASES) {
const aliases = ESPN_LEAGUE_ALIASES[key] || ESPN_LEAGUE_ALIASES[wantSlug] || [];
if (Array.isArray(aliases) && aliases.some(function(a) {
return String(a) === leaguePart || String(a) === rest;
})) return true;
}
return false;
}
if (cid.indexOf("euroleague:") === 0) return isIncrowdEuroAutoFetchLeague(key) && cid.slice(11).toUpperCase() === String((getIncrowdEuroCompetition(key) || {}).competition).toUpperCase();
if (cid.indexOf("sportradar:ut:") === 0) {
const spec = SR_LEAGUES[key];
return !!spec && (spec.ut || []).some(u => String(u) === cid.slice(14));
}
if (cid === "kbl:domestic-regular") return isKblAutoFetchLeague(key);
const sofa = typeof SOFA_LEAGUE_MATCH === "object" ? SOFA_LEAGUE_MATCH[key] : null;
const ids = sofa && Array.isArray(sofa.ids) ? sofa.ids.map(String).filter(Boolean) : [];
return ids.length ? ids.indexOf(cid) >= 0 : null;
}
function bbLedgerFeedScopeMatchesLeague(row, leagueKey) {
if (!row || typeof row !== "object") return false;
const audit = row.paceAudit && typeof row.paceAudit === "object" ? row.paceAudit : {};
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueKey || "") : String(leagueKey || "").toLowerCase().trim();
if (key === "korea_kbl") {
const actualCompetitionId = String(row.competitionId == null ? audit.competitionId || "" : row.competitionId).trim();
const eventId = String(row.eventId || row.id || row.identifier || audit.eventId || "").trim();
const category = String(row.seasonCategory || row.sc || audit.seasonCategory || audit.sc || "").toUpperCase();
const source = String(row.feedScopeProvider || audit.feedScopeProvider || "");
const scopeKey = String(row.feedScopeKey || audit.feedScopeKey || "");
return !actualCompetitionId && !!eventId && String(row.provider || audit.provider || "").toLowerCase() === "kbl" && (row.feedScopeVerified === true || audit.feedScopeVerified === true) && source === "kbl-official-domestic-regular" && scopeKey === "kbl:domestic-regular" && [ "R", "P", "PO", "PS" ].includes(category);
}
if (key !== "euroleague" && key !== "eurocup") return false;
if (String(row.provider || audit.provider || "").toLowerCase() !== "euroleague") return false;
const meta = typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(key) : null;
const code = String(meta && meta.competition || "").toUpperCase();
if (code !== "E" && code !== "U") return false;
const actualCompetitionId = String(row.competitionId == null ? audit.competitionId || "" : row.competitionId).trim();
if (actualCompetitionId) return false;
const source = String(row.feedScopeProvider || row.__bbSourceProvider || audit.feedScopeProvider || "");
const feedCode = String(row.feedCompetitionCode || row.__bbFeedCompetitionCode || audit.feedCompetitionCode || "").toUpperCase();
const season = String(row.feedSeasonCode || row.seasonId || row.__bbSeasonCode || audit.feedSeasonCode || audit.seasonId || "").toUpperCase();
const eventId = String(row.eventId || row.id || row.identifier || audit.eventId || "").trim();
const scopeKey = String(row.feedScopeKey || audit.feedScopeKey || "");
if (!eventId || row.feedScopeVerified !== true && audit.feedScopeVerified !== true) return false;
if (source !== "incrowd-euro:" + code || feedCode !== code || scopeKey !== "incrowd-euro:" + code) return false;
if (!new RegExp("^" + code + "\\d{4}$").test(season)) return false;
return true;
}
function bbLedgerRowHasVerifiedCompetition(row, leagueKey) {
if (!row || typeof row !== "object") return false;
const actual = String(row.competitionId == null ? "" : row.competitionId).trim();
if (actual) return bbLedgerCompetitionMatchesLeague(actual, leagueKey) === true;
return bbLedgerFeedScopeMatchesLeague(row, leagueKey);
}
