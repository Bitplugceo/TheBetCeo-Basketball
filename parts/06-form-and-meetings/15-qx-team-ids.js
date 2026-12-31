/* PART of index.html. */
function bbQxTeamIds() {
var rawA = "", rawB = "";
try {
rawA = String(selectedTeamIds.A || "");
rawB = String(selectedTeamIds.B || "");
} catch (_e) {}
var el = function(id) {
return String((document.getElementById(id) || {}).value || "").trim();
};
var nameA = el("teamAName"), nameB = el("teamBName");
var idx = bbQxIndex(), teams = idx.teams || {};
var looseMode = false;
var activeNS = String(window.__bbQxActiveNamespace || "");
var rawLeague = el("leagueSelect");
var league = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(rawLeague) : rawLeague.toLowerCase();
var activeLeague = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(window.__bbQxActiveLeagueKey || "") : String(window.__bbQxActiveLeagueKey || "").toLowerCase();
var fixtureTournament = typeof getFixtureTournamentId === "function" ? getFixtureTournamentId() : null;
var sofaNS = fixtureTournament != null && String(fixtureTournament).trim() ? "sofascore|" + String(fixtureTournament).trim() : "";
function fullId(ns, raw) {
if (!ns || !raw) return "";
var rawText = String(raw).trim();
var id = rawText.indexOf(ns + "::") === 0 ? rawText : ns + "::" + rawText;
return Object.prototype.hasOwnProperty.call(teams, id) ? id : "";
}
function canonicalName(value, euro) {
var norm = String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ").replace(/\bolympiakos\b/g, "olympiacos");
if (euro) norm = norm.replace(/^(bc|bk|kk|cb|club)\s+/, "").replace(/\s+(basketball|club)$/, "");
return norm;
}
function namesMatch(input, indexed, ns) {
if (!input || !indexed) return false;
var euro = String(ns || "").indexOf("euroleague|") === 0;
if (canonicalName(input, euro) === canonicalName(indexed, euro)) return true;
if (typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(input, indexed)) return true;
if (euro && typeof bbEuroAliasMatch === "function" && bbEuroAliasMatch(input, indexed)) return true;
if (looseMode && bbLooseTeamNameMatch(input, indexed)) return true;
return false;
}
function checkedRawId(raw, name, ns) {
var id = fullId(ns, raw);
if (!id) return "";
var indexedName = String(teams[id] || "");
return namesMatch(name, indexedName, ns) ? id : "";
}
function findName(name, ns) {
if (!name || !ns) return "";
var matches = Object.keys(teams).filter(function(id) {
return id.indexOf(ns + "::") === 0 && namesMatch(name, String(teams[id] || ""), ns);
});
return matches.length === 1 ? matches[0] : "";
}
var namespaces = [];
function addNS(ns) {
if (ns && namespaces.indexOf(ns) < 0) namespaces.push(ns);
}
if (activeNS && activeLeague === league) addNS(activeNS);
if (league === "euroleague") addNS("euroleague|el_E");
if (league === "eurocup") addNS("euroleague|el_U");
if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) addNS("kbl|korea_kbl");
if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) addNS("sportradar");
if (typeof isEspnAutoFetchLeague === "function" && isEspnAutoFetchLeague(league)) addNS("espn|" + league);
if (sofaNS) addNS(sofaNS);
var nsByLeague = idx.__nsByLeague;
if (!nsByLeague) {
nsByLeague = idx.__nsByLeague = {};
try {
Object.keys(idx.games || {}).forEach(function(k) {
var r = idx.games[k];
if (!r || !r.ns) return;
var rl = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(String(r.utn || "")) : String(r.utn || "").toLowerCase().trim();
if (!rl || rl === "unknown") return;
var bucket = nsByLeague[rl] = nsByLeague[rl] || {};
bucket[r.ns] = (bucket[r.ns] || 0) + 1;
});
} catch (_nsLeagueErr) {}
}
var leagueCounts = league && nsByLeague[league] || {};
Object.keys(leagueCounts).sort(function(x, y) {
return leagueCounts[y] - leagueCounts[x];
}).forEach(addNS);
for (var i = 0; i < namespaces.length; i++) {
var ns = namespaces[i], a = "", b = "";
a = checkedRawId(rawA, nameA, ns);
b = checkedRawId(rawB, nameB, ns);
if (a && b && a !== b) return {
A: a,
B: b,
via: "verified provider team IDs in " + ns
};
a = findName(nameA, ns);
b = findName(nameB, ns);
if (a && b && a !== b) return {
A: a,
B: b,
via: "unique current-namespace team names in " + ns
};
}
