/* PART of index.html. Inside installBBOmega, piece 5 of 19. */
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
