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
var allNS = idx.__allNS;
if (!allNS) {
var _o = {};
Object.keys(teams).forEach(function(id) {
var cut = id.indexOf("::");
if (cut > 0) _o[id.slice(0, cut)] = 1;
});
allNS = idx.__allNS = Object.keys(_o);
}
function scanAll(loose) {
looseMode = loose;
var hits = [];
try {
allNS.forEach(function(ns) {
var a = checkedRawId(rawA, nameA, ns), b = checkedRawId(rawB, nameB, ns);
if (!(a && b)) {
a = findName(nameA, ns);
b = findName(nameB, ns);
}
if (a && b && a !== b) hits.push({
ns: ns,
A: a,
B: b
});
});
} finally {
looseMode = false;
}
return hits;
}
function chooseHit(hits) {
if (!hits.length) return null;
if (hits.length === 1) return hits[0];
var scoped = hits.filter(function(h) {
return (leagueCounts[h.ns] || 0) > 0;
});
if (scoped.length === 1) return scoped[0];
var pool = (scoped.length ? scoped : hits).slice().sort(function(x, y) {
return (leagueCounts[y.ns] || 0) - (leagueCounts[x.ns] || 0);
});
if ((leagueCounts[pool[0].ns] || 0) > (leagueCounts[pool[1].ns] || 0)) return pool[0];
return null;
}
if (nameA && nameB) {
var _hit = chooseHit(scanAll(false)) || chooseHit(scanAll(true));
if (_hit) return {
A: _hit.A,
B: _hit.B,
via: "cross-namespace same-provider fallback in " + _hit.ns
};
}
return {
A: "",
B: "",
via: "no unambiguous shared provider/competition namespace for current league"
};
}
function bbQxTrapSample(mk, predictionAsOf) {
var cutoffMs = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(predictionAsOf, typeof AppState !== "undefined" ? AppState.context?.data : null) : NaN;
if (!Number.isFinite(cutoffMs)) return null;
var ids = bbQxTeamIds();
if (!ids.A || !ids.B) return null;
var idx = bbQxIndex(), seen = {}, rows = [], perTeam = {
A: [],
B: []
}, h2h = [];
[ ids.A, ids.B ].forEach(function(id) {
var _tgs = bbQxTeamGames(idx, id, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5), cutoffMs);
_tgs.forEach(function(g) {
var _pv = bbQxActualFromQuarters(mk, g.tot);
if (Number.isFinite(_pv) && _pv > 0) perTeam[id === ids.A ? "A" : "B"].push(_pv);
var key = g.t + "|" + g.rec.hKey + "|" + g.rec.aKey;
if (seen[key]) return;
seen[key] = 1;
rows.push({
t: g.t,
v: bbQxActualFromQuarters(mk, g.tot)
});
});
});
var _qxCur = bbQxCurrentCompetitionIdentity();
Object.keys(idx.games || {}).forEach(function(k) {
var r = idx.games[k];
if (!r || r.fr) return;
if (!(r.hKey === ids.A && r.aKey === ids.B || r.hKey === ids.B && r.aKey === ids.A)) return;
var _rtMs = bbParseEventTimeMs(r.t);
if (!(Number.isFinite(_rtMs) && _rtMs >= bbLast5H2HFromMs()) || !bbEventStrictlyBeforeCutoff(Number(r.t), cutoffMs) || !bbQxSameComp(r, _qxCur)) return;
var g = bbQxGame(r);
if (!g) return;
var v = bbQxActualFromQuarters(mk, g.tot);
if (Number.isFinite(v) && v > 0) h2h.push({
t: g.t,
v: v
});
});
h2h.sort(function(a, b) {
return b.t - a.t;
});
rows.sort(function(a, b) {
return b.t - a.t;
});
var out = rows.map(function(r) {
return r.v;
}).filter(function(v) {
return Number.isFinite(v) && v > 0;
});
out.__bbPerTeam = perTeam;
out.__bbH2H = h2h.slice(0, 20).map(function(x) {
return x.v;
});
out.__bbSampleAudit = {
market: String(mk || ""),
teamAValid: perTeam.A.length,
teamBValid: perTeam.B.length,
combinedExpected: perTeam.A.length + perTeam.B.length,
deduplicatedFixtures: out.length,
requiredPerTeam: 5,
requiredCombined: 10
};
return out;
}
function bbUnifiedSimForecastErrorInput(param) {
var p = param || {}, source = String(p.source || "conservative fallback prior");
var qualified = source === "verified forecast-error ledger";
return {
source: source,
n: bbStrictFinite(p.forecastErrorN) ? Math.max(0, Number(p.forecastErrorN)) : 0,
sd: bbStrictFinite(p.forecastErrorSD) ? Number(p.forecastErrorSD) : null,
scope: p.scope || null,
bias: qualified && bbStrictFinite(p.bias) ? Number(p.bias) : 0,
consumedSD: bbStrictFinite(p.sd) && Number(p.sd) > 0 ? Number(p.sd) : null,
calibrationApplied: qualified && bbStrictFinite(p.forecastErrorSD) && Number(p.forecastErrorSD) > 0
};
}
