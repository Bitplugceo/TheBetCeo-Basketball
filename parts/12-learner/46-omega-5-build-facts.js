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
