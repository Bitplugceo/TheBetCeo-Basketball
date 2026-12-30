/* PART of index.html. Inside installBBOmega, piece 5 of 19. */
function buildFacts(store, key) {
const games = [], rawTeamNames = store.teams || {}, teamNames = {}, byTeam = new Map, nameToId = new Map, uts = new Map;
const teamId = id => {
const rawId = String(id == null ? "" : id), name = norm(rawTeamNames[rawId] || "");
const canonical = name && name.length >= 4 ? "name:" + name : rawId;
if (name) teamNames[canonical] = rawTeamNames[rawId];
return canonical;
};
const comp = g => {
const hp = g.hp || [], ap = g.ap || [], ok = v => v != null && Number.isFinite(Number(v));
const isTwoHalves = Number(g.rp || g.regPeriods || 0) === 2 || hp.length === 2 && ap.length === 2;
const c = {
ft: ok(g.hr) && ok(g.ar) ? [ Number(g.hr), Number(g.ar) ] : null
};
const pair = (i, j) => {
const idx = j == null ? [ i ] : [ i, j ];
return idx.every(x => ok(hp[x]) && ok(ap[x])) ? [ idx.reduce((s, x) => s + Number(hp[x]), 0), idx.reduce((s, x) => s + Number(ap[x]), 0) ] : null;
};
c.h1 = ok(g.h1h) && ok(g.h1a) ? [ Number(g.h1h), Number(g.h1a) ] : isTwoHalves ? pair(0) : pair(0, 1);
c.h2 = ok(g.h2h) && ok(g.h2a) ? [ Number(g.h2h), Number(g.h2a) ] : isTwoHalves ? pair(1) : pair(2, 3);
c.q1 = ok(g.q1h) && ok(g.q1a) ? [ Number(g.q1h), Number(g.q1a) ] : isTwoHalves ? null : pair(0);
c.q2 = ok(g.q2h) && ok(g.q2a) ? [ Number(g.q2h), Number(g.q2a) ] : isTwoHalves ? null : pair(1);
c.q3 = ok(g.q3h) && ok(g.q3a) ? [ Number(g.q3h), Number(g.q3a) ] : isTwoHalves ? null : pair(2);
c.q4 = ok(g.q4h) && ok(g.q4a) ? [ Number(g.q4h), Number(g.q4a) ] : isTwoHalves ? null : pair(3);
return c;
};
const seenGames = new Set;
Object.keys(store.games || {}).forEach(id => {
const g = store.games[id];
if (!g || !g.t || g.fr) return;
const h = teamId(g.h), a = teamId(g.a);
const t = Number(g.t) * 1e3, ut = factLeague(g.utn || g.league || g.ut || "?");
const teamScores = {};
if (g.teamScores && typeof g.teamScores === "object") Object.keys(g.teamScores).forEach(rawTeamId => {
teamScores[teamId(rawTeamId)] = g.teamScores[rawTeamId];
});
const rec = {
id: id,
t: t,
ut: ut,
competitionId: g.competitionId == null ? null : String(g.competitionId),
competitionName: g.competitionName || null,
seasonId: g.seasonId == null ? null : String(g.seasonId),
source: g.src || "existing-store",
h: h,
a: a,
ot: !!g.ot,
official: g.official,
hpAll: g.hpAll,
apAll: g.apAll,
homeKnown: g.homeKnown !== false,
teamScores: teamScores,
c: comp(g)
};
if (!rec.c.ft) return;
const scorePair = [ [ h, rec.c.ft[0] ], [ a, rec.c.ft[1] ] ].sort((x, y) => String(x[0]).localeCompare(String(y[0])));
const dupKey = g.eventId ? [ ut, "competition", String(g.competitionId || "UNVERIFIED"), "event", String(g.eventId) ].join("|") : [ Math.floor(t / 864e5), ut, "competition", String(g.competitionId || "UNVERIFIED"), String(g.seasonId || "UNKNOWN_SEASON"), scorePair[0][0], scorePair[0][1], scorePair[1][0], scorePair[1][1] ].join("|");
if (seenGames.has(dupKey)) return;
seenGames.add(dupKey);
games.push(rec);
});
games.sort((x, y) => x.t - y.t);
Object.keys(teamNames).forEach(id => {
const n = norm(teamNames[id]);
if (!n) return;
if (!nameToId.has(n)) nameToId.set(n, []);
nameToId.get(n).push(id);
});
games.forEach((g, i) => {
[ g.h, g.a ].forEach(id => {
if (!byTeam.has(id)) byTeam.set(id, []);
byTeam.get(id).push(i);
});
if (!uts.has(g.ut)) uts.set(g.ut, []);
uts.get(g.ut).push(i);
});
const teamTs = new Map;
byTeam.forEach((l, id) => teamTs.set(id, l.map(i => games[i].t)));
const pref = new Map;
uts.forEach((idxs, ut) => {
const P = {
ts: idxs.map(i => games[i].t),
idxs: idxs,
comps: {}
};
[ "ft", "h1", "h2", "q1", "q2", "q3", "q4" ].forEach(cn => {
const n = [ 0 ], sp = [ 0 ], st = [ 0 ], qt = [ 0 ], sd = [ 0 ], haN = [ 0 ];
idxs.forEach(i => {
const c = games[i].c[cn], known = games[i].homeKnown !== false;
if (c) {
n.push(n[n.length - 1] + 1);
sp.push(sp[sp.length - 1] + c[0] + c[1]);
st.push(st[st.length - 1] + c[0] + c[1]);
qt.push(qt[qt.length - 1] + (c[0] + c[1]) * (c[0] + c[1]));
sd.push(sd[sd.length - 1] + (known ? c[0] - c[1] : 0));
haN.push(haN[haN.length - 1] + (known ? 1 : 0));
} else {
n.push(n[n.length - 1]);
sp.push(sp[sp.length - 1]);
st.push(st[st.length - 1]);
qt.push(qt[qt.length - 1]);
sd.push(sd[sd.length - 1]);
haN.push(haN[haN.length - 1]);
}
});
P.comps[cn] = {
n: n,
sp: sp,
st: st,
qt: qt,
sd: sd,
haN: haN
};
});
pref.set(ut, P);
});
const sourceCounts = {}, competitionCounts = {}, missingCompetitionIdentity = {
count: 0,
byLeague: {}
};
games.forEach(g => {
const src = String(store.games[g.id] && store.games[g.id].src || "existing-store");
sourceCounts[src] = (sourceCounts[src] || 0) + 1;
const ck = g.competitionId || "UNVERIFIED_COMPETITION";
competitionCounts[ck] = (competitionCounts[ck] || 0) + 1;
if (!g.competitionId) {
missingCompetitionIdentity.count++;
missingCompetitionIdentity.byLeague[g.ut] = (missingCompetitionIdentity.byLeague[g.ut] || 0) + 1;
}
});
return {
key: key,
games: games,
byTeam: byTeam,
teamTs: teamTs,
nameToId: nameToId,
teamNames: teamNames,
uts: uts,
pref: pref,
sourceCounts: sourceCounts,
competitionCounts: competitionCounts,
missingCompetitionIdentity: missingCompetitionIdentity,
diagnostics: store.factDiagnostics || {
baseGames: games.length,
qxGames: 0,
ledgerGamesAdded: 0
},
builtAt: nowMs()
};
}
const TEAM_STOP = new Set([ "bk", "sk", "bc", "fc", "kk", "kb", "bbc", "bsc", "sc", "cb", "cd", "ud", "ca", "cf", "ac", "as", "bv", "bbk", "basketball", "basket", "baskets", "basketbol", "basquet", "basquetbol", "club", "de", "del", "la", "le", "les", "el", "los", "the", "of", "and", "y", "e", "team", "rapyd", "sarthe", "women", "w" ]);
const TEAM_SYN = {
prague: "praha",
praga: "praha",
wien: "vienna",
roma: "rome",
milano: "milan",
napoli: "naples",
munchen: "munich"
};
const OTHER_CLUB_WORD = /^(state|st|tech|am|central|southern|northern|eastern|western|north|south|east|west|southeast|southwest|northeast|northwest|christian|baptist|international|ii|iii|u\d\d)$/;
const otherClub = (a, b) => Array.from(a).some(x => !b.has(x) && OTHER_CLUB_WORD.test(x)) || Array.from(b).some(x => !a.has(x) && OTHER_CLUB_WORD.test(x));
function canonToks(n) {
return n.split(" ").map(x => TEAM_SYN[x] || x).filter(x => x.length > 1 && !TEAM_STOP.has(x));
}
function canonIndex(F) {
if (F.canonIdx) return F.canonIdx;
const exact = new Map, list = [];
F.nameToId.forEach((ids, nm) => {
const toks = canonToks(nm);
if (!toks.length) return;
const key = toks.join(" ").replace(/ /g, "");
if (!exact.has(key)) exact.set(key, []);
ids.forEach(id => exact.get(key).push(id));
list.push({
toks: new Set(toks),
key: key,
ids: ids
});
});
return F.canonIdx = {
exact: exact,
list: list
};
}
const mostGames = (F, ids, competitionId) => {
let best = null, bc = -1;
ids.forEach(id => {
const indexes = F.byTeam.get(id) || [];
const c = competitionId ? indexes.filter(i => String(F.games[i] && F.games[i].competitionId || "") === String(competitionId)).length : indexes.length;
if (c > bc) {
bc = c;
best = id;
}
});
return bc > 0 ? best : null;
};
window.bbOmegaRefreshFacts = function(opts) {
if (window.__bbAutoParlayRunning === true || typeof window.bbBgOk === "function" && !window.bbBgOk()) return {
deferred: true,
reason: "foreground prediction or interaction"
};
if (opts === true || opts && opts.force === true) {
FB = null;
S.unresolved = {};
}
const F = FB;
return F ? {
deferred: false,
cached: true,
games: F.games.length,
teams: F.byTeam.size,
sources: F.sourceCounts,
diagnostics: F.diagnostics
} : {
deferred: true,
cached: false,
reason: "facts will rebuild lazily on next consumer"
};
};
function resolveTeam(name, competitionId) {
const F = loadFacts();
const n = norm(name);
if (!n || !competitionId) return null;
const validIds = ids => Array.from(new Set(ids || [])).filter(id => mostGames(F, [ id ], competitionId));
if (S.alias[n] && F.byTeam.has(S.alias[n]) && validIds([ S.alias[n] ]).length) return S.alias[n];
const ex = F.nameToId.get(n);
if (ex && ex.length) {
const matches = validIds(ex);
return matches.length === 1 ? matches[0] : mostGames(F, matches, competitionId);
}
F.rtCache = F.rtCache || new Map;
const cacheKey = n + "|COMP:" + String(competitionId);
if (F.rtCache.has(cacheKey)) {
const hit = F.rtCache.get(cacheKey);
if (hit && validIds([ hit ]).length) return hit;
if (!hit) {
S.unresolved[n] = (S.unresolved[n] || 0) + 1;
return null;
}
}
const found = (() => {
const CI = canonIndex(F), toks = canonToks(n);
if (!toks.length) return null;
const key = toks.join(" ").replace(/ /g, "");
const eq = CI.exact.get(key);
if (eq && eq.length) {
const matches = validIds(eq);
return matches.length === 1 ? matches[0] : mostGames(F, matches, competitionId);
}
const tset = new Set(toks), cands = [];
CI.list.forEach(c => {
if (otherClub(tset, c.toks)) return;
const small = tset.size <= c.toks.size ? tset : c.toks, big = tset.size <= c.toks.size ? c.toks : tset;
let all = true;
small.forEach(x => {
if (!big.has(x)) all = false;
});
if (!all) return;
const lone = small.size === 1 ? Array.from(small)[0] : "";
if (small.size === 1 && lone.length < 4) return;
if (small.size >= 2 || (F.byTeam.get(mostGames(F, c.ids, competitionId)) || []).filter(i => String(F.games[i] && F.games[i].competitionId || "") === String(competitionId)).length >= 3) cands.push(c);
});
if (cands.length === 1) {
const matches = validIds(cands[0].ids);
return matches.length === 1 ? matches[0] : mostGames(F, matches, competitionId);
}
if (cands.length > 1) {
const ids = [];
cands.forEach(c => c.ids.forEach(id => ids.push(id)));
const withGames = validIds(ids);
const uniq = Array.from(new Set(withGames));
if (uniq.length === 1) return uniq[0];
}
let best = null, bs = 0, second = 0;
CI.list.forEach(c => {
if (otherClub(tset, c.toks)) return;
let inter = 0;
tset.forEach(x => {
if (c.toks.has(x)) inter++;
});
const jac = inter / (tset.size + c.toks.size - inter);
if (jac > bs) {
second = bs;
bs = jac;
best = c.ids;
} else if (jac > second) second = jac;
});
if (best && bs >= .5 && bs - second >= .15) {
const matches = validIds(best);
return matches.length === 1 ? matches[0] : mostGames(F, matches, competitionId);
}
return null;
})();
F.rtCache.set(cacheKey, found || null);
if (found) {
S.alias[n] = found;
delete S.unresolved[n];
return found;
}
S.unresolved[n] = (S.unresolved[n] || 0) + 1;
return null;
}
